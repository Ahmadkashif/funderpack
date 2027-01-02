import { afterEach, expect, test, vi } from "vitest";
import { POST as start } from "@/app/api/sample/route";
import { timeOf } from "@/product/clock";
import { people } from "@/product/records";
import { type AuditRow, history } from "@/server/audit";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { dayOf, today } from "@/server/zone";
import { product } from "../../product.config";
import { Browser, password, signUp } from "./helpers";

afterEach(() => { vi.useRealTimers(); });
async function visitor(zone = "America/New_York") {
  const b = new Browser();
  const res = await start(new Request(new URL("/api/sample", process.env.APP_URL), { method: "POST", headers: { "content-type": "application/json", origin: process.env.APP_URL!, "x-forwarded-for": b.address, "x-time-zone": zone }, body: "{}" }));
  expect(res.status).toBe(200);
  for (const c of res.headers.getSetCookie()) { const [, k, v] = /^([^=]+)=([^;]*)/.exec(c)!; b.cookies.set(k!, v!); }
  const { id } = db().prepare("select id from workspace where sample = 1 order by rowid desc").get() as { id: string };
  return Object.assign(b, { ws: id, data: scoped(id) });
}
const late = (due: string | null, now: string) => !!due && due < now;

test.each(["2026-12-30T15:00:00Z", "2027-01-20T15:00:00Z", "2027-03-01T15:00:00Z", "2028-07-01T15:00:00Z"])("opened at %s, a sample is on its own day and no report is late", async (now) => {
  const v = await visitor();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  expect(today({ id: v.ws })).toBe("2027-01-04");
  const drafts = v.data.list<{ state: string; due: string | null }>("report").filter((r) => r.state === "draft");
  expect(drafts.map((r) => r.due).sort()).toEqual(["2027-01-15", "2027-01-29"]);
  expect(drafts.some((r) => late(r.due, today({ id: v.ws })))).toBe(false);
  for (const d of drafts) expect([0, 6]).not.toContain(new Date(d.due!).getUTCDay());
});

test("what a visitor adds stays with the sample's day, and keeps the date they typed", async () => {
  const v = await visitor("America/Los_Angeles"), { programs } = await v.ok("GET", "/api/programs"), { reports } = await v.ok("GET", "/api/reports");
  const { session } = await v.ok("POST", "/api/sessions", { program_id: programs[0].id, date: "2027-03-01", title: "Mine" });
  expect(session.date).toBe("2027-03-01");
  await v.ok("POST", "/api/people", { name: "Somebody New" });
  const city = reports.find((r: { title: string }) => r.title.startsWith("Oct"));
  await v.ok("PATCH", `/api/reports/${city.id}`, { do: "sent" });
  expect(db().prepare("select sent_on from report where id = ?").get(city.id)).toEqual({ sent_on: "2027-01-04" });
  const mine = history(v.ws).filter((h) => h.user_name === "Sample visitor");
  expect(mine.map((h) => h.action)).toEqual(expect.arrayContaining(["session.added", "person.added", "report.marked as sent"]));
  for (const h of mine) expect(dayOf({ id: v.ws }, h.at)).toBe("2027-01-04");
  expect((await v.get("/api/workspace/export")).headers.get("content-disposition")).toContain("2027-01-04");
});

test("a real workspace never has the sample's day, also when its owner came from a sample", async () => {
  const v = await visitor(), real = await signUp(), was = v.ws;
  await v.ok("POST", "/api/auth/sign-up/email", { name: "Ann", email: "from-sample@example.com", password });
  expect(db().prepare("select 1 from workspace where id = ?").get(was)).toBeUndefined();
  const own = await v.ok<{ id: string }>("POST", "/api/workspaces", { name: "Ours" });
  const now = new Date("2027-03-01T17:00:00Z"); vi.useFakeTimers({ toFake: ["Date"], now });
  for (const id of [own.id, real.ws]) { expect(today({ id })).toBe("2027-03-01"); expect(dayOf({ id }, now)).toBe("2027-03-01"); }
  expect(db().prepare("select sample from workspace where id = ?").get(own.id)).toEqual({ sample: 0 });
  // Only a visitor's workspace can be a sample, and nothing sets the mark later.
  expect((await real.post("/api/auth/organization/update", { organizationId: real.ws, data: { name: "Ours", sample: 1 } })).status).toBeLessThan(500);
  expect(db().prepare("select sample from workspace where id = ?").get(real.ws)).toEqual({ sample: 0 });
});

test.each(["America/New_York", "America/Los_Angeles", "Pacific/Honolulu", "Asia/Tokyo"])("the sample's history in %s: office hours, in order, with no gaps", async (zone) => {
  const v = await visitor(zone), ws = { id: v.ws }, lines = (history(v.ws, { count: 200 }) as AuditRow[]).sort((a, b) => a.at.localeCompare(b.at));
  expect(lines[0]).toMatchObject({ action: "workspace.created", user_name: "Dana, office" });
  for (const h of lines) {
    expect(timeOf(ws, h.at)).toMatch(/^(9|10|11):\d\d AM|^(1|2):\d\d PM/);
    expect([0, 6]).not.toContain(new Date(dayOf(ws, h.at)).getUTCDay());
  }
  const of = (action: string) => lines.filter((h) => h.action === action), names = (table: string, field: string) => v.data.list<Record<string, string>>(table).map((r) => r[field]).sort();
  expect(of("session.added").map((h) => h.subject)).toEqual(names("meeting", "date"));
  for (const h of of("session.added")) expect(dayOf(ws, h.at)).toBe(h.subject);
  expect(of("funder.added").map((h) => h.subject).sort()).toEqual(names("funder", "name"));
  expect(of("report.added").map((h) => h.subject).sort()).toEqual(names("report", "title"));
  expect(of("result.added")).toHaveLength(6);
});

test("the sample's people have ZIP codes that no place has, and results on days they came", async () => {
  const v = await visitor(), ws = { id: v.ws, data: v.data }, visits = v.data.list<{ session_id: string; person_id: string }>("visit", { limit: 1000 }), held = new Map(v.data.list<{ id: string; date: string }>("meeting").map((s) => [s.id, s.date]));
  expect(new Set(people(ws).map((p) => p.zip))).toEqual(new Set(["69901", "69902"]));
  const results = v.data.list<{ person_id: string; date: string; reached: number }>("outcome_result");
  expect([results.length, results.filter((r) => r.reached).length]).toEqual([6, 4]);
  for (const r of results) expect(visits.some((x) => x.person_id === r.person_id && held.get(x.session_id) === r.date)).toBe(true);
  expect(product.sampleDay).toBe("2027-01-04");
});
