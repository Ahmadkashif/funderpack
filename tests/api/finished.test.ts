import Database from "better-sqlite3";
import { strFromU8, unzipSync } from "fflate";
import { cpSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { funderQuestion, reportRemoval } from "@/product/finished";
import { db, migrate } from "@/server/db";
import { currentWorkspace } from "@/server/workspace";
import { Browser, join, type Person, signUp } from "./helpers";

const who = vi.hoisted(() => ({ ws: null as unknown }));
vi.mock("@/server/page", () => ({ pageWorkspace: async () => who.ws }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, usePathname: () => "/app", useRouter: () => ({}) }));
const spaceOf = async (p: Browser) => (await currentWorkspace(new Headers({ cookie: [...p.cookies].map(([k, v]) => `${k}=${v}`).join("; ") })))!;
async function see(p: Browser, id: string, version?: string) {
  who.ws = await spaceOf(p);
  const { default: Page } = await import("@/app/app/reports/[id]/page");
  return renderToStaticMarkup(await (Page as (x: object) => Promise<ReactElement>)({ params: Promise.resolve({ id }), searchParams: Promise.resolve(version === undefined ? {} : { version }) })).replace(/<!-- -->/g, "").replaceAll("&#x27;", "'");
}

let owner: Person, member: Person, program: string, funder: string, report: string;
const person = (name: string) => member.ok("POST", "/api/people", { name }).then((r) => r.person.id as string);
const session = (date: string) => member.ok("POST", "/api/sessions", { program_id: program, date, hours: 2 }).then((r) => r.session.id as string);
const came = (s: string, p: string) => member.ok("POST", `/api/sessions/${s}/visits`, { person_id: p, here: true });
const make = async (title = "Autumn") => (await member.ok("POST", "/api/reports", { funder_id: funder, title, from_date: "2026-10-01", to_date: "2026-12-31" })).report.id as string;
const go = async (what: "sent" | "reopen", id = report) => (await member.ok("PATCH", `/api/reports/${id}`, { do: what })).report;
const file = async (p: Browser, query: string, id = report) => { const res = await p.get(`/api/reports/${id}/file?${query}`); expect(res.status).toBe(200); return { text: strFromU8(new Uint8Array(await res.clone().arrayBuffer())), data: new Uint8Array(await res.arrayBuffer()), name: res.headers.get("content-disposition")! }; };
const count = (table: string) => (db().prepare(`select count(*) n from ${table} where workspace_id = ?`).get(owner.ws) as { n: number }).n;
beforeEach(async () => {
  owner = await signUp("Elm Center"); member = await join(owner);
  program = (await owner.ok("POST", "/api/programs", { name: "Lunch" })).program.id;
  funder = (await member.ok("POST", "/api/funders", { name: "City of Elm", layout: "city", programs: [program] })).funder.id;
  await came(await session("2026-10-05"), await person("Ann Bell")); report = await make();
  await member.ok("PATCH", `/api/reports/${report}`, { words: { did: "First words." } });
});
async function kept(id = report) {
  const res = await member.call("DELETE", `/api/reports/${id}`); expect(res.status).toBe(403);
  expect(await res.json()).toMatchObject({ code: "owner_only", error: `This report was sent, so it is kept. Only an owner can delete it. Ask ${owner.email.split("@")[0]}.` });
}

test("a member can delete a draft that was never sent", async () => {
  expect(await see(member, report)).toContain(">Delete report</button>");
  await member.ok("DELETE", `/api/reports/${report}`); expect(count("report")).toBe(0);
});

