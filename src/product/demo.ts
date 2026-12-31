// The numbers on the home page come from the same counting code as the product, run on twelve made-up people.
import type { Copy } from "@/client/pad";
import { Counter, type Measure, type Records } from "@/engine/count/count";

const W = "white", B = "black", A = "asian";
const people = ([[W, "yes", "low", "1951"], [B, "no", "extremely_low", "1947"], [A, "no", "low", "1955"], [W, "no", "moderate", "1944"], [B, "no", "low", "1968"], [W, "yes", "extremely_low", "1949"], [W, "no", "low", "1953"], [W, "yes", "moderate", "1972"], [B, "no", "low", "1946"], [A, "no", "low", "1952"], [W, "yes", "extremely_low", "1957"], [W, "no", "low", "1945"]] as const)
  .map(([race, hispanic, income, birth], i) => ({ id: `${i}`, code: `P-${String(i + 1).padStart(4, "0")}`, birth, answers: { race, hispanic, income } }));
const dates = ["2026-07-14", "2026-08-11", "2026-10-06", "2026-10-20", "2026-11-17", "2026-12-08"];
const r: Records = { people, outcomes: [], results: [], sessions: dates.map((date, i) => ({ id: `s${i}`, programId: "p", date, hours: 2 })), visits: dates.flatMap((_, d) => people.filter((_, i) => (i * 5 + d * 3) % 7 < 4 && (d > 1 || i < 6)).map((p) => ({ id: `${d}-${p.id}`, sessionId: `s${d}`, personId: p.id }))) };

const copy = (tab: string, funder: string, period: string, from: string, to: string, asks: [string, Measure][]): Copy => {
  const c = new Counter(r, { from, to, programIds: ["p"], yearStart: "07-01" }), code = new Map(people.map((p) => [p.id, p.code]));
  return { tab, funder, period, rows: asks.map(([label, m]) => { const n = c.count(m); return [label, String(n.value), n.people.length ? n.people.map((p) => code.get(p)!).sort() : n.sessions.map((s) => r.sessions.find((x) => x.id === s)!.date)]; }) };
};
export const demo = (): Copy[] => [
  copy("City", "City block grant", "October to December 2026", "2026-10-01", "2026-12-31", [["New people served", { kind: "new_people" }], ["Extremely low income", { kind: "new_people", field: "income", value: "extremely_low" }], ["Low income", { kind: "new_people", field: "income", value: "low" }], ["Hispanic or Latino", { kind: "new_people", field: "hispanic", value: "yes" }]]),
  copy("Foundation", "Community foundation", "July to December 2026", "2026-07-01", "2026-12-31", [["People served", { kind: "people" }], ["Visits", { kind: "visits" }], ["Sessions held", { kind: "sessions" }], ["Aged 62 and over", { kind: "people", field: "age", value: "62+" }]]),
  copy("Board", "Board meeting", "December 2026", "2026-12-01", "2026-12-31", [["People served", { kind: "people" }], ["Visits", { kind: "visits" }], ["Sessions held", { kind: "sessions" }], ["New this month", { kind: "new_people" }]]),
];
