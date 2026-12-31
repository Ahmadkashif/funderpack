// Everything the screens and routes do with programs, people, sessions and "same person" answers.
import { z } from "zod";
import type { Outcome, OutcomeResult, Person, Records, Session, Visit } from "../engine/count/count.ts";
import { type Known, Register } from "../engine/people/match.ts";
import { tidy } from "../engine/people/names.ts";
import { INCOMES, RACES } from "../engine/report/cdbg.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import { open, seal } from "./seal.ts";

/** The part of a workspace this file needs, so the sample can use it too. */
export type Space = { id: string; data: Scoped };
const ALL = 1_000_000;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-10-05").refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d), "That day does not exist");
const birth = z.union([z.literal(""), z.string().regex(/^(19|20)\d{2}$/), day]).transform((x) => x || null);
const yesNo = z.enum(["yes", "no", ""]);
export const Answers = z.object({
  race: z.enum(["", ...RACES.map((r) => r.value)] as [string, ...string[]]), hispanic: yesNo, income: z.enum(["", ...INCOMES.map((r) => r.value)] as [string, ...string[]]),
  female_head: yesNo, disability: yesNo, veteran: yesNo, sex: z.string().trim().max(40), household: z.string().trim().max(3).regex(/^\d*$/, "Use a number"),
}).partial();
export const PersonIn = z.object({
  name: z.string().trim().min(1, "Give a name").max(120), birth: birth.optional(), phone: z.string().trim().max(30).optional(),
  zip: z.string().trim().max(10).regex(/^(\d{5}(-\d{4})?)?$/, "Use a five digit ZIP").optional(), answers: Answers.optional(),
});
export const ProgramIn = z.object({ name: z.string().trim().min(1, "Give the program a name").max(120), year_start: z.string().regex(/^(0[1-9]|1[0-2])-01$/).default("07-01") });
export const SessionIn = z.object({ program_id: z.string().max(64), date: day, title: z.string().trim().max(120).default(""), hours: z.number().min(0).max(24).nullable().default(null), headcount: z.number().int().min(0).max(100_000).nullable().default(null) });

export type ProgramRow = { id: string; name: string; year_start: string; created_at: string };
export type SessionRow = { id: string; program_id: string; date: string; title: string; hours: number | null; headcount: number | null; created_at: string };
export type VisitRow = { id: string; session_id: string; person_id: string; row_id: string | null };
type PersonRow = { id: string; code: string; sealed: string; answers: string; created_at: string };
type Hidden = { name: string; birth?: string | null; phone?: string | null; zip?: string | null; aliases?: string[] };
export type Somebody = Hidden & { id: string; code: string; aliases: string[]; answers: Record<string, string>; created_at: string };
type Choice = { id: string; a: string; b: string; same: number; decided_by: string; created_at: string };

const read = (ws: Space, r: PersonRow): Somebody => ({ aliases: [], ...open<Hidden>(ws.id, r.sealed), id: r.id, code: r.code, answers: JSON.parse(r.answers) as Record<string, string>, created_at: r.created_at });
export const people = (ws: Space) => ws.data.list<PersonRow>("person", { order: "code", limit: ALL }).map((r) => read(ws, r));
export const person = (ws: Space, id: string) => read(ws, ws.data.get<PersonRow>("person", id, "That person"));

export function addPerson(ws: Space, given: z.input<typeof PersonIn>): Somebody {
  const p = PersonIn.parse(given);
  const last = (db().prepare("select max(cast(substr(code, 3) as integer)) n from person where workspace_id = ?").get(ws.id) as { n: number | null }).n ?? 0;
  const row = ws.data.insert<PersonRow>("person", { code: `P-${String(last + 1).padStart(4, "0")}`, answers: filled(p.answers), sealed: seal(ws.id, { name: tidy(p.name), birth: p.birth ?? null, phone: p.phone || null, zip: p.zip || null, aliases: [] }) });
  return read(ws, row);
}
const filled = (a: Record<string, string | undefined> = {}) => Object.fromEntries(Object.entries(a).filter(([, v]) => v));

export function changePerson(ws: Space, id: string, given: Partial<z.input<typeof PersonIn>>): Somebody {
  const old = person(ws, id), p = PersonIn.partial().parse(given), has = (k: keyof typeof p) => p[k] !== undefined;
  const hidden: Hidden = { name: p.name ? tidy(p.name) : old.name, birth: has("birth") ? p.birth : old.birth, phone: has("phone") ? p.phone || null : old.phone, zip: has("zip") ? p.zip || null : old.zip, aliases: old.aliases };
  return read(ws, ws.data.update<PersonRow>("person", id, { sealed: seal(ws.id, hidden), answers: filled({ ...old.answers, ...p.answers }) }));
}
/** Remember another way this person's name has been written. */
export function addSpelling(ws: Space, id: string, name: string) {
  const p = person(ws, id), n = tidy(name);
  if (!n || n === p.name || p.aliases.includes(n) || p.aliases.length >= 12) return;
  ws.data.update("person", id, { sealed: seal(ws.id, { name: p.name, birth: p.birth, phone: p.phone, zip: p.zip, aliases: [...p.aliases, n] }) });
}

