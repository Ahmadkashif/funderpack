// The report as plain rows, shared by the Word, PDF and spreadsheet files so that all three say the same.
import { RACES } from "../report/cdbg.ts";
import { HIDDEN, type Report, hides, notHispanic } from "../report/report.ts";

export type Part = { title: string; text?: string; head?: string[]; rows?: string[][]; note?: string };
export type Doc = { funder: string; organization: string; title: string; period: string; parts: Part[]; foot: string };

export function parts(r: Report): Part[] {
  return r.blocks.map((b): Part => {
    if (b.type === "words") return { title: b.label, text: b.text || "" };
    if (b.type === "number") return { title: b.label, rows: [[b.label, b.cells[0]!.shown]] };
    if (b.type === "split") return { title: b.label, rows: b.cells.map((c) => [c.label, c.shown]), ...(hides(b) ? { note: HIDDEN } : {}) };
    const at = (k: string) => b.cells.find((c) => c.key === k), all = [...RACES.map((x) => ({ value: x.value as string, label: x.label as string })), { value: "other", label: "Other" }, { value: "missing", label: "Not recorded" }];
    return { title: b.label, head: ["Race", "Hispanic or Latino", notHispanic(r)], rows: [...all.filter((x) => at(`${x.value}:not`)).map((x) => [x.label, at(`${x.value}:hispanic`)!.shown, at(`${x.value}:not`)!.shown]), ["Total", "", at("total")!.shown]], ...(hides(b) ? { note: HIDDEN } : {}) };
  });
}
