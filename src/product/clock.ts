import { zoneOf } from "../server/zone.ts";

/** The time of a moment in this workspace, such as "8:05 PM EST". */
export const timeOf = (ws: { id: string }, moment: string) => new Date(moment).toLocaleTimeString("en-US", { timeZone: zoneOf(ws).zone, hour: "numeric", minute: "2-digit", timeZoneName: "short" });

/** The moment when a clock in this workspace shows this day and time. `at` is such as "09:30". */
export function momentIn(ws: { id: string }, day: string, at: string): string {
  const want = Date.parse(`${day}T${at}:00Z`), clock = new Intl.DateTimeFormat("sv-SE", { timeZone: zoneOf(ws).zone, dateStyle: "short", timeStyle: "medium" });
  const ahead = (t: number) => Date.parse(`${clock.format(t).replace(" ", "T")}Z`) - t;
  return new Date(want - ahead(want - ahead(want))).toISOString();
}
