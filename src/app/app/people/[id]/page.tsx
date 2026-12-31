import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { PersonForm } from "@/client/forms";
import { INCOMES, RACES } from "@/engine/report/cdbg";
import { type SessionRow, type VisitRow, wholePeople } from "@/product/records";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Person" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const ws = await pageWorkspace(), { id } = await params, { list, of } = wholePeople(ws), me = list.find((x) => x.id === of.get(id));
  if (!me) notFound();
  const came = new Set(ws.data.list<VisitRow>("visit", { limit: 1_000_000 }).filter((v) => me.records.includes(v.person_id)).map((v) => v.session_id)), sessions = ws.data.list<SessionRow>("meeting", { order: "date", desc: true, limit: 100_000 }).filter((s) => came.has(s.id));
  return (
    <>
      <p><Link href="/app/people">Everyone</Link></p>
      <h1>{me.name} <small className="num">{me.code}</small></h1>
      {me.aliases.length > 0 && <p>Also written as {me.aliases.join(", ")}.</p>}
      {me.clashes.length > 0 && <div className="look"><p>The joined records disagree about: {[...new Set(me.clashes)].join(", ").replaceAll("_", " ")}. The first record is used.</p></div>}
      <div className="sheet"><PersonForm person={me} races={RACES} incomes={INCOMES} /></div>
      <section className="sheet" aria-labelledby="v"><h2 id="v">{sessions.length} {sessions.length === 1 ? "session" : "sessions"}</h2><ul className="list">{sessions.map((s) => <li key={s.id}><Link href={`/app/sessions/${s.id}`}>{nice(s.date)}{s.title && `, ${s.title}`}</Link></li>)}</ul></section>
      <Do path={`/api/people/${me.id}`} method="DELETE" confirm={`Delete ${me.code} and their visits? Numbers in drafts will change.`} then="/app/people">Delete person</Do>
    </>
  );
}
