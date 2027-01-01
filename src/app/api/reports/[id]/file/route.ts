import { parts } from "@/engine/files/table";
import { csv, docx, pdf } from "@/engine/files/write";
import { madeOf, versionOf, versionsOf } from "@/product/finished";
import { type ReportRow, build } from "@/product/reports";
import { nice } from "@/product/view";
import { api, download } from "@/server/api";
import { Oops, notFound } from "@/server/errors";

/** A draft is made from today's records. A sent report, and any earlier one, comes from the copy that was kept. */
export const GET = api(async ({ ws, params, req }) => {
  const row = ws.data.get<ReportRow>("report", params.id, "That report"), query = new URL(req.url).searchParams, as = query.get("as"), id = query.get("version");
  const kept = id !== null ? versionOf(ws.data, row.id, id) : row.state === "sent" ? versionsOf(ws.data, row.id)[0] : undefined;
  if (id !== null && !kept) throw notFound("That sent copy");
  const { funder, shown, names } = kept ? { funder: kept.funder, shown: madeOf(kept), names: [] } : (({ funder, ...b }) => ({ ...b, funder: funder.name }))(build(ws, row));
  if (names.length) throw new Oops(409, "Your words contain a participant's name. Take it out, then download.");
  const { title, from_date, to_date } = kept ?? row;
  const doc = { funder, organization: kept?.organization ?? ws.name, title, period: `${nice(from_date)} to ${nice(to_date)}`, parts: parts(shown), foot: `${kept ? "" : "Draft. "}Each person is counted once.` };
  const clean = (s: string) => s.replace(/[^\p{L}\p{N} -]+/gu, "").trim(), file = (clean(`${funder} ${title}`).slice(0, 100) || "report") + (id !== null ? ` sent ${kept!.sent_on}` : "");
  ws.record("report.downloaded", title, undefined, { as: as ?? "", ...(id !== null && { sent: kept!.sent_on }) });
  if (as === "docx") return download(docx(doc), `${file}.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  if (as === "pdf") return download(await pdf(doc), `${file}.pdf`, "application/pdf");
  if (as === "csv") return download(csv(doc), `${file}.csv`, "text/csv; charset=utf-8");
  throw new Oops(400, "Choose Word, PDF or CSV.");
}, { always: true });
