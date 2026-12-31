// Reads a pasted spreadsheet or list of people.
import type { Role } from "../sheet/read.ts";
import { roleOf } from "../sheet/read.ts";

export function rowsOf(text: string): string[][] {
  const tab = text.includes("\t"), sep = tab ? "\t" : ",", out: string[][] = []; let row: string[] = [], cell = "", q = false;
  const s = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (q) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === sep) { row.push(cell.trim()); cell = ""; }
    else if (c === "\n") { row.push(cell.trim()); out.push(row); row = []; cell = ""; }
    else cell += c;
  }
  row.push(cell.trim()); out.push(row);
  return out.filter((r) => r.some(Boolean));
}
/** '3/14/1951', '1951-03-14' or '1951'. US order: month first. Null when it is not a date. */
export function birthOf(s: string): string | null {
  if (/^(19|20)\d{2}$/.test(s)) return s;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s), u = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s), [y, mo, d] = m ? [m[1], m[2], m[3]] : u ? [u[3], u[1], u[2]] : [];
  if (!y) return null;
  const iso = `${y}-${mo!.padStart(2, "0")}-${d!.padStart(2, "0")}`, t = new Date(iso);
  return !Number.isNaN(+t) && t.toISOString().startsWith(iso) ? iso : null;
}
export type Listed = { name: string; birth: string | null; phone: string; zip: string };
export function peopleIn(text: string): Listed[] {
  const rows = rowsOf(text), roles: Role[] = rows[0]?.map(roleOf) ?? [], headed = roles.some((r) => r === "name" || r === "first" || r === "last");
  // Without headings each line is one name, and "Lopez, Maria" is not two columns.
  if (!headed) return text.split(/\r?\n/).map((l) => ({ name: l.split("\t")[0]!.replace(/^"|"$/g, "").trim(), birth: null, phone: "", zip: "" })).filter((p) => /\p{L}/u.test(p.name));
  return rows.slice(1).map((r) => {
    const at = (x: Role) => (roles.includes(x) ? (r[roles.indexOf(x)] ?? "") : ""), zip = at("zip").replace(/\D/g, "").slice(0, 5);
    return { name: at("name") || `${at("first")} ${at("last")}`.trim(), birth: birthOf(at("birth")), phone: at("phone"), zip: zip.length === 4 ? `0${zip}` : zip.length === 5 ? zip : "" };
  }).filter((p) => /\p{L}/u.test(p.name));
}
