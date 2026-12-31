import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { OutcomeForm, ResultForm } from "@/client/forms";
import { type ProgramRow, wholePeople } from "@/product/records";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Outcomes" };
export default async function Page() {
  const ws = await pageWorkspace(), programs = ws.data.list<ProgramRow>("program").map((p) => ({ value: p.id, label: p.name })), { list, of } = wholePeople(ws), who = new Map(list.map((p) => [p.id, p])), options = list.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` }));
  const outcomes = ws.data.list<{ id: string; name: string; program_id: string }>("outcome"), results = ws.data.list<{ id: string; outcome_id: string; person_id: string; date: string; reached: number }>("outcome_result", { order: "date", desc: true, limit: 100_000 });
  return (
    <><h1>Outcomes</h1><p>An outcome is a change for a person, such as passing a class. Add one here, then use it as the answer to a question on a funder&apos;s own form.</p>
      {!programs.length ? <p>Add a program first, on <Link href="/app">Today</Link>.</p> : <>
        {outcomes.map((o) => { const mine = results.filter((r) => r.outcome_id === o.id); return <section className="sheet" key={o.id} aria-labelledby={o.id}><h2 id={o.id}>{o.name}</h2><p>{programs.find((p) => p.value === o.program_id)?.label}. Reached by {new Set(mine.filter((r) => r.reached).map((r) => of.get(r.person_id))).size} of {new Set(mine.map((r) => of.get(r.person_id))).size} people checked.</p>
          {mine.length > 0 && <details><summary>Results</summary><ul className="list">{mine.map((r) => <li key={r.id}>{nice(r.date)}, {who.get(of.get(r.person_id)!)?.name}: {r.reached ? "reached" : "not yet"}</li>)}</ul></details>}
          <details><summary>Add a result</summary><div style={{ marginTop: "1rem" }}>{options.length ? <ResultForm outcome={o.id} people={options} /> : <p>Add people first.</p>}</div></details>
          <p style={{ marginTop: "1rem" }}><Do path={`/api/outcomes/${o.id}`} method="DELETE" confirm="Delete this outcome and its results?">Delete outcome</Do></p></section>; })}
        <details className="sheet" open={!outcomes.length}><summary>Add an outcome</summary><div style={{ marginTop: "1rem" }}><OutcomeForm programs={programs} /></div></details></>}
    </>
  );
}
