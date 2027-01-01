import { z } from "zod";
import { assertFree, reportRemoval, versionsOf } from "@/product/finished";
import { type ReportRow, Words, build, markSent, reopen } from "@/product/reports";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

const Change = z.union([z.strictObject({ words: Words }), z.strictObject({ title: z.string().trim().min(1).max(160), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() }), z.strictObject({ do: z.enum(["sent", "reopen"]) })]);
export const GET = api(({ ws, params }) => { const row = ws.data.get<ReportRow>("report", params.id, "That report"), { funder, shown, changes } = build(ws, row); return { report: { ...row, snapshot: undefined }, funder, made: shown, changes, versions: versionsOf(ws.data, row.id).map(({ made: _, ...v }) => v) }; });
export const PATCH = api(async ({ ws, params, body }) => {
  const c = await body(Change), row = ws.data.get<ReportRow>("report", params.id, "That report");
  if ("do" in c) { const report = c.do === "sent" ? markSent(ws, row.id, ws.userName) : reopen(ws, row.id); ws.record(c.do === "sent" ? "report.marked as sent" : "report.opened again", row.title); return { report }; }
  if (row.state === "sent") throw new Oops(409, "This report was sent. Open it again to change it.");
  const report = ws.data.update<ReportRow>("report", row.id, c);
  ws.record("report.changed", row.title);
  return { report };
});
export const DELETE = api(({ ws, params }) => {
  const row = ws.data.get<ReportRow>("report", params.id, "That report");
  assertFree(reportRemoval(ws, row));
  ws.data.remove("report", row.id);
  ws.record("report.deleted", row.title);
});
