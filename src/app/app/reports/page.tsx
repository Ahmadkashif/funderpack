import type { Metadata } from "next";
import Link from "next/link";
import { ReportForm } from "@/client/forms";
import type { FunderRow, ReportRow } from "@/product/reports";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Reports" };
export default async function Page() {
  const ws = await pageWorkspace(), funders = ws.data.list<FunderRow>("funder"), who = new Map(funders.map((f) => [f.id, f.name])), reports = ws.data.list<ReportRow>("report", { order: "to_date", desc: true });
  return (
    <>
      <h1>Reports</h1>
      {!funders.length ? <p><Link href="/app/funders">Add a funder first</Link>, so we know what they ask for.</p> : <details className="sheet" open={!reports.length}><summary>Make a report</summary><div style={{ marginTop: "1rem" }}><ReportForm funders={funders.map((f) => ({ value: f.id, label: f.name }))} /></div></details>}
      {reports.length > 0 && <ul className="list">{reports.map((r) => <li key={r.id} className={`sheet ${r.state === "sent" ? "copy" : ""}`} style={{ margin: "0 0 .75rem" }}><div className="row apart"><span><Link href={`/app/reports/${r.id}`}><strong>{r.title}</strong></Link><br />{who.get(r.funder_id)}</span><span>{r.state === "sent" ? `Sent ${nice(r.sent_on!)}` : r.due ? `Draft, due ${nice(r.due)}` : "Draft"}</span></div></li>)}</ul>}
    </>
  );
}