test("a report that was sent once is kept for an owner, also when it is open again", async () => {
  const sent = await go("sent"); expect(sent.finished_at).toBe(sent.sent_at); await kept();
  const again = await go("reopen"); expect(again).toMatchObject({ state: "draft", finished_at: sent.finished_at }); await kept();
  const ask = `Only an owner can delete it. Ask ${owner.email.split("@")[0]}.`, m = await see(member, report), o = await see(owner, report);
  expect(m).toContain(ask); expect(m).not.toContain(">Delete report</button>"); expect(o).not.toContain(ask); expect(o).toContain(">Delete report</button>");
  // The funder would take the report along, so it is for an owner too.
  expect((await member.call("DELETE", `/api/funders/${funder}`)).status).toBe(403); expect([count("report"), count("report_version")]).toEqual([1, 1]);
  const ws = await spaceOf(owner), row = () => ws.data.get<never>("report", report);
  expect(reportRemoval(ws, row()).ask).toBe("Delete this report? It was sent to a funder. The copy of what was sent goes too. Nobody can bring it back.");
  expect(funderQuestion(ws, ws.data.get("funder", funder))).toBe("Delete City of Elm and its 1 report? It was sent. The kept copies of what was sent go too. Nobody can bring this back.");
  await make("Spring"); await go("sent");
  expect(reportRemoval(ws, row()).ask).toContain("All 2 copies of what was sent go too."); expect(funderQuestion(ws, ws.data.get("funder", funder))).toContain("its 2 reports? 1 of them was sent.");
  await owner.ok("DELETE", `/api/reports/${report}`); expect([count("report"), count("report_version")]).toEqual([1, 0]);
});

test("every sent version stays as the funder got it", async () => {
  await go("sent"); const csv = await file(member, "as=csv"), body = (f: { data: Uint8Array }) => strFromU8(unzipSync(f.data)["word/document.xml"]!), word = body(await file(member, "as=docx")), paper = (h: string) => /<article.*<\/article>/s.exec(h)![0], first = paper(await see(member, report));
  expect(csv.text).toContain("First words."); for (const text of ["City of Elm", "Elm Center", "Autumn"]) expect(word).toContain(text); expect(word).not.toContain("Draft"); expect(await see(member, report)).not.toContain("Sent before");
  // New names for the funder and the organization do not reach a report that was sent, and a new person with a name from the words does not lock it.
  await member.ok("PATCH", `/api/funders/${funder}`, { name: "Town of Oak", layout: "foundation" }); db().prepare("update organization set name = 'Oak Center' where id = ?").run(owner.ws); await person("First Words");
  expect((await file(member, "as=csv")).text).toBe(csv.text); expect(body(await file(member, "as=docx"))).toBe(word); expect(await see(member, report)).toContain("<h1>City of Elm</h1>");
  await go("reopen"); await member.ok("PATCH", `/api/reports/${report}`, { words: { did: "Second try." } }); await member.ok("PATCH", `/api/reports/${report}`, { title: "Fall", due: null });
  await came(await session("2026-11-02"), await person("Carl Dorn"));
  const { versions: [one], report: now } = await member.ok("GET", `/api/reports/${report}`); expect(now.state).toBe("draft"); expect(one).toMatchObject({ funder: "City of Elm", organization: "Elm Center", title: "Autumn", sent_by: member.email.split("@")[0] }); expect(one.made).toBeUndefined();
  expect(body(await file(member, "as=docx"))).toMatch(/Draft\..*/);
  const old = await file(member, `as=csv&version=${one.id}`); expect(old.text).toBe(csv.text); expect(decodeURIComponent(old.name)).toContain(`City of Elm Autumn sent ${one.sent_on}.csv`);
  expect(body(await file(member, `as=docx&version=${one.id}`))).toBe(word); expect(strFromU8((await file(member, `as=pdf&version=${one.id}`)).data.slice(0, 5))).toBe("%PDF-");
  const page = await see(member, report, one.id); expect(paper(page)).toBe(first); expect(page).toContain("It can't be changed."); expect(page).not.toContain("Mark as sent"); expect(await see(member, report)).toContain(`/app/reports/${report}?version=${one.id}`);
  // Sent once more: both copies are there, newest first.
  await go("sent"); const { versions } = await member.ok("GET", `/api/reports/${report}`); expect(versions.map((v: { title: string }) => v.title)).toEqual(["Fall", "Autumn"]);
  const last = await see(member, report); expect(last).toContain(`version=${one.id}`); expect(last).not.toContain(`version=${versions[0].id}`);
  expect((await file(member, `as=csv&version=${one.id}`)).text).toBe(csv.text);
});

