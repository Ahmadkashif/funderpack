"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useId, useState } from "react";
import { Field, Form } from "./form";
import { send } from "./send";

type Opt = { value: string; label: string };
export function Choose({ label, name, options, value = "", hint }: { label: string; name: string; options: readonly Opt[]; value?: string; hint?: string }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><select id={id} name={name} defaultValue={value} aria-describedby={hint ? `${id}-h` : undefined}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((label, i) => ({ value: `${String(i + 1).padStart(2, "0")}-01`, label }));

export function ProgramForm({ program }: { program?: { id: string; name: string; year_start: string } }) {
  const router = useRouter();
  return (
    <Form button={program ? "Save program" : "Add program"} action={async (v, f) => { await send(program ? `/api/programs/${program.id}` : "/api/programs", { name: v.name, year_start: v.year_start }, program ? "PATCH" : "POST"); if (!program) f.reset(); router.refresh(); return program ? "Saved." : "Added."; }}>
      <Field label="Program name" name="name" maxLength={120} defaultValue={program?.name} />
      <Choose label="Program year starts in" name="year_start" options={months} value={program?.year_start ?? "07-01"} hint="People count as new once in each program year." />
    </Form>
  );
}

export function SessionForm({ programs, session }: { programs: Opt[]; session?: { id: string; program_id: string; date: string; title: string; hours: number | null; headcount: number | null } }) {
  const router = useRouter(), num = (x?: string) => (x ? Number(x) : null);
  return (
    <Form button={session ? "Save session" : "Add session"} action={async (v) => {
      const body = { program_id: v.program_id, date: v.date, title: v.title ?? "", hours: num(v.hours), headcount: num(v.headcount) };
      if (session) { await send(`/api/sessions/${session.id}`, body, "PATCH"); router.refresh(); return "Saved."; }
      router.push(`/app/sessions/${(await send<{ session: { id: string } }>("/api/sessions", body)).session.id}`);
    }}>
      <Choose label="Program" name="program_id" options={programs} value={session?.program_id ?? programs[0]?.value} />
      <Field label="Date" name="date" type="date" defaultValue={session?.date} />
      <Field label="What was it?" name="title" required={false} maxLength={120} defaultValue={session?.title} hint="For example: Tuesday lunch" />
      <Field label="Length in hours" name="hours" type="number" step="0.25" min={0} max={24} required={false} defaultValue={session?.hours ?? ""} />
      <Field label="Head count, if nobody signed in" name="headcount" type="number" min={0} required={false} defaultValue={session?.headcount ?? ""} />
    </Form>
  );
}

export function PhotoForm({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  return (
    <Form button="Read this sheet" action={async (_, f) => { const d = new FormData(f); d.set("session_id", sessionId); router.push(`/app/sheets/${(await send<{ sheet: { id: string } }>("/api/sheets", d)).sheet.id}`); return "Opening the sheet."; }}>
      <Field label="Photo of the sign-in sheet" name="file" type="file" accept="image/jpeg,image/png,image/webp" hint="Hold the phone above the sheet with the whole table in view. JPEG or PNG, up to 20 MB. Reading takes a few seconds." />
    </Form>
  );
}

/** Reads our own made-up sheet the same way as a photo of yours. */
export function SampleSheet({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  return <><p>No sheet at hand? Use <a href="/sample-sheet.jpg" target="_blank">our made-up one</a>.</p><Form button="Read the made-up sheet" action={async () => {
    const d = new FormData(); d.set("session_id", sessionId); d.set("file", new File([await (await fetch("/sample-sheet.jpg")).blob()], "sample-sheet.jpg", { type: "image/jpeg" }));
    router.push(`/app/sheets/${(await send<{ sheet: { id: string } }>("/api/sheets", d)).sheet.id}`); return "Opening the sheet.";
  }} /></>;
}

const yn = [{ value: "", label: "Not recorded" }, { value: "yes", label: "Yes" }, { value: "no", label: "No" }];
export type PersonFacts = { id: string; name: string; birth?: string | null; phone?: string | null; zip?: string | null; answers: Record<string, string> };
export function PersonForm({ person, races, incomes }: { person?: PersonFacts; races: readonly Opt[]; incomes: readonly Opt[] }) {
  const router = useRouter(), a = person?.answers ?? {}, none = { value: "", label: "Not recorded" };
  return (
    <Form button={person ? "Save person" : "Add person"} action={async (v, f) => {
      const body = { name: v.name, birth: v.birth, phone: v.phone, zip: v.zip, answers: Object.fromEntries(["race", "hispanic", "income", "female_head", "disability", "veteran"].map((k) => [k, v[k]])) };
      if (person) { await send(`/api/people/${person.id}`, body, "PATCH"); router.refresh(); return "Saved."; }
      const { like } = await send<{ like: unknown[] }>("/api/people", body);
      f.reset(); router.refresh();
      return like.length ? "Added. This may be somebody already on file: see the questions on this page." : "Added.";
    }}>
      <div className="two">
        <div>
          <Field label="Name" name="name" maxLength={120} defaultValue={person?.name} autoComplete="off" />
          <Field label="Birth date or year" name="birth" required={false} defaultValue={person?.birth ?? ""} pattern="\d{4}(-\d{2}-\d{2})?" placeholder="1950-02-28 or 1950" autoComplete="off" hint="The best way to tell two people with one name apart." />
          <Field label="Phone" name="phone" type="tel" required={false} defaultValue={person?.phone ?? ""} autoComplete="off" />
          <Field label="ZIP code" name="zip" required={false} defaultValue={person?.zip ?? ""} inputMode="numeric" autoComplete="off" />
        </div>
        <div>
          <Choose label="Race" name="race" options={[none, ...races]} value={a.race} />
          <Choose label="Hispanic or Latino" name="hispanic" options={yn} value={a.hispanic} />
          <Choose label="Household income level" name="income" options={[none, ...incomes]} value={a.income} hint="Compared with your area's median income. Your city's form lists the amounts." />
          <Choose label="Household headed by a woman" name="female_head" options={yn} value={a.female_head} />
          <Choose label="Disability" name="disability" options={yn} value={a.disability} hint="Never ask what kind." />
          <Choose label="Veteran" name="veteran" options={yn} value={a.veteran} />
        </div>
      </div>
    </Form>
  );
}

type Q = { label: string; answer: string };
export function FunderForm({ programs, layouts, answers, funder }: { programs: Opt[]; layouts: (Opt & { about: string })[]; answers: Opt[]; funder?: { id: string; name: string; layout: string; programs: string[]; hide_under: number; questions: Q[] } }) {
  const router = useRouter(), id = useId(), [layout, setLayout] = useState(funder?.layout ?? "city"), [qs, setQs] = useState<Q[]>(funder?.questions.length ? funder.questions : [{ label: "", answer: "people" }]);
  const put = (i: number, q: Partial<Q>) => setQs(qs.map((x, k) => (k === i ? { ...x, ...q } : x)));
  return (
    <Form button={funder ? "Save funder" : "Add funder"} action={async (v, f) => {
      const body = { name: v.name, layout, programs: new FormData(f).getAll("programs"), hide_under: v.hide ? 5 : 0, ...(layout === "blank" ? { questions: qs.filter((q) => q.label.trim()) } : {}) };
      await send(funder ? `/api/funders/${funder.id}` : "/api/funders", body, funder ? "PATCH" : "POST");
      if (!funder) { f.reset(); setQs([{ label: "", answer: "people" }]); } router.refresh(); return funder ? "Saved." : "Added. Now make a report for them.";
    }}>
      <Field label="Funder's name" name="name" maxLength={120} defaultValue={funder?.name} />
      <p data-part="field"><label htmlFor={`${id}-l`}>What they ask for</label><select id={`${id}-l`} value={layout} onChange={(e) => setLayout(e.target.value)} aria-describedby={`${id}-a`}>{layouts.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</select><small id={`${id}-a`}>{layouts.find((l) => l.value === layout)?.about}</small></p>
      {layout === "blank" && <fieldset><legend>Questions on their form</legend>
        {qs.map((q, i) => <div className="two" key={i} style={{ gap: ".5rem 1rem", marginBottom: "1rem" }}><p style={{ margin: 0 }}><label htmlFor={`${id}-q${i}`}>Question {i + 1}</label><input id={`${id}-q${i}`} value={q.label} maxLength={200} onChange={(e) => put(i, { label: e.target.value })} /></p><p style={{ margin: 0 }}><label htmlFor={`${id}-w${i}`}>Answer {i + 1} comes from</label><select id={`${id}-w${i}`} value={q.answer} onChange={(e) => put(i, { answer: e.target.value })}>{answers.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}</select></p></div>)}
        <div className="row"><button type="button" className="quiet" onClick={() => setQs([...qs, { label: "", answer: "people" }])}>Add a question</button>{qs.length > 1 && <button type="button" className="quiet" onClick={() => setQs(qs.slice(0, -1))}>Remove the last one</button>}</div>
      </fieldset>}
      <fieldset><legend>Programs they pay for</legend>{programs.map((p) => <label className="check" key={p.value}><input type="checkbox" name="programs" value={p.value} defaultChecked={funder ? funder.programs.includes(p.value) : programs.length === 1} />{p.label}</label>)}</fieldset>
      <label className="check"><input type="checkbox" name="hide" defaultChecked={!!funder?.hide_under} />Hide groups smaller than 5, so nobody can be picked out</label>
    </Form>
  );
}

export function ImportForm() {
  const router = useRouter();
  return (
    <Form button="Add these people" action={async (v, f) => { const n = await send<{ added: number; skipped: number }>("/api/people/import", { text: v.text }); f.reset(); router.refresh(); return `Added ${n.added}.${n.skipped ? ` ${n.skipped} were already on file with the same name and birth date.` : ""}`; }}>
      <p><label htmlFor="paste">Paste rows from your spreadsheet</label><textarea id="paste" name="text" required aria-describedby="paste-h" maxLength={1_000_000} /><small id="paste-h">Start with a heading row. We use Name (or First name and Last name), Birth date, Phone and ZIP. A plain list of names works too.</small></p>
    </Form>
  );
}

export function OutcomeForm({ programs }: { programs: Opt[] }) {
  const router = useRouter();
  return <Form button="Add outcome" action={async (v, f) => { await send("/api/outcomes", { program_id: v.program_id, name: v.name }); f.reset(); router.refresh(); return "Added."; }}><Choose label="Program" name="program_id" options={programs} value={programs[0]?.value} /><Field label="What should change for a person?" name="name" maxLength={160} hint="For example: Reads at grade level" /></Form>;
}
export function ResultForm({ outcome, people }: { outcome: string; people: Opt[] }) {
  const router = useRouter();
  return <Form button="Save result" action={async (v) => { await send(`/api/outcomes/${outcome}`, { person_id: v.person_id, date: v.date, reached: v.reached === "yes" }); router.refresh(); return "Saved."; }}><Choose label="Person" name="person_id" options={people} value={people[0]?.value} /><Field label="Date checked" name="date" type="date" /><Choose label="Reached?" name="reached" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "Not yet" }]} value="yes" /></Form>;
}

export function ReportForm({ funders }: { funders: Opt[] }) {
  const router = useRouter();
  return (
    <Form button="Make report" action={async (v) => { router.push(`/app/reports/${(await send<{ report: { id: string } }>("/api/reports", { funder_id: v.funder_id, title: v.title, from_date: v.from_date, to_date: v.to_date, due: v.due || null })).report.id}`); }}>
      <Choose label="Funder" name="funder_id" options={funders} value={funders[0]?.value} />
      <Field label="Report title" name="title" maxLength={160} hint="For example: October to December 2026" />
      <div className="two"><Field label="First day" name="from_date" type="date" /><Field label="Last day" name="to_date" type="date" /></div>
      <Field label="Due" name="due" type="date" required={false} />
    </Form>
  );
}

export function WordsForm({ id, blocks, words }: { id: string; blocks: { id: string; label: string; hint?: string }[]; words: Record<string, string> }) {
  const router = useRouter();
  return (
    <Form button="Save words" action={async (v) => { await send(`/api/reports/${id}`, { words: v }, "PATCH"); router.refresh(); return "Saved."; }}>
      {blocks.map((b) => <p key={b.id}><label htmlFor={`w-${b.id}`}>{b.label}</label><textarea id={`w-${b.id}`} name={b.id} defaultValue={words[b.id]} maxLength={8000} aria-describedby={`h-${b.id}`} /><small id={`h-${b.id}`}>{b.hint ?? "Leave names out. We check before you send."}</small></p>)}
    </Form>
  );
}

/** Buttons that answer "same person?". */
export function SamePerson({ a, b, children, done }: { a: string; b: string; children?: ReactNode; done?: () => void }) {
  const router = useRouter(), [say, setSay] = useState(""), [busy, setBusy] = useState(false);
  const pick = async (same: boolean) => { setBusy(true); try { await send("/api/pairs", { a, b, same }); done?.(); router.refresh(); } catch (e) { setSay((e as Error).message); } setBusy(false); };
  return <div>{children}<div className="picks"><button type="button" disabled={busy} onClick={() => pick(true)}>Same person</button><button type="button" disabled={busy} onClick={() => pick(false)}>Two people</button></div><p role="alert">{say}</p></div>;
}
