// Funders, their reports, what was sent, and what moved since.
import { z } from "zod";
import type { Field } from "../engine/count/count.ts";
import { type Block, LAYOUTS, type Report, makeReport, moved, namesIn } from "../engine/report/report.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { today } from "../server/zone.ts";
import { type ProgramRow, type Space, people, recordsOf, register } from "./records.ts";

const id = z.string().min(1).max(64);
/** What a question on a funder's own form can be answered with. */
export const ANSWERS = [
  { value: "people", label: "People served, each counted once" }, { value: "new_people", label: "New people in the period" }, { value: "visits", label: "Visits" }, { value: "sessions", label: "Sessions held" }, { value: "hours", label: "Hours of program" }, { value: "headcount", label: "People counted by hand" },
  { value: "split:race", label: "People by race" }, { value: "grid", label: "New people by race and ethnicity" }, { value: "split:income", label: "People by household income" }, { value: "split:age", label: "People by age" }, { value: "split:zip", label: "People by ZIP code" }, { value: "split:female_head", label: "People by female head of household" }, { value: "split:disability", label: "People by disability" }, { value: "split:veteran", label: "People by veteran status" }, { value: "words", label: "Our own words" },
] as const;
const Question = z.object({ label: z.string().trim().min(1, "Write the question").max(200), answer: z.string().max(80).refine((a) => ANSWERS.some((x) => x.value === a) || /^outcome:[\w-]{1,64}$/.test(a), "Choose an answer") });
export type Question = z.infer<typeof Question>;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-10-05");
export const FunderIn = z.object({ name: z.string().trim().min(1, "Give the funder a name").max(120), layout: z.string().refine((l) => LAYOUTS.some((x) => x.id === l), "Choose a layout"), programs: z.array(id).min(1, "Choose at least one program").max(100), hide_under: z.number().int().min(0).max(20).default(0), questions: z.array(Question).max(40).optional() });
export const ReportIn = z.object({ funder_id: id, title: z.string().trim().min(1, "Give the report a title").max(160), from_date: day, to_date: day, due: day.nullable().default(null) }).refine((r) => r.from_date <= r.to_date, { message: "The first day must come before the last day", path: ["to_date"] });
export const Words = z.record(z.string().max(60), z.string().max(8000));

export type FunderRow = { id: string; name: string; layout: string; programs: string; hide_under: number; blocks: string | null };
export type ReportRow = { id: string; funder_id: string; title: string; from_date: string; to_date: string; due: string | null; words: string; state: "draft" | "sent"; sent_at: string | null; sent_on: string | null; sent_by: string | null; snapshot: string | null; finished_at: string | null; created_at: string };

/** Turns the request into a row. */
export function funderFields({ questions, ...f }: Partial<z.infer<typeof FunderIn>>): Record<string, unknown> {
  if ((f.layout === "blank" || questions) && !questions?.length) throw new Oops(400, "Add at least one question from the funder's form.");
  return { ...f, ...(f.layout && f.layout !== "blank" ? { blocks: null } : questions ? { blocks: JSON.stringify(questions) } : {}) };
}
export const questionsOf = (f: FunderRow) => (f.blocks ? (JSON.parse(f.blocks) as Question[]) : []);
const asBlock = (q: Question, i: number): Block => {
  const at = { id: `q${i + 1}`, label: q.label };
  if (q.answer === "words") return { ...at, type: "words" };
  if (q.answer === "grid") return { ...at, type: "grid", of: "new_people" };
  if (q.answer.startsWith("split:")) return { ...at, type: "split", of: "people", field: q.answer.slice(6) as Field };
  if (q.answer.startsWith("outcome:")) return { ...at, type: "number", measure: { kind: "outcome", outcomeId: q.answer.slice(8) } };
  return { ...at, type: "number", measure: { kind: q.answer as "people" } };
};
export function blocksOf(funder: FunderRow): Block[] { return funder.layout === "blank" ? questionsOf(funder).map(asBlock) : LAYOUTS.find((l) => l.id === funder.layout)?.blocks ?? []; }