test("a copy opens only from its own report and in its own workspace", async () => {
  await go("sent"); const { versions: [v] } = await member.ok("GET", `/api/reports/${report}`), other = await make("Spring"), stranger = await signUp("Other");
  for (const [p, id, version] of [[member, other, v.id], [member, report, "nope"], [member, report, ""], [stranger, report, v.id]] as const) {
    expect((await p.get(`/api/reports/${id}/file?as=csv&version=${version}`)).status).toBe(404); await expect(see(p, id, version)).rejects.toThrow("not found");
  }
});

test("the sample's sent report has its copy, with the day it was sent", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample"); const sent = (await s.ok("GET", "/api/reports")).reports.find((r: { state: string }) => r.state === "sent");
  expect(sent.finished_at).toBe("2026-10-09T15:20:00.000Z"); expect((await s.ok("GET", `/api/reports/${sent.id}`)).versions).toMatchObject([{ sent_on: "2026-10-09", sent_by: "Dana, office" }]);
});

test("reports sent before this change get their mark and their copy, and every old row stays as it was", () => {
  const dir = mkdtempSync(path(tmpdir(), "before-")), d = new Database(":memory:"); for (const f of readdirSync("migrations").filter((x) => x !== "0103_finished.sql")) cpSync(path("migrations", f), path(dir, f));
  migrate(d, dir); const early = "2026-10-01T10:00:00.000Z", at = "2026-12-01T10:00:00.000Z", said = "2026-11-20T10:00:00.000Z";
  d.exec(`insert into organization (id, name, slug, createdAt) values ('w', 'Elm Center', 'w', '${at}'); insert into funder (id, workspace_id, name, layout) values ('f', 'w', 'City', 'city');
    insert into report (id, workspace_id, funder_id, title, from_date, to_date, state, sent_at, sent_on, sent_by, snapshot, created_at) values
      ('r1', 'w', 'f', 'Sent', '2026-07-01', '2026-09-30', 'sent', '${at}', '2026-11-30', 'Dana', '{"blocks":[]}', '${early}'), ('r2', 'w', 'f', 'Opened', '2026-07-01', '2026-09-30', 'draft', null, null, null, null, '${early}'),
      ('r3', 'w', 'f', 'Draft', '2026-07-01', '2026-09-30', 'draft', null, null, null, null, '${early}'), ('r4', 'w', 'f', 'Twin', '2026-07-01', '2026-09-30', 'draft', null, null, null, null, '${early}'), ('r5', 'w', 'f', 'Twin', '2026-07-01', '2026-09-30', 'draft', null, null, null, null, '${early}');
    insert into audit (workspace_id, user_name, action, subject, at) values ('w', 'Dana', 'report.marked as sent', 'Opened', '${said}'), ('w', 'Dana', 'report.opened again', 'Opened', '${at}'), ('w', 'Dana', 'report.marked as sent', 'Twin', '${said}')`);
  const all = () => d.prepare("select * from report order by id").all() as Record<string, unknown>[], before = all();
  expect(migrate(d)).toEqual(["0103_finished.sql"]); const now = all(); before.forEach((b, i) => expect(now[i]).toMatchObject(b));
  expect(now.map((x) => x.finished_at)).toEqual([at, said, null, null, null]);
  expect(d.prepare("select report_id, funder, organization, title, made, sent_on, sent_by from report_version").all()).toEqual([{ report_id: "r1", funder: "City", organization: "Elm Center", title: "Sent", made: '{"blocks":[]}', sent_on: "2026-11-30", sent_by: "Dana" }]);
  d.close(); rmSync(dir, { recursive: true });
});
