"use client";
import { useRouter } from "next/navigation";
import { type PointerEvent, useRef, useState } from "react";
import { Form } from "./form";
import { send } from "./send";
import { SamePerson } from "./forms";

type Row = { id: string; row_number: number; text: string; state: "open" | "sure" | "done" | "skipped"; person_id: string | null; hasPicture: boolean; guesses: { id: string; name: string }[]; /** A question that is still open from an earlier visit to this page. */ ask: { me: string; of: Ask[] } | null };
type Person = { id: string; code: string; name: string };
type Ask = { id: string; why: string[] };

/** The correction screen: handwriting on the left, the choice on the right. Doubtful rows are yellow and come with likely people. */
export function SheetCheck({ rows, people, by }: { rows: Row[]; people: Person[]; by: Record<string, string> }) {
  return (
    <>
      <datalist id="on-file">{people.map((p) => <option key={p.id} value={p.name}>{p.code}</option>)}</datalist>
      {rows.map((r) => <Line key={r.id} row={r} people={people} known={r.person_id ? by[r.person_id] : undefined} />)}
    </>
  );
}

function Line({ row, people, known }: { row: Row; people: Person[]; known?: string }) {
  const router = useRouter(), [change, setChange] = useState(false), [name, setName] = useState(row.guesses.length ? "" : row.text), [say, setSay] = useState(""), [busy, setBusy] = useState(false), [ask, setAsk] = useState(row.ask);
  const choose = async (body: unknown) => {
    setBusy(true); setSay("");
    try {
      const got = await send<{ person_id: string | null; ask: Ask[] }>(`/api/rows/${row.id}`, body);
      setAsk(got.ask.length && got.person_id ? { me: got.person_id, of: got.ask } : null); setChange(false);
      router.refresh();
    } catch (e) { setSay((e as Error).message); }
    setBusy(false);
  };
  const typed = () => {
    const same = people.filter((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    return choose(same.length === 1 ? { person_id: same[0].id } : { name });
  };
  const open = row.state === "open" || change, id = `n-${row.id}`;
  return (
    <section className={`line ${open ? "open" : ""}`} aria-label={`Row ${row.row_number}`}>
      <div>
        {row.hasPicture ? <img src={`/api/rows/${row.id}`} alt={`Handwriting on row ${row.row_number}. We read it as "${row.text || "nothing"}"`} /> : <p className="soft">Picture deleted</p>}
      </div>
      <div>
        {!open && <div className="row apart">
          <p style={{ margin: 0 }}>{row.state === "skipped" ? "Skipped" : <strong>{known ?? "Person deleted"}</strong>}{row.state === "sure" && <small> matched by the app</small>}</p>
          <button type="button" className="quiet" onClick={() => setChange(true)}>Change</button>
        </div>}
        {open && <>
          <p style={{ marginBottom: ".5rem" }}>Row {row.row_number}. Who is this? <small>We read “{row.text || "nothing"}”.</small></p>
          {row.guesses.length > 0 && <div className="picks">{row.guesses.slice(0, 3).map((g) => <button type="button" key={g.id} disabled={busy} onClick={() => choose({ person_id: g.id })}>{g.name}</button>)}</div>}
          <form className="row" style={{ marginTop: ".75rem", flexWrap: "nowrap" }} onSubmit={(e) => { e.preventDefault(); if (name.trim()) void typed(); }}>
            <label htmlFor={id} className="soft">Or type</label><input id={id} list="on-file" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={120} /><button type="submit" disabled={busy || !name.trim()}>Save</button>
          </form>
          <div className="picks" style={{ marginTop: ".6rem" }}><button type="button" disabled={busy} onClick={() => choose({ skip: true })}>Not a person</button>{change && <button type="button" onClick={() => setChange(false)}>Keep as it was</button>}</div>
        </>}
        {ask && ask.of.slice(0, 1).map((q) => { const other = people.find((p) => p.id === q.id); return other && <div className="look" key={q.id} style={{ marginTop: ".75rem" }}><SamePerson a={ask.me} b={q.id} done={() => setAsk(null)}><p>Is this the same person as <strong>{other.name}</strong> ({other.code})? <small>{q.why.join(", ")}.</small></p></SamePerson></div>; })}
        <p role="alert">{say}</p>
      </div>
    </section>
  );
}

type P = { x: number; y: number };
const names = ["Top left", "Top right", "Bottom right", "Bottom left"];
/** When the table was not found: drag the four corners, or move them with the arrow keys. Then name the columns. */
export function FixSheet({ id, file, corners, roles }: { id: string; file: string; corners: P[] | null; roles: string[] | null }) {
  const router = useRouter(), img = useRef<HTMLImageElement>(null), [size, setSize] = useState<P | null>(null);
  const [at, setAt] = useState<P[] | null>(corners), [cols, setCols] = useState(roles);
  const start = (e: HTMLImageElement) => {
    // The server works on a copy whose long side is at most 2400.
    const k = Math.min(1, 2400 / Math.max(e.naturalWidth, e.naturalHeight)), s = { x: Math.round(e.naturalWidth * k), y: Math.round(e.naturalHeight * k) };
    setSize(s);
    setAt((a) => a ?? [{ x: s.x * 0.08, y: s.y * 0.15 }, { x: s.x * 0.92, y: s.y * 0.15 }, { x: s.x * 0.92, y: s.y * 0.92 }, { x: s.x * 0.08, y: s.y * 0.92 }]);
  };
  const move = (i: number, p: P) => setAt((a) => a!.map((q, k) => (k === i && size ? { x: Math.min(size.x, Math.max(0, p.x)), y: Math.min(size.y, Math.max(0, p.y)) } : q)));
  const drag = (i: number) => (e: PointerEvent) => { if (!e.buttons || !size) return; const b = img.current!.getBoundingClientRect(); move(i, { x: ((e.clientX - b.left) / b.width) * size.x, y: ((e.clientY - b.top) / b.height) * size.y }); };
  return (
    <Form button="Read again" action={async () => { await send(`/api/sheets/${id}/read`, { corners: at?.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })), ...(cols?.some((c) => c !== "other") ? { roles: cols, header: 0 } : {}) }); router.refresh(); }}>
      {cols && <fieldset><legend>What is in each column, from left to right?</legend><div className="two">{cols.map((c, i) => <p key={i}><label htmlFor={`c${i}`}>Column {i + 1}</label><select id={`c${i}`} value={c} onChange={(e) => setCols(cols.map((x, k) => (k === i ? e.target.value : x)))}>{[["other", "Something else"], ["name", "Name"], ["first", "First name"], ["last", "Last name"], ["signature", "Signature"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></p>)}</div></fieldset>}
      <p>Put the four marks on the corners of the table. Drag them, or press Tab and use the arrow keys.</p>
      <div style={{ position: "relative", maxWidth: "44rem", marginBottom: "1rem" }}>
        <img ref={(e) => { img.current = e; if (e?.complete && e.naturalWidth && !size) start(e); }} src={file} alt="Your photo of the sheet" onLoad={(e) => start(e.currentTarget)} style={{ display: "block", width: "100%" }} />
        {size && at && <>
          <svg viewBox={`0 0 ${size.x} ${size.y}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} aria-hidden="true"><polygon points={at.map((p) => `${p.x},${p.y}`).join(" ")} fill="rgb(255 216 74 / .18)" stroke="#1f2f7a" strokeWidth={size.x / 200} /></svg>
          {at.map((p, i) => <button key={names[i]} type="button" aria-label={`${names[i]} corner`} onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag(i)}
            onKeyDown={(e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const s = e.shiftKey ? 40 : 8; move(i, { x: p.x + d[0] * s, y: p.y + d[1] * s }); } }}
            style={{ position: "absolute", left: `${(100 * p.x) / size.x}%`, top: `${(100 * p.y) / size.y}%`, transform: "translate(-50%,-50%)", width: 44, height: 44, minHeight: 0, padding: 0, borderRadius: "50%", background: "rgb(255 216 74 / .8)", touchAction: "none" }} />)}
        </>}
      </div>
    </Form>
  );
}
