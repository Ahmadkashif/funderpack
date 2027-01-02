import type { Scoped } from "../server/scoped.ts";
import { db } from "../server/db.ts";
import { momentIn } from "./clock.ts";
import { type Space, addPerson } from "./records.ts";
import { markSent } from "./reports.ts";

// Every name is made up. No place has these ZIP codes: the prefix 699 is not in use.
const WHO: [string, string, string, string, string, string, string][] = [
  // name, birth, zip, race, hispanic, income, female head of household
  ["Rosa Delgado", "1951-03-14", "69901", "white", "yes", "low", "yes"], ["Walter Simms", "1947-11-02", "69901", "black", "no", "extremely_low", "no"],
  ["Mei Tran", "1955-07-21", "69902", "asian", "no", "low", "no"], ["Harold Wexby", "1944-01-30", "69901", "white", "no", "moderate", "no"],
  ["Denise Okafor", "1958-09-09", "69902", "black", "no", "low", "yes"], ["Luis Barrera", "1949-05-17", "69901", "other_multi", "yes", "extremely_low", "no"],
  ["Patricia Nolan", "1953-12-05", "69901", "white", "no", "low", "yes"], ["Samuel Reyes", "1950-08-25", "69902", "white", "yes", "moderate", "no"],
  ["June Whitaker", "1946-02-11", "69901", "native", "no", "low", "yes"], ["Anil Kapadia", "1952-10-19", "69902", "asian", "no", "above", "no"],
  ["Gloria Mendez", "1957-04-03", "69901", "white", "yes", "extremely_low", "yes"], ["Frank Abbott", "1945-06-28", "69901", "white", "no", "", ""],
];

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  const ws: Space = { id, data };
  const program = data.insert<{ id: string }>("program", { name: "Senior lunch and learn (sample)", year_start: "07-01" });
  const folk = WHO.map(([name, birth, zip, race, hispanic, income, female_head]) => addPerson(ws, { name, birth, zip, answers: { race, hispanic: hispanic as "yes", income, female_head: female_head as "yes" } }));
  // Written another way on a later sheet, so the sample has a "same person?" question to answer.
  const again = addPerson(ws, { name: "Pat Nolan", zip: "69901" });
  const dates = ["2026-07-14", "2026-08-11", "2026-09-15", "2026-10-06", "2026-10-20", "2026-11-03", "2026-11-17", "2026-12-08"];
  const held: { id: string }[] = [];
  dates.forEach((date, d) => {
    const s = data.insert<{ id: string }>("meeting", { program_id: program.id, date, title: "Tuesday lunch", hours: 2 }); held.push(s);
    folk.forEach((p, i) => { if ((i * 5 + d * 3) % 7 < 3 && (d > 2 || i < 5)) data.insert("visit", { session_id: s.id, person_id: p.id }); });
    if (d === 5) data.insert("visit", { session_id: s.id, person_id: again.id });
  });
  const city = data.insert<{ id: string }>("funder", { name: "City block grant office (sample)", layout: "city", programs: [program.id], hide_under: 0 });
  const trust = data.insert<{ id: string }>("funder", { name: "Family foundation (sample)", layout: "foundation", programs: [program.id], hide_under: 5 });
  data.insert("report", { funder_id: city.id, title: "October to December 2026", from_date: "2026-10-01", to_date: "2026-12-31", due: "2027-01-15", words: { did: "We held five lunches with a short talk on health or money." } });
  data.insert("report", { funder_id: trust.id, title: "July to December 2026", from_date: "2026-07-01", to_date: "2026-12-31", due: "2027-01-29" });
  const walk = data.insert<{ id: string }>("outcome", { program_id: program.id, name: "Walks 20 minutes, three days a week" });
  // Each was asked at a lunch they came to.
  ([[0, 1, 7], [1, 0, 6], [2, 1, 6], [3, 1, 7], [6, 0, 7], [8, 1, 6]] as const).forEach(([i, reached, d]) => data.insert("outcome_result", { outcome_id: walk.id, person_id: folk[i]!.id, date: dates[d]!, reached }));
  // A report that went out in October, and a visit somebody found on a loose sheet afterwards.
  const sent = data.insert<{ id: string }>("report", { funder_id: city.id, title: "July to September 2026", from_date: "2026-07-01", to_date: "2026-09-30", due: "2026-10-15", words: { did: "We held three lunches with a short talk on health or money." } });
  markSent(ws, sent.id, "Dana, office", { sent_at: momentIn(ws, "2026-10-09", "11:20"), sent_on: "2026-10-09" });
  data.insert("visit", { session_id: held[2]!.id, person_id: folk[5]!.id });
  // The history, in office hours of the workspace's own zone. The workspace was there before all else.
  const dana = "Dana, office", lee = "Lee, front desk", added = (day: string) => [day, "13:15", lee, "session.added", day] as const;
  db().prepare("update audit set at = ?, user_id = null, user_name = ? where workspace_id = ? and action = 'workspace.created'").run(momentIn(ws, "2026-07-06", "09:45"), dana, id);
  const line = db().prepare("insert into audit (workspace_id, user_name, action, subject, at) values (?, ?, ?, ?, ?)");
  for (const [day, at, who, action, subject] of [
    ["2026-07-06", "10:02", dana, "program.added", "Senior lunch and learn (sample)"], ["2026-07-06", "10:10", dana, "people.imported", "12 people"],
    ["2026-07-08", "10:31", dana, "funder.added", "City block grant office (sample)"], ["2026-07-08", "10:36", dana, "funder.added", "Family foundation (sample)"],
    added(dates[0]!), added(dates[1]!), added(dates[2]!), added(dates[3]!),
    ["2026-10-09", "11:05", dana, "report.added", "July to September 2026"], ["2026-10-09", "11:20", dana, "report.marked as sent", "July to September 2026"], ["2026-10-13", "09:44", lee, "visit.added", "P-0006, 2026-09-15"],
    added(dates[4]!), added(dates[5]!), ["2026-11-03", "13:20", lee, "person.added", "P-0013"], added(dates[6]!), ["2026-11-17", "14:01", dana, "outcome.added", "Walks 20 minutes, three days a week"],
    ...["P-0002", "P-0003", "P-0009"].map((p, i) => ["2026-11-17", `14:0${i + 3}`, dana, "result.added", `Walks 20 minutes, three days a week, ${p}`] as const), added(dates[7]!),
    ...["P-0001", "P-0004", "P-0007"].map((p, i) => ["2026-12-08", `14:0${i + 3}`, dana, "result.added", `Walks 20 minutes, three days a week, ${p}`] as const),
    ["2026-12-14", "10:30", dana, "report.added", "October to December 2026"], ["2026-12-14", "10:40", dana, "report.added", "July to December 2026"],
  ] as const) line.run(id, who, action, subject, momentIn(ws, day, at));
}
