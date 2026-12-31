// Small helpers for pages.
import type { Counted, Records } from "@/engine/count/count";
import type { Behind } from "@/client/kit";

export const nice = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const today = () => new Date().toISOString().slice(0, 10);

/** Looks up what a number was counted from. Names are added here, for signed-in staff only. */
export function behind(c: Counted, r: Records, names: Map<string, string>): Behind {
  const people = new Set(c.people), sessions = new Set(c.sessions);
  return {
    people: r.people.filter((p) => people.has(p.id)).map((p) => ({ id: p.id, code: p.code, name: names.get(p.id) ?? "" })),
    sessions: r.sessions.filter((s) => sessions.has(s.id)).sort((a, b) => a.date.localeCompare(b.date)).map((s) => ({ id: s.id, date: s.date, title: s.title ?? "" })),
    visits: c.visits.length,
  };
}
