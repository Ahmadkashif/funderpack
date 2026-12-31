"use client";
import { useState } from "react";

export type Copy = { tab: string; funder: string; period: string; rows: [string, string, string[]][] };
/** One set of records, torn off as three different reports. Press a number to see who it counts. */
export function Pad({ copies }: { copies: Copy[] }) {
  const [at, setAt] = useState(0), [open, setOpen] = useState<number | null>(null), c = copies[at];
  return (
    <div className="pad" data-at={at}>
      <div className="pad-tabs" role="group" aria-label="Choose a funder">{copies.map((x, i) => <button type="button" key={x.tab} aria-pressed={i === at} onClick={() => { setAt(i); setOpen(null); }}>{x.tab}</button>)}</div>
      <div className="pad-sheet" aria-live="polite">
        <h2>{c.funder}</h2><p>{c.period}</p>
        <ul className="list">{c.rows.map(([label, n, who], i) => <li key={label}><span className="row apart" style={{ flexWrap: "nowrap" }}><span>{label}</span><button type="button" className="figure" aria-expanded={open === i} aria-label={`${label}: ${n}. Show who is counted`} onClick={() => setOpen(open === i ? null : i)}>{n}</button></span>{open === i && <small className="pad-who num">{who.length ? who.map((w, k) => <span key={w}>{k > 0 && ", "}<span style={{ whiteSpace: "nowrap" }}>{w}</span></span>) : "Nobody"}</small>}</li>)}</ul>
        <p style={{ margin: 0 }}><small>Sample records. The people are made up.</small></p>
      </div>
    </div>
  );
}
