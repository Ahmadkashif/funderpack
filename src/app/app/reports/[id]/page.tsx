import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { WordsForm } from "@/client/forms";
import { Figure } from "@/client/kit";
import { RACES } from "@/engine/report/cdbg";
import { type Cell, HIDDEN, type Made, hides, notHispanic } from "@/engine/report/report";
import { madeOf, reportRemoval, versionOf, versionsOf } from "@/product/finished";
import { people, recordsOf } from "@/product/records";
import { type ReportRow, blocksOf, build } from "@/product/reports";
import { behind, nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Report" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ version?: string | string[] }> }) {
  const ws = await pageWorkspace(), row = ws.data.find<ReportRow>("report", (await params).id);
  if (!row) notFound();
  const { version } = await searchParams, old = version === undefined ? undefined : versionOf(ws.data, row.id, String(version)), all = versionsOf(ws.data, row.id);
  if (version !== undefined && !old) notFound();
  const { funder, now, changes, ...b } = build(ws, row), shown = old ? madeOf(old) : b.shown, r = recordsOf(ws), names = new Map(people(ws).map((p) => [p.id, p.name])), code = new Map(r.people.map((p) => [p.id, p.code])), sent = row.state === "sent", removal = reportRemoval(ws, row);
  // While the report is sent, the newest copy is the report itself.
  const before = sent ? all.slice(1) : all, kept = old ?? (sent ? all[0] : undefined);
  const Fig = ({ c, label }: { c: Cell; label?: string }) => <Figure shown={c.shown} label={label ?? c.label} behind={behind(c.counted, r, names)} />;
  const block = (b: Made) => {
    if (b.type === "words") return <section key={b.id}><h2>{b.label}</h2><p style={{ whiteSpace: "pre-wrap" }}>{b.text || <span className="soft">Nothing written yet.</span>}</p></section>;
    if (b.type === "number") return <section key={b.id} className="row apart" style={{ flexWrap: "nowrap", borderBottom: "1.5px solid var(--rule)", marginBottom: "1rem" }}><h2 style={{ margin: 0 }}>{b.label}</h2><span className="big"><Fig c={b.cells[0]} /></span></section>;
    const at = (k: string) => b.cells.find((c) => c.key === k), total = at("total")!;
    if (b.type === "split") return <section key={b.id} className="scroll" role="region" aria-label={b.label} tabIndex={0}><table><caption><h2>{b.label}</h2></caption><tbody>{b.cells.map((c) => <tr key={c.key}><th scope="row">{c.label}</th><td className="n"><Fig c={c} label={`${b.label}, ${c.label}`} /></td></tr>)}</tbody></table>{hides(b) && <p><small>{HIDDEN}</small></p>}</section>;
    const rows = [...RACES.map((x) => ({ value: x.value as string, label: x.label as string })), { value: "other", label: "Other" }, { value: "missing", label: "Not recorded" }].filter((x) => at(`${x.value}:not`));
    return <section key={b.id} className="scroll" role="region" aria-label={b.label} tabIndex={0}><table><caption><h2>{b.label}</h2></caption><thead><tr><th scope="col">Race</th><th scope="col" className="n">Hispanic or Latino</th><th scope="col" className="n">{notHispanic(shown)}</th></tr></thead>
      <tbody>{rows.map((x) => <tr key={x.value}><th scope="row">{x.label}</th>{["hispanic", "not"].map((h) => <td className="n" key={h}><Fig c={at(`${x.value}:${h}`)!} /></td>)}</tr>)}<tr><th scope="row">Total</th><td className="n" colSpan={2}><Fig c={total} label={`${b.label}, total`} /></td></tr></tbody></table>{hides(b) && <p><small>{HIDDEN}</small></p>}</section>;
  };
  const downloads = <section className="sheet noprint" aria-labelledby="dl"><h2 id="dl">{old ? "Download this copy" : "Download"}</h2><div className="row">{[["docx", "Word"], ["pdf", "PDF"], ["csv", "Spreadsheet (CSV)"]].map(([f, l]) => <a className="button quiet" key={f} href={`/api/reports/${row.id}/file?as=${f}${old ? `&version=${old.id}` : ""}`} download>{l}</a>)}</div></section>;
  const paper = <article className={`sheet ${kept ? "copy" : ""}`}><p className="soft noprint">Press any number to see the records behind it.</p>{shown.blocks.map(block)}</article>;
  if (old) return (
    <>
      <p className="noprint"><Link href={`/app/reports/${row.id}`}>{sent ? "The report as last sent" : "The report as it is now"}</Link></p>
      <h1>{old.funder}</h1>
      <p>{old.title}. {nice(old.from_date)} to {nice(old.to_date)}. This is the copy marked as sent on {nice(old.sent_on)} by {old.sent_by}. It can&apos;t be changed.</p>
      {paper}
      {downloads}
    </>
  );
  return (
    <>
      <p className="noprint"><Link href="/app/reports">All reports</Link></p>
      <h1>{kept?.funder ?? funder.name}</h1>
      <p>{row.title}. {nice(row.from_date)} to {nice(row.to_date)}.{row.due && ` Due ${nice(row.due)}.`}{sent && ` Marked as sent on ${nice(row.sent_on!)} by ${row.sent_by}.`}</p>
      {changes.length > 0 && <div className="look"><h2>Numbers moved since you sent this</h2><ul>{changes.map((c) => <li key={c.block + c.label}>{c.block === c.label ? c.label : `${c.block}, ${c.label}`}: sent {c.was}, now {c.is}{c.gone.length + c.added.length > 0 && <small> ({[...c.added.map((p) => `added ${code.get(p) ?? "a person"}`), ...c.gone.map((p) => `no longer counted ${code.get(p) ?? "a deleted or joined record"}`)].join(", ")})</small>}</li>)}</ul></div>}
      {!sent && now.checks.length > 0 && <section aria-labelledby="ch"><h2 id="ch">Before you send</h2>{now.checks.map((c) => <div className="look" key={c.text}><p>{c.text}{c.people && <> <small>{c.people.slice(0, 8).map((p, i) => <span key={p}>{i > 0 && ", "}<Link href={`/app/people/${p}`}>{code.get(p)}</Link></span>)}{c.people.length > 8 && ` and ${c.people.length - 8} more`}</small></>}</p></div>)}</section>}
      {paper}
      {!sent && blocksOf(funder).some((b) => b.type === "words") && <details className="sheet"><summary>Write or change the words</summary><div style={{ marginTop: "1rem" }}><WordsForm id={row.id} words={JSON.parse(row.words)} blocks={blocksOf(funder).flatMap((b) => (b.type === "words" ? [{ id: b.id, label: b.label, hint: b.hint }] : []))} /></div></details>}
      {downloads}
      {before.length > 0 && <section className="sheet noprint" aria-labelledby="sb"><h2 id="sb">Sent before</h2><p>{before.length === 1 ? "A copy of what you sent is kept." : "A copy is kept of each time you sent it."}</p><ul className="list">{before.map((v) => <li key={v.id}><Link href={`/app/reports/${row.id}?version=${v.id}`}>Sent {nice(v.sent_on)} by {v.sent_by}</Link></li>)}</ul></section>}
      {!sent && row.finished_at && !before.length && <p className="noprint">This report was sent before, but its copy was not kept. An older version of FunderPack erased it when the report was opened again.</p>}
      <div className="row noprint">{sent ? <Do path={`/api/reports/${row.id}`} method="PATCH" body={{ do: "reopen" }} confirm="Open again? The report will show today's numbers. The copy of what you sent is kept.">Open again</Do> : <span className="lead"><Do path={`/api/reports/${row.id}`} method="PATCH" body={{ do: "sent" }}>Mark as sent</Do></span>}{!removal.blocked && <Do path={`/api/reports/${row.id}`} method="DELETE" confirm={removal.ask} then="/app/reports">Delete report</Do>}</div>
      {removal.blocked && <p className="noprint">{removal.blocked}</p>}
    </>
  );
}
