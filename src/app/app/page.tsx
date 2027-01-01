import type { Metadata } from "next";
import Link from "next/link";
import { ProgramForm } from "@/client/forms";
import { type ProgramRow, type SessionRow, register } from "@/product/records";
import type { FunderRow, ReportRow } from "@/product/reports";
import type { SheetRow } from "@/product/sheets";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";
import { dayOf, today } from "@/server/zone";

export const metadata: Metadata = { title: "Today" };

export default async function Page() {
  const ws = await pageWorkspace();
  const programs = ws.data.list<ProgramRow>("program"), sessions = ws.data.list<SessionRow>("meeting", { limit: 100_000 }), funders = ws.data.list<FunderRow>("funder"), reports = ws.data.list<ReportRow>("report", { limit: 10_000 });
  const sheets = ws.data.list<SheetRow>("sheet", { limit: 100_000 }).filter((s) => s.state !== "done"), doubles = register(ws).doubles().length;
  const due = reports.filter((r) => r.state === "draft").sort((a, b) => (a.due ?? "9").localeCompare(b.due ?? "9")), when = new Map(sessions.map((s) => [s.id, s.date])), who = new Map(funders.map((f) => [f.id, f.name]));
  if (!programs.length) return (
    <><h1>Start with one program</h1><p>A program is something people come to, such as a lunch club or a homework group. Next you will add a session and photograph its sign-in sheet.</p><div className="sheet"><ProgramForm /></div></>
  );
  const steps = [[sessions.length > 0, "/app/sessions", "Add a session and photograph its sheet"], [funders.length > 0, "/app/funders", "Add a funder and what they ask for"], [reports.length > 0, "/app/reports", "Make the first report"]] as const;
  return (
    <>
      <h1>Today</h1>
      {steps.some(([done]) => !done) && <section className="sheet" aria-labelledby="next"><h2 id="next">Next steps</h2><ul className="list">{steps.map(([done, href, text]) => <li key={href}>{done ? <span className="soft">Done: {text}</span> : <Link href={href}>{text}</Link>}</li>)}</ul></section>}
      {sheets.length + doubles > 0 && <section aria-label="Needs a person">
        {sheets.map((s) => <div className="look" key={s.id}><p><Link href={`/app/sheets/${s.id}`}>Check the sheet from {nice(when.get(s.session_id) ?? dayOf(ws, s.created_at))}</Link>. {s.state === "failed" ? "The photo needs help." : "Some names need your eye."}</p></div>)}
        {doubles > 0 && <div className="look"><p><Link href="/app/people#same">{doubles === 1 ? "One pair of records" : `${doubles} pairs of records`} may be the same person</Link>. Until you answer, they count as two.</p></div>}
      </section>}
      <section className="sheet" aria-labelledby="due">
        <div className="row apart"><h2 id="due">Reports to send</h2><Link className="button quiet" href="/app/reports">All reports</Link></div>
        {due.length === 0 ? <p>No reports are waiting.</p> : <ul className="list">{due.map((r) => <li key={r.id} className="row apart"><span><Link href={`/app/reports/${r.id}`}>{who.get(r.funder_id)}: {r.title}</Link></span><span className="num">{r.due ? <>{r.due < today(ws) ? "Late, due " : "Due "}{nice(r.due)}</> : "No due date"}</span></li>)}</ul>}
      </section>
      <section className="sheet" aria-labelledby="pr"><h2 id="pr">Programs</h2>
        <ul className="list">{programs.map((p) => <li key={p.id}><details><summary>{p.name}</summary><div style={{ marginTop: "1rem" }}><ProgramForm program={{ id: p.id, name: p.name, year_start: p.year_start }} /></div></details></li>)}</ul>
        <details><summary>Add another program</summary><div style={{ marginTop: "1rem" }}><ProgramForm /></div></details>
      </section>
    </>
  );
}
