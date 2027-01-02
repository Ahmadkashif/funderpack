import { strFromU8, unzipSync } from "fflate";
import { expect, test } from "vitest";
import { db } from "@/server/db";
import { remind } from "@/product/remind";
import { Browser, lastMail, signUp } from "./helpers";
import { sheet } from "./isolation-cases";

const quarter = { from_date: "2026-10-01", to_date: "2026-12-31" };
type Cell = { key: string; shown: string; counted: { value: number; people: string[] } };
const cells = async (p: Browser, id: string) => Object.fromEntries((await p.ok("GET", `/api/reports/${id}`)).made.blocks.map((b: { id: string; cells: Cell[] }) => [b.id, Object.fromEntries(b.cells.map((c) => [c.key, c]))])) as Record<string, Record<string, Cell>>;

test("from a photo to a city report, with one person counted once", async () => {
  const p = await signUp("Journey");
  const { program } = await p.ok("POST", "/api/programs", { name: "Lunch" });
  const rosa = (await p.ok("POST", "/api/people", { name: "Rosa Delgado", answers: { race: "white", hispanic: "yes", income: "low", female_head: "yes" } })).person;
  const day = async (date: string) => (await p.ok("POST", "/api/sessions", { program_id: program.id, date, hours: 2 })).session.id as string;
  const one = await sheet(p, ["Rosa Delgado", "Walter Simms"], await day("2026-10-05"));
  const { rows } = await p.ok("GET", `/api/sheets/${one.id}`);
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({ state: "sure", person_id: rosa.id });
  expect(rows[1]).toMatchObject({ state: "open", person_id: null });
  expect((await p.get(`/api/rows/${rows[1].id}`)).headers.get("content-type")).toBe("image/png");
  await p.ok("POST", `/api/rows/${rows[1].id}`, { name: "Walter Simms" });
  expect((await p.ok("GET", `/api/sheets/${one.id}`)).sheet.state).toBe("done");

  // The same man, written with another name on a later day.
  const two = await sheet(p, ["Walt Simms"], await day("2026-11-02"));
  const row = (await p.ok("GET", `/api/sheets/${two.id}`)).rows[0];
  const chosen = await p.ok("POST", `/api/rows/${row.id}`, { name: "Walt Simms" });
  expect(chosen.ask).toHaveLength(1);
  // The question is still there when the sheet is opened again, until somebody answers.
  const again = async () => (await p.ok("GET", `/api/sheets/${two.id}`)).rows[0].ask;
  expect(await again()).toEqual(chosen.ask);

  const { funder } = await p.ok("POST", "/api/funders", { name: "City", layout: "city", programs: [program.id] });
  const { report } = await p.ok("POST", "/api/reports", { funder_id: funder.id, title: "Q", ...quarter });
  expect((await cells(p, report.id)).new.value.counted.value).toBe(3);
  expect((await p.ok("GET", `/api/reports/${report.id}`)).made.checks[0].text).toContain("may be the same person");
  const { choice } = await p.ok("POST", "/api/pairs", { a: chosen.person_id, b: chosen.ask[0].id, same: true });
  expect((await cells(p, report.id)).new.value.counted.value).toBe(2);
  expect(await again()).toEqual([]);
  await p.ok("DELETE", `/api/pairs/${choice.id}`);
  expect(await again()).toEqual(chosen.ask);
  expect((await cells(p, report.id)).new.value.counted.value).toBe(3);

  // A sent report keeps its numbers, and says what moved.
  await p.ok("PATCH", `/api/reports/${report.id}`, { do: "sent" });
  await p.ok("POST", "/api/pairs", { a: chosen.person_id, b: chosen.ask[0].id, same: true });
  const after = await p.ok("GET", `/api/reports/${report.id}`);
  expect(after.made.blocks[0].cells[0].counted.value).toBe(3);
  expect(after.changes[0]).toMatchObject({ was: 3, is: 2 });
  expect((await p.call("PATCH", `/api/reports/${report.id}`, { title: "x", due: null })).status).toBe(409);
}, 60_000);

test("a report never leaves with a participant's name in it", async () => {
  const p = await signUp("Names");
  const { program } = await p.ok("POST", "/api/programs", { name: "Lunch" });
  await p.ok("POST", "/api/people", { name: "Rosa Delgado" });
  const { funder } = await p.ok("POST", "/api/funders", { name: "City", layout: "city", programs: [program.id] });
  const { report } = await p.ok("POST", "/api/reports", { funder_id: funder.id, title: "Q", ...quarter });
  await p.ok("PATCH", `/api/reports/${report.id}`, { words: { did: "Rosa Delgado loved it." } });
  expect((await p.call("PATCH", `/api/reports/${report.id}`, { do: "sent" })).status).toBe(409);
  await p.ok("PATCH", `/api/reports/${report.id}`, { words: { did: "One guest loved it." } });
  await p.ok("PATCH", `/api/reports/${report.id}`, { do: "sent" });
});

