import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { FunderForm } from "@/client/forms";
import { CDBG_SOURCES } from "@/engine/report/cdbg";
import { LAYOUTS } from "@/engine/report/report";
import type { ProgramRow } from "@/product/records";
import { funderQuestion } from "@/product/finished";
import { ANSWERS, type FunderRow, questionsOf } from "@/product/reports";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Funders" };
export default async function Page() {
  const ws = await pageWorkspace(), programs = ws.data.list<ProgramRow>("program").map((p) => ({ value: p.id, label: p.name })), funders = ws.data.list<FunderRow>("funder");
  const layouts = LAYOUTS.map((l) => ({ value: l.id, label: l.name, about: l.about }));
  const answers = [...ANSWERS, ...ws.data.list<{ id: string; name: string }>("outcome").map((o) => ({ value: `outcome:${o.id}`, label: `People who reached: ${o.name}` }))];
  return (
    <>
      <h1>Funders</h1>
      {!programs.length ? <p>Add a program first, on <Link href="/app">Today</Link>.</p> : <>
        {funders.map((f) => <details className="sheet" key={f.id}><summary>{f.name} <small>{layouts.find((l) => l.value === f.layout)?.label}</small></summary><div style={{ marginTop: "1rem" }}><FunderForm programs={programs} layouts={layouts} answers={answers} funder={{ id: f.id, name: f.name, layout: f.layout, hide_under: f.hide_under, programs: JSON.parse(f.programs), questions: questionsOf(f) }} />{ws.role === "owner" && <p style={{ marginTop: "1rem" }}><Do path={`/api/funders/${f.id}`} method="DELETE" confirm={funderQuestion(ws, f)}>Delete funder</Do></p>}</div></details>)}
        <details className="sheet" open={!funders.length}><summary>Add a funder</summary><div style={{ marginTop: "1rem" }}><FunderForm programs={programs} layouts={layouts} answers={answers} /></div></details>
        <section aria-labelledby="l"><h2 id="l">The layouts</h2><ul>{layouts.map((l) => <li key={l.value}><strong>{l.label}.</strong> {l.about}</li>)}</ul>
          <p>The city layout follows two cities&apos; own documents: {CDBG_SOURCES.map((s, i) => <span key={s.url}>{i > 0 && " and "}<a href={s.url}>{s.title}</a></span>)}, read December 31, 2026. Your city may ask for more. Check its form before you send.</p></section>
      </>}
    </>
  );
}
