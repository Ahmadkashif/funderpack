import { ReportIn, type ReportRow } from "@/product/reports";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ reports: ws.data.list<ReportRow>("report", { desc: true }).map(({ snapshot: _, ...r }) => r) }));
export const POST = api(async ({ ws, body }) => {
  const given = await body(ReportIn);
  ws.data.get("funder", given.funder_id, "That funder");
  const report = ws.data.insert<ReportRow>("report", given);
  ws.record("report.added", report.title);
  return { report };
});