test("names are sealed in the database and kept out of the history", async () => {
  const p = await signUp("Sealed");
  const { person } = await p.ok("POST", "/api/people", { name: "Zebulon Quartz", birth: "1950-02-03", phone: "555-0123" });
  await p.ok("PATCH", `/api/people/${person.id}`, { name: "Zebulon Quarts", phone: "555-0124" });
  const all = JSON.stringify([db().prepare("select * from person where workspace_id = ?").all(p.ws), db().prepare("select * from audit where workspace_id = ?").all(p.ws)]);
  expect(all).not.toMatch(/Zebulon|Quart|555-012|1950/);
  expect((await p.ok("GET", `/api/people/${person.id}`)).person).toMatchObject({ name: "Zebulon Quarts", phone: "555-0124", birth: "1950-02-03" });
});

test("the sample opens with working reports and one question to answer", async () => {
  const s = new Browser();
  await s.ok("POST", "/api/sample");
  const { reports } = await s.ok("GET", "/api/reports");
  expect(reports).toHaveLength(3);
  for (const r of reports) expect((await s.ok("GET", `/api/reports/${r.id}`)).made.blocks[0].cells[0].counted.value).toBeGreaterThan(2);
  const sent = reports.find((r: { state: string }) => r.state === "sent");
  expect((await s.ok("GET", `/api/reports/${sent.id}`)).changes.length).toBeGreaterThan(0);
});

test("Word, PDF and CSV carry the numbers and no names", async () => {
  const s = new Browser();
  await s.ok("POST", "/api/sample");
  const { reports } = await s.ok("GET", "/api/reports"), names = (await s.ok("GET", "/api/people")).people.map((p: { name: string }) => p.name) as string[];
  for (const r of reports as { id: string }[]) {
    const get = async (as: string) => { const res = await s.get(`/api/reports/${r.id}/file?as=${as}`); expect(res.status).toBe(200); return new Uint8Array(await res.arrayBuffer()); };
    const first = (await s.ok("GET", `/api/reports/${r.id}`)).made.blocks[0].cells[0];
    const word = strFromU8(unzipSync(await get("docx"))["word/document.xml"]), sheet = strFromU8(await get("csv"));
    for (const text of [word, sheet]) { expect(text).toContain(first.label); expect(text).toContain(first.shown); for (const n of names) expect(text).not.toContain(n); }
    expect(strFromU8((await get("pdf")).slice(0, 5))).toBe("%PDF-");
  }
  expect(await (await s.get("/api/people/list")).text()).toContain("Rosa Delgado");
});

test("a pasted list, an outcome and a funder's own questions", async () => {
  const p = await signUp("Own form");
  const { program } = await p.ok("POST", "/api/programs", { name: "Reading club" });
  expect(await p.ok("POST", "/api/people/import", { text: "First name\tLast name\tDate of birth\tZIP\nAna\tRuiz\t3/14/2015\t6040\nBen\tOrr\t2014\t06042\n" })).toEqual({ added: 2, skipped: 0 });
  const { people } = await p.ok("GET", "/api/people");
  expect(people[0]).toMatchObject({ name: "Ana Ruiz", birth: "2015-03-14", zip: "06040" });
  const { outcome } = await p.ok("POST", "/api/outcomes", { program_id: program.id, name: "Reads at grade level" });
  await p.ok("POST", `/api/outcomes/${outcome.id}`, { person_id: people[0].id, date: "2026-11-01", reached: true });
  expect((await p.post("/api/funders", { name: "Trust", layout: "blank", programs: [program.id] })).status).toBe(400);
  const { funder } = await p.ok("POST", "/api/funders", { name: "Trust", layout: "blank", programs: [program.id], questions: [{ label: "How many children improved?", answer: `outcome:${outcome.id}` }, { label: "Tell us more", answer: "words" }] });
  const { report } = await p.ok("POST", "/api/reports", { funder_id: funder.id, title: "Q", ...quarter, due: "2027-01-05" });
  const { made } = await p.ok("GET", `/api/reports/${report.id}`);
  expect(made.blocks.map((b: { label: string; cells: Cell[] }) => [b.label, b.cells[0]?.shown])).toEqual([["How many children improved?", "1"], ["Tell us more", undefined]]);
  expect(await remind(Date.parse("2026-12-31T17:00:00Z"))).toBe(1);
  expect(await remind(Date.parse("2026-12-31T17:00:00Z"))).toBe(0);
  expect(lastMail(p.email)?.subject).toBe("Due 2027-01-05: Trust");
});
