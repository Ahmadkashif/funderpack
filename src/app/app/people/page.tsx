import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { ImportForm, PersonForm, SamePerson } from "@/client/forms";
import { INCOMES, RACES } from "@/engine/report/cdbg";
import { pairChoices, people, register, wholePeople } from "@/product/records";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";

export const metadata: Metadata = { title: "People" };
const NEED = [["race", "race"], ["hispanic", "ethnicity"], ["income", "income"], ["female_head", "head of household"]] as const;
export default async function Page() {
  const ws = await pageWorkspace(), { list } = wholePeople(ws), by = new Map(list.map((p) => [p.id, p])), raw = new Map(people(ws).map((p) => [p.id, p]));
  const pairs = register(ws).doubles(), said = pairChoices(ws).filter((c) => raw.has(c.a) && raw.has(c.b));
  const facts = (id: string) => { const p = by.get(id)!; return [p.code, p.birth && `born ${p.birth}`, p.zip && `ZIP ${p.zip}`].filter(Boolean).join(", "); };
  return (
    <>
      <h1>People</h1>
      {pairs.length > 0 && <section id="same" aria-labelledby="same-h"><h2 id="same-h">Same person?</h2>
        {pairs.slice(0, 20).map((p) => <div className="look" key={p.a + p.b}><SamePerson a={p.a} b={p.b}><p><strong>{by.get(p.a)!.name}</strong> <small>{facts(p.a)}</small><br /><strong>{by.get(p.b)!.name}</strong> <small>{facts(p.b)}</small><br /><small>Why we ask: {p.why.join(", ")}.</small></p></SamePerson></div>)}
        {pairs.length > 20 && <p>{pairs.length - 20} more will show when these are answered.</p>}
      </section>}
      <details className="sheet" open={!list.length}><summary>Add a person</summary><div style={{ marginTop: "1rem" }}><PersonForm races={RACES} incomes={INCOMES} /></div></details>
      <details className="sheet"><summary>Add many people at once</summary><div style={{ marginTop: "1rem" }}><ImportForm /></div></details>
      {list.length > 0 ? <div className="sheet scroll" role="region" aria-label="Everyone on file" tabIndex={0}><p><a href="/api/people/list" download>Download this list</a></p><table><thead><tr><th scope="col">Code</th><th scope="col">Name</th><th scope="col">Still missing</th></tr></thead>
        <tbody>{list.map((p) => { const lack = NEED.filter(([k]) => !p.answers[k]).map(([, n]) => n); return <tr key={p.id}><td className="num">{p.code}</td><td><Link href={`/app/people/${p.id}`}>{p.name}</Link>{p.records.length > 1 && <><br /><small>{p.records.length} records joined</small></>}</td><td>{lack.join(", ") || <span className="soft">Nothing</span>}</td></tr>; })}</tbody></table></div> : <p>Nobody yet. People are also added when you check a sign-in sheet.</p>}
      {said.length > 0 && <details className="sheet"><summary>Answers so far ({said.length})</summary><ul className="list">{said.map((c) => <li className="row apart" key={c.id}><span>{raw.get(c.a)!.name} and {raw.get(c.b)!.name}: {c.same ? "same person" : "two people"} <small>{c.decided_by}, {dayOf(ws, c.created_at)}</small></span><Do path={`/api/pairs/${c.id}`} method="DELETE">Undo</Do></li>)}</ul></details>}
    </>
  );
}
