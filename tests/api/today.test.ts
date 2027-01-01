import { afterEach, expect, test, vi } from "vitest";
import { remind } from "@/product/remind";
import { db } from "@/server/db";
import { type Person, signUp } from "./helpers";

afterEach(() => { vi.useRealTimers(); });
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const quarter = { from_date: "2026-10-01", to_date: "2026-12-31" };
const inZone = async (zone: string) => { const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone }); return p; };
const reportOf = async (p: Person, due: string | null = null) => {
  const { program } = await p.ok("POST", "/api/programs", { name: "Lunch" }), { funder } = await p.ok("POST", "/api/funders", { name: "City", layout: "city", programs: [program.id] });
  return (await p.ok("POST", "/api/reports", { funder_id: funder.id, title: "Q", ...quarter, due })).report.id as string;
};
const row = (id: string) => db().prepare("select * from report where id = ?").get(id) as { sent_on: string | null; reminded_at: string | null };

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-13", "2027-01-21", "2027-01-22"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-13", "2027-01-21", "2027-01-22"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15", "2027-01-14", "2027-01-22", "2027-01-23"]])("%s: reports are sent and due by the day there", async (zone, now, day, before, week, later) => {
  at(now);
  const p = await inZone(zone), id = await reportOf(p); await p.ok("PATCH", `/api/reports/${id}`, { do: "sent" });
  expect(row(id).sent_on).toBe(day);
  expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(day);
  // The email goes out from a week before until the day itself.
  const ids: string[] = []; for (const due of [before, day, week, later]) ids.push(await reportOf(p, due));
  await remind(); expect(ids.map((x) => !!row(x).reminded_at)).toEqual([false, true, true, false]);
});

test("one run of the reminders uses the day of each workspace", async () => {
  at("2027-01-14T20:00:00Z");
  const here = await reportOf(await inZone("America/New_York"), "2027-01-22"), there = await reportOf(await inZone("Asia/Tokyo"), "2027-01-22");
  await remind(); expect([here, there].map((x) => !!row(x).reminded_at)).toEqual([false, true]);
  at("2027-01-15T05:00:00Z"); await remind(); expect(row(here).reminded_at).not.toBeNull();
});

test("a new zone doesn't move the day a report was sent", async () => {
  at("2027-01-15T01:00:00Z");
  const p = await signUp(), id = await reportOf(p, "2027-01-31"); await p.ok("PATCH", `/api/reports/${id}`, { do: "sent" });
  const before = row(id); expect(before.sent_on).toBe("2027-01-14");
  for (const zone of ["Pacific/Honolulu", "Pacific/Auckland"]) { await p.ok("PUT", "/api/workspace/zone", { zone }); expect(row(id)).toEqual(before); }
  await p.ok("PATCH", `/api/reports/${id}`, { do: "reopen" }); expect(row(id).sent_on).toBeNull();
});