export function build(ws: Space, row: ReportRow): { funder: FunderRow; now: Report; shown: Report; changes: ReturnType<typeof moved>; names: string[] } {
  const funder = ws.data.get<FunderRow>("funder", row.funder_id, "That funder"), programIds = JSON.parse(funder.programs) as string[];
  const programs = ws.data.list<ProgramRow>("program").filter((p) => programIds.includes(p.id)), words = JSON.parse(row.words) as Record<string, string>;
  const now = makeReport({ blocks: blocksOf(funder) }, recordsOf(ws), { from: row.from_date, to: row.to_date, programIds: programs.map((p) => p.id), yearStart: programs[0]?.year_start ?? "07-01" }, { hideUnder: funder.hide_under, words });
  if (new Set(programs.map((p) => p.year_start)).size > 1) now.checks.push({ level: "look", text: "These programs start their year in different months. New people are counted from the first program's year." });
  const names = namesIn(Object.values(words).join("\n"), people(ws).flatMap((p) => [p.name, ...p.aliases]));
  if (names.length) now.checks.unshift({ level: "fix", text: `Your words contain ${names.length === 1 ? "a participant's name" : "participants' names"}: ${names.join(", ")}.` });
  const counted = new Set(now.blocks.flatMap((b) => b.cells.flatMap((c) => c.counted.people)));
  const pairs = sentOnly(row) ? [] : register(ws).doubles().filter((d) => counted.has(d.a) && counted.has(d.b));
  if (pairs.length) now.checks.unshift({ level: "fix", text: `${pairs.length === 1 ? "One pair" : `${pairs.length} pairs`} of records may be the same person, so the count may be too high. Answer the questions under People.`, people: [...new Set(pairs.flatMap((d) => [d.a, d.b]))] });
  const open = sentOnly(row) ? 0 : (db().prepare("select count(*) n from sheet s join meeting m on m.id = s.session_id where s.workspace_id = ? and s.state <> 'done' and m.date between ? and ? and m.program_id in (select value from json_each(?))").get(ws.id, row.from_date, row.to_date, funder.programs) as { n: number }).n;
  if (open) now.checks.unshift({ level: "fix", text: `${open === 1 ? "One sign-in sheet" : `${open} sign-in sheets`} from these dates still ${open === 1 ? "needs" : "need"} checking, so people may be missing.` });
  const sent = row.snapshot ? (JSON.parse(row.snapshot) as Report) : null;
  return { funder, now, shown: sent ?? now, changes: sent ? moved(sent, now) : [], names };
}

const sentOnly = (row: ReportRow) => row.state === "sent";

/** Keeps the numbers as they are today, and a copy of the whole report that stays when it is opened again. */
export function markSent(ws: Space, reportId: string, by: string, at = { sent_at: new Date().toISOString(), sent_on: today(ws) }): ReportRow {
  const row = ws.data.get<ReportRow>("report", reportId, "That report");
  if (row.state === "sent") throw new Oops(409, "This report is already marked as sent.");
  const b = build(ws, row);
  if (b.names.length) throw new Oops(409, `Take ${b.names.join(", ")} out of your words first. Reports must not name participants.`);
  const made = JSON.stringify(b.now), { name } = db().prepare("select name from organization where id = ?").get(ws.id) as { name: string };
  return db().transaction(() => {
    ws.data.update("report", reportId, { state: "sent", ...at, sent_by: by, snapshot: made });
    ws.data.insert("report_version", { report_id: reportId, funder: b.funder.name, organization: name, title: row.title, from_date: row.from_date, to_date: row.to_date, made, ...at, sent_by: by });
    return ws.data.get<ReportRow>("report", reportId); // read again, because the database adds its mark after the change
  })();
}
/** The copy of what was sent stays. */
export const reopen = (ws: Space, reportId: string) => ws.data.update<ReportRow>("report", reportId, { state: "draft", sent_at: null, sent_on: null, sent_by: null, snapshot: null }, "That report");
