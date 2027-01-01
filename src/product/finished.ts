// What was sent stays: who may delete it, and the copies that are kept.
import type { Report } from "../engine/report/report.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Workspace } from "../server/workspace.ts";
import type { FunderRow, ReportRow } from "./reports.ts";

/** The database marks a report the first time it is sent. The mark stays when someone opens it again. */
type Who = Pick<Workspace, "id" | "role" | "data">;
/** What a button to delete needs: why this person can't, or the question to ask first. */
export type Removal = { blocked: string | null; ask: string };
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Says who can do it. Everyone in a workspace sees these names on the Workspace page. */
function askOwner(ws: Pick<Who, "id">) {
  const names = (db().prepare("select u.name from member m join user u on u.id = m.userId where m.organizationId = ? and m.role = 'owner' order by m.createdAt").all(ws.id) as { name: string }[]).map((o) => o.name);
  return `Only an owner can delete it.${!names.length ? "" : ` Ask ${names.length > 3 ? `${names.slice(0, 3).join(", ")} or another owner` : names.join(" or ")}.`}`;
}
export function reportRemoval(ws: Who, r: ReportRow): Removal {
  const copies = versionsOf(ws.data, r.id).length;
  return {
    blocked: r.finished_at && ws.role !== "owner" ? `This report was sent, so it is kept. ${askOwner(ws)}` : null,
    ask: `Delete this report?${r.finished_at ? " It was sent to a funder." : ""}${copies ? ` ${copies === 1 ? "The copy of what was sent goes" : `All ${copies} copies of what was sent go`} too.` : ""} Nobody can bring it back.`,
  };
}
/** Only an owner can delete a funder at all, so this only has to say what goes. */
export function funderQuestion(ws: Who, f: FunderRow) {
  const all = ws.data.list<ReportRow>("report", { where: { funder_id: f.id }, limit: 10_000 }), sent = all.filter((r) => r.finished_at).length;
  const was = sent === 1 && all.length === 1 ? "It was sent" : `${sent} of them ${sent === 1 ? "was" : "were"} sent`;
  return `Delete ${f.name}${all.length ? ` and its ${plural(all.length, "report")}` : ""}?${sent ? ` ${was}. The kept copies of what was sent go too.` : ""} Nobody can bring this back.`;
}
export function assertFree(r: Removal) { if (r.blocked) throw new Oops(403, r.blocked, "owner_only"); }

/** A report as it was sent, with the names it carried that day. */
export type Version = { id: string; report_id: string; funder: string; organization: string; title: string; from_date: string; to_date: string; made: string; sent_at: string; sent_on: string; sent_by: string };
/** Newest first. */
export const versionsOf = (d: Scoped, report_id: string) => d.list<Version>("report_version", { where: { report_id }, order: "sent_at", desc: true });
/** One version of this report. A version of another report is not found. */
export function versionOf(d: Scoped, report_id: string, id: string) { const v = d.find<Version>("report_version", id); return v?.report_id === report_id ? v : undefined; }
export const madeOf = (v: Version) => JSON.parse(v.made) as Report;
