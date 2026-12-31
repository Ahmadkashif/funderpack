import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { PhotoForm, SampleSheet, SessionForm } from "@/client/forms";
import { type ProgramRow, type SessionRow, type VisitRow, people } from "@/product/records";
import type { SheetRow } from "@/product/sheets";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Session" };
const SAY = { waiting: "Waiting", reading: "Being read", check: "Needs checking", done: "Checked", failed: "Needs help" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const ws = await pageWorkspace(), s = ws.data.find<SessionRow>("meeting", (await params).id);
  if (!s) notFound();
  const programs = ws.data.list<ProgramRow>("program"), here = new Set(ws.data.list<VisitRow>("visit", { where: { session_id: s.id }, limit: 10_000 }).map((v) => v.person_id));
  const all = people(ws), sheets = ws.data.list<SheetRow>("sheet", { where: { session_id: s.id } });
  return (
    <>
      <p><Link href="/app/sessions">All sessions</Link></p>
      <h1>{s.title || programs.find((p) => p.id === s.program_id)?.name}, {nice(s.date)}</h1>
      <div className="two">
        <section className="sheet" aria-labelledby="ph"><h2 id="ph">Sign-in sheets</h2>
          <ul className="list">{sheets.map((x, i) => <li className="row apart" key={x.id}><Link href={`/app/sheets/${x.id}`}>Sheet {i + 1}</Link><span className={x.state === "done" ? "soft" : ""}>{SAY[x.state]}</span></li>)}</ul>
          <PhotoForm sessionId={s.id} />
          {ws.sample && sheets.length === 0 && <div style={{ marginTop: "1.5rem" }}><SampleSheet sessionId={s.id} /></div>}
        </section>
        <section className="sheet" aria-labelledby="who"><h2 id="who">{here.size} {here.size === 1 ? "person" : "people"} here</h2>
          <ul className="list">{all.filter((p) => here.has(p.id)).map((p) => <li className="row apart" key={p.id}><Link href={`/app/people/${p.id}`}>{p.name}</Link><Do path={`/api/sessions/${s.id}/visits`} body={{ person_id: p.id, here: false }}>Remove</Do></li>)}</ul>
          <details><summary>Mark somebody present by hand</summary><ul className="list">{all.filter((p) => !here.has(p.id)).map((p) => <li className="row apart" key={p.id}><span>{p.name} <small>{p.code}</small></span><Do path={`/api/sessions/${s.id}/visits`} body={{ person_id: p.id, here: true }}>Present</Do></li>)}</ul></details>
        </section>
      </div>
      <details className="sheet"><summary>Change or delete this session</summary><div style={{ marginTop: "1rem" }}><SessionForm programs={programs.map((p) => ({ value: p.id, label: p.name }))} session={s} /><p style={{ marginTop: "1rem" }}><Do path={`/api/sessions/${s.id}`} method="DELETE" confirm="Delete this session, its sheets and its visits?" then="/app/sessions">Delete session</Do></p></div></details>
    </>
  );
}