const choices = (ws: Space) => ws.data.list<Choice>("pair_choice", { limit: ALL });
/** Which record stands for which person, after everybody's "same person" answers. The lowest code stands for the group. */
export function standsFor(all: { id: string }[], picks: { a: string; b: string; same: number }[]): Map<string, string> {
  const up = new Map(all.map((p) => [p.id, p.id])), place = new Map(all.map((p, i) => [p.id, i]));
  const top = (x: string): string => { let y = x; while (up.get(y) !== y) y = up.get(y)!; up.set(x, y); return y; };
  for (const c of picks) if (c.same && up.has(c.a) && up.has(c.b)) {
    const a = top(c.a), b = top(c.b);
    if (a !== b) { if (place.get(a)! < place.get(b)!) up.set(b, a); else up.set(a, b); }
  }
  return new Map(all.map((p) => [p.id, top(p.id)]));
}

/** One entry for each real person, with every spelling and the facts of all their records. */
export type Whole = Somebody & { records: string[]; clashes: string[] };
export function wholePeople(ws: Space): { list: Whole[]; of: Map<string, string> } {
  const all = people(ws), of = standsFor(all, choices(ws)), out = new Map<string, Whole>();
  for (const p of all) {
    const top = of.get(p.id)!, w = out.get(top);
    if (!w) { out.set(top, { ...p, records: [p.id], clashes: [] }); continue; }
    w.records.push(p.id);
    w.aliases = [...new Set([...w.aliases, p.name, ...p.aliases])].filter((n) => n !== w.name);
    for (const k of ["birth", "phone", "zip"] as const) { if (w[k] && p[k] && w[k] !== p[k]) w.clashes.push(k); w[k] ??= p[k]; }
    for (const [k, v] of Object.entries(p.answers)) { if (w.answers[k] && w.answers[k] !== v) w.clashes.push(k); w.answers[k] ??= v; }
  }
  return { list: [...out.values()], of };
}

export const asKnown = (p: Somebody): Known => ({ id: p.id, name: p.name, aliases: p.aliases, birth: p.birth, phone: p.phone, zip: p.zip });
/** Everyone on file, with the pairs that somebody said are different people. */
export function register(ws: Space): Register {
  const { list, of } = wholePeople(ws);
  return new Register(list.map(asKnown), choices(ws).filter((c) => !c.same && of.has(c.a) && of.has(c.b)).map((c) => [of.get(c.a)!, of.get(c.b)!]));
}

export function choosePair(ws: Space, a: string, b: string, same: boolean, by: string) {
  if (a === b) throw new Oops(400, "Those are the same record.");
  person(ws, a); person(ws, b);
  const of = wholePeople(ws).of;
  if (!same && of.get(a) === of.get(b)) throw new Oops(409, "These two are joined. Undo that first.");
  return ws.data.insert<Choice>("pair_choice", { a, b, same, decided_by: by });
}
export const pairChoices = choices;

/** All records in the shape the counting code wants. Joined people are already one person here. */
export function recordsOf(ws: Space): Records {
  const { list, of } = wholePeople(ws), rows = <T>(t: string) => ws.data.list<T>(t, { limit: ALL });
  return {
    people: list.map((p): Person => ({ id: p.id, code: p.code, birth: p.birth, zip: p.zip, answers: p.answers })),
    sessions: rows<SessionRow>("meeting").map((s): Session => ({ id: s.id, programId: s.program_id, date: s.date, title: s.title, hours: s.hours, headcount: s.headcount })),
    visits: rows<VisitRow>("visit").map((v): Visit => ({ id: v.id, sessionId: v.session_id, personId: of.get(v.person_id) ?? v.person_id })),
    outcomes: rows<{ id: string; program_id: string; name: string; kind: "yes" | "change" }>("outcome").map((o): Outcome => ({ id: o.id, programId: o.program_id, name: o.name, kind: o.kind })),
    results: rows<{ id: string; outcome_id: string; person_id: string; date: string; reached: number }>("outcome_result").map((r): OutcomeResult => ({ id: r.id, outcomeId: r.outcome_id, personId: of.get(r.person_id) ?? r.person_id, date: r.date, reached: !!r.reached })),
  };
}
