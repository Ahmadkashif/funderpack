import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { FixSheet, SheetCheck } from "@/client/sheet-check";
import { type SessionRow, wholePeople } from "@/product/records";
import { type SheetRow, asked, lines } from "@/product/sheets";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Check the sheet" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const ws = await pageWorkspace(), s = ws.data.find<SheetRow>("sheet", (await params).id);
  if (!s) notFound();
  const session = ws.data.get<SessionRow>("meeting", s.session_id), rows = lines(ws, s.id), ask = asked(ws, rows), { list, of } = wholePeople(ws), name = new Map(list.map((p) => [p.id, p.name]));
  const by = Object.fromEntries([...of].map(([id, top]) => [id, name.get(top) ?? ""])), left = rows.filter((r) => r.state === "open").length, matched = rows.filter((r) => r.state === "sure").length;
  const fix = s.file_id && <FixSheet id={s.id} file={`/api/files/${s.file_id}`} corners={s.corners ? JSON.parse(s.corners) : null} roles={s.roles ? JSON.parse(s.roles) : null} />;
  return (
    <>
      <p><Link href={`/app/sessions/${session.id}`}>{session.title || "Session"}, {nice(session.date)}</Link></p>
      <h1>{s.state === "failed" ? "This photo needs help" : left ? `${left} ${left === 1 ? "row needs" : "rows need"} your eye` : "This sheet is checked"}</h1>
      {s.problem && <div className="look" role="status"><p>{s.problem}</p></div>}
      {s.state === "failed" ? <div className="sheet">{fix}</div> : <>
        <p>{matched > 0 && <>The app matched {matched} {matched === 1 ? "row" : "rows"} by itself. Look them over too, because it is sometimes wrong. </>}Everybody listed here is counted for this session.</p>
        <div className="sheet"><SheetCheck people={list.map(({ id, code, name }) => ({ id, code, name }))} by={by} rows={rows.map((r) => ({ id: r.id, row_number: r.row_number, text: r.text, state: r.state, person_id: r.person_id, hasPicture: !!s.file_id, ask: ask.get(r.id) ?? null, guesses: r.guesses.filter((g) => g.score > -3).map((g) => ({ id: g.id, name: g.name })) }))} /></div>
        {fix && !rows.some((r) => r.state === "done") && <details className="sheet"><summary>Rows missing or cut wrong? Mark the table yourself</summary><div style={{ marginTop: "1rem" }}>{fix}</div></details>}
      </>}
      <div className="row">
        {s.state === "done" && s.file_id && <Do path={`/api/sheets/${s.id}`} method="PATCH" confirm="Delete the photo and the handwriting pictures? The visits stay.">Delete photo</Do>}
        <Do path={`/api/sheets/${s.id}`} method="DELETE" confirm="Delete this sheet and the visits that came from it?" then={`/app/sessions/${session.id}`}>Delete sheet</Do>
      </div>
    </>
  );
}
