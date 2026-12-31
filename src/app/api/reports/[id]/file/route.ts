import { parts } from "@/engine/files/table";
import { csv, docx, pdf } from "@/engine/files/write";
import { type ReportRow, build } from "@/product/reports";
import { nice } from "@/product/view";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";

export const GET = api(async ({ ws, params, req }) => {
  const row = ws.data.get<ReportRow>("report", params.id, "That report"), { funder, shown, names } = build(ws, row), as = new URL(req.url).searchParams.get("as");
  if (names.length) throw new Oops(409, "Your words contain a participant's name. Take it out, then download.");
  const doc = { funder: funder.name, organization: ws.name, title: row.title, period: `${nice(row.from_date)} to ${nice(row.to_date)}`, parts: parts(shown), foot: `${row.state === "sent" ? "" : "Draft. "}Each person is counted once.` };
  const file = `${funder.name} ${row.title}`.replace(/[^\p{L}\p{N} -]+/gu, "").trim().slice(0, 100) || "report";
  ws.record("report.downloaded", row.title, undefined, { as: as ?? "" });
  if (as === "docx") return download(docx(doc), `${file}.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  if (as === "pdf") return download(await pdf(doc), `${file}.pdf`, "application/pdf");
  if (as === "csv") return download(csv(doc), `${file}.csv`, "text/csv; charset=utf-8");
  throw new Oops(400, "Choose Word, PDF or CSV.");
}, { always: true });
