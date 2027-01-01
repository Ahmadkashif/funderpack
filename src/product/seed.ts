import type { Scoped } from "../server/scoped.ts";
import { db } from "../server/db.ts";
import { type Space, addPerson } from "./records.ts";
import { markSent } from "./reports.ts";

// Every name is made up.
const WHO: [string, string, string, string, string, string, string][] = [
  // name, birth, zip, race, hispanic, income, female head of household
  ["Rosa Delgado", "1951-03-14", "06040", "white", "yes", "low", "yes"], ["Walter Simms", "1947-11-02", "06040", "black", "no", "extremely_low", "no"],
  ["Mei Tran", "1955-07-21", "06042", "asian", "no", "low", "no"], ["Harold Finch", "1944-01-30", "06040", "white", "no", "moderate", "no"],
  ["Denise Okafor", "1958-09-09", "06042", "black", "no", "low", "yes"], ["Luis Barrera", "1949-05-17", "06040", "other_multi", "yes", "extremely_low", "no"],
  ["Patricia Nolan", "1953-12-05", "06040", "white", "no", "low", "yes"], ["Samuel Reyes", "1950-08-25", "06042", "white", "yes", "moderate", "no"],
  ["June Whitaker", "1946-02-11", "06040", "native", "no", "low", "yes"], ["Anil Kapadia", "1952-10-19", "06042", "asian", "no", "above", "no"],
  ["Gloria Mendez", "1957-04-03", "06040", "white", "yes", "extremely_low", "yes"], ["Frank Abbott", "1945-06-28", "06040", "white", "no", "", ""],
];

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  const ws: Space = { id, data };
  const program = data.insert<{ id: string }>("program", { name: "Senior lunch and learn (sample)", year_start: "07-01" });
  const folk = WHO.map(([name, birth, zip, race, hispanic, income, female_head]) => addPerson(ws, { name, birth, zip, answers: { race, hispanic: hispanic as "yes", income, female_head: female_head as "yes" } }));
  // Written another way on a later sheet, so the sample has a "same person?" question to answer.
  const again = addPerson(ws, { name: "Pat Nolan", zip: "06040" });
  const dates = ["2026-07-14", "2026-08-11", "2026-09-15", "2026-10-06", "2026-10-20", "2026-11-03", "2026-11-17", "2026-12-08"];
  const held: { id: string }[] = [];
  dates.forEach((date, d) => {
    const s = data.insert<{ id: string }>("meeting", { program_id: program.id, date, title: "Tuesday lunch", hours: 2 }); held.push(s);
    folk.forEach((p, i) => { if ((i * 5 + d * 3) % 7 < 3 && (d > 2 || i < 5)) data.insert("visit", { session_id: s.id, person_id: p.id }); });
    if (d === 5) data.insert("visit", { session_id: s.id, person_id: again.id });
  });
  const city = data.insert<{ id: string }>("funder", { name: "City block grant office (sample)", layout: "city", programs: [program.id], hide_under: 0 });
  const trust = data.insert<{ id: string }>("funder", { name: "Riverbend Foundation (sample)", layout: "foundation", programs: [program.id], hide_under: 5 });
  data.insert("report", { funder_id: city.id, title: "October to December 2026", from_date: "2026-10-01", to_date: "2026-12-31", due: "2027-01-15", words: { did: "We held five lunches with a short talk on health or money." } });
  data.insert("report", { funder_id: trust.id, title: "July to December 2026", from_date: "2026-07-01", to_date: "2026-12-31", due: "2027-01-31" });
  const walk = data.insert<{ id: string }>("outcome", { program_id: program.id, name: "Walks 20 minutes, three days a week" });
  [[0, 1], [1, 0], [2, 1], [3, 1], [6, 0], [8, 1]].forEach(([i, reached]) => data.insert("outcome_result", { outcome_id: walk.id, person_id: folk[i!]!.id, date: "2026-11-17", reached: reached! }));
  // A report that went out in October, and a visit somebody found on a loose sheet afterwards.
  const sent = data.insert<{ id: string }>("report", { funder_id: city.id, title: "July to September 2026", from_date: "2026-07-01", to_date: "2026-09-30", due: "2026-10-15", words: { did: "We held three lunches with a short talk on health or money." } });
  markSent(ws, sent.id, "Dana, office");
  data.update("report", sent.id, { sent_at: "2026-10-09T15:20:00.000Z", sent_on: "2026-10-09" });
  data.insert("visit", { session_id: held[2]!.id, person_id: folk[5]!.id });
  const line = db().prepare("insert into audit (workspace_id, user_name, action, subject, at) values (?, ?, ?, ?, ?)");
  for (const [at, who, action, subject] of [
    ["2026-07-06T14:02", "Dana, office", "program.added", "Senior lunch and learn (sample)"], ["2026-07-06T14:10", "Dana, office", "people.imported", "12 people"], ["2026-07-08T16:31", "Dana, office", "funder.added", "City block grant office (sample)"],
    ["2026-07-14T18:05", "Lee, front desk", "session.added", "2026-07-14"], ["2026-08-11T18:12", "Lee, front desk", "session.added", "2026-08-11"], ["2026-09-15T18:03", "Lee, front desk", "session.added", "2026-09-15"],
    ["2026-10-09T15:20", "Dana, office", "report.marked as sent", "July to September 2026"], ["2026-10-13T13:44", "Lee, front desk", "visit.added", "P-0006, 2026-09-15"], ["2026-11-03T18:20", "Lee, front desk", "person.added", "P-0013"],
    ["2026-11-17T19:01", "Dana, office", "outcome.added", "Walks 20 minutes, three days a week"], ["2026-12-08T18:09", "Lee, front desk", "session.added", "2026-12-08"], ["2026-12-14T10:30", "Dana, office", "report.added", "October to December 2026"],
  ] as const) line.run(id, who, action, subject, `${at}:00.000Z`);
}
