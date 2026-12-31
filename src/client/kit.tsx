"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useRef } from "react";

export function Tabs({ items }: { items: [string, string][] }) {
  const at = usePathname();
  return <nav aria-label="Main">{items.map(([href, name]) => <Link key={href} href={href} aria-current={(href === "/app" ? at === href : at.startsWith(href)) ? "page" : undefined}>{name}</Link>)}</nav>;
}

export type Behind = { people: { id: string; code: string; name: string }[]; sessions: { id: string; date: string; title: string }[]; visits: number };
/** A number. Pressing it opens the records it was counted from. */
export function Figure({ shown, label, behind }: { shown: string; label: string; behind: Behind }) {
  const box = useRef<HTMLDialogElement>(null), [names, setNames] = useState(false);
  return (
    <>
      <button type="button" className="figure" aria-label={`${label}: ${shown}. Open the records`} onClick={() => box.current?.showModal()}>{shown}</button>
      <dialog ref={box} aria-label={`Records behind ${label}`}>
        <div className="row apart"><h2>{label}: {shown}</h2><button type="button" className="quiet" onClick={() => box.current?.close()}>Close</button></div>
        {behind.people.length > 0 && <>
          <p>{behind.people.length} {behind.people.length === 1 ? "person" : "people"}{behind.visits > 0 && `, ${behind.visits} ${behind.visits === 1 ? "visit" : "visits"}`}. Names show only here, never in the report.</p>
          <p><button type="button" className="quiet" aria-pressed={names} onClick={() => setNames(!names)}>{names ? "Hide names" : "Show names"}</button></p>
          <ul className="list">{behind.people.map((p) => <li key={p.id}><Link href={`/app/people/${p.id}`}>{p.code}{names && `, ${p.name}`}</Link></li>)}</ul>
        </>}
        {behind.sessions.length > 0 && <><h3>Sessions</h3><ul className="list">{behind.sessions.map((s) => <li key={s.id}><Link href={`/app/sessions/${s.id}`}>{s.date}{s.title && `, ${s.title}`}</Link></li>)}</ul></>}
        {behind.people.length + behind.sessions.length === 0 && <p>No records match, so this number is zero.</p>}
      </dialog>
    </>
  );
}
