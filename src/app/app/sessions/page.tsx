import type { Metadata } from "next";
import Link from "next/link";
import { SessionForm } from "@/client/forms";
import type { ProgramRow, SessionRow, VisitRow } from "@/product/records";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Sessions" };
export default async function Page() {
  const ws = await pageWorkspace(), programs = ws.data.list<ProgramRow>("program"), names = new Map(programs.map((p) => [p.id, p.name]));
  const all = ws.data.list<SessionRow>("meeting", { order: "date", desc: true, limit: 2000 }), n = new Map<string, Set<string>>();
  for (const v of ws.data.list<VisitRow>("visit", { limit: 1_000_000 })) n.set(v.session_id, (n.get(v.session_id) ?? new Set()).add(v.person_id));
  return (
    <>
      <h1>Sessions</h1>
      {programs.length === 0 ? <p>Add a program first, on <Link href="/app">Today</Link>.</p> : <details className="sheet" open={!all.length}><summary>Add a session</summary><div style={{ marginTop: "1rem" }}><SessionForm programs={programs.map((p) => ({ value: p.id, label: p.name }))} /></div></details>}
      <p><Link href="/print">Print a blank sign-in sheet</Link> that the camera reads well.</p>
      {all.length > 0 && <div className="sheet scroll" role="region" aria-label="Sessions" tabIndex={0}><table><thead><tr><th scope="col">Date</th><th scope="col">Session</th><th scope="col" className="n">People</th></tr></thead>
        <tbody>{all.map((s) => <tr key={s.id}><td className="num">{nice(s.date)}</td><td><Link href={`/app/sessions/${s.id}`}>{s.title || names.get(s.program_id)}</Link>{s.title && <><br /><small>{names.get(s.program_id)}</small></>}</td><td className="n">{n.get(s.id)?.size ?? s.headcount ?? 0}</td></tr>)}</tbody></table></div>}
    </>
  );
}
