// From an uploaded photo to visits. The reader suggests, a person decides.
import { type Corners, openPhoto } from "../engine/sheet/find.ts";
import { type Guess, type Role, readSheet } from "../engine/sheet/read.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import { deleteFile, readFile } from "../server/files.ts";
import { type Space, addPerson, addSpelling, person, register, wholePeople } from "./records.ts";
import { open, openBytes, seal, sealBytes } from "./seal.ts";

export type SheetRow = { id: string; session_id: string; file_id: string | null; state: "waiting" | "reading" | "check" | "done" | "failed"; problem: string | null; corners: string | null; roles: string | null; header: number | null; created_at: string };
type LineRow = { id: string; sheet_id: string; row_number: number; picture: Buffer | null; sealed: string; state: "open" | "sure" | "done" | "skipped"; person_id: string | null; decided_by: string | null };
export type Line = Omit<LineRow, "sealed" | "picture"> & { text: string; guesses: Guess[] };

export const sheet = (ws: Space, id: string) => ws.data.get<SheetRow>("sheet", id, "That sheet");
export const lines = (ws: Space, sheetId: string): Line[] =>
  ws.data.list<LineRow>("sheet_row", { where: { sheet_id: sheetId }, order: "row_number", limit: 500 }).map(({ sealed, picture: _, ...r }) => ({ ...r, ...open<{ text: string; guesses: Guess[] }>(ws.id, sealed) }));
export function picture(ws: Space, rowId: string): Buffer {
  const r = ws.data.get<LineRow>("sheet_row", rowId, "That row");
  if (!r.picture) throw new Oops(404, "That picture was deleted.");
  return openBytes(ws.id, r.picture);
}

/** Questions about people who were added from this sheet, until somebody answers. Found again on every visit, so a page that is loaded again still asks. */
export function asked(ws: Space, rows: Line[]): Map<string, { me: string; of: { id: string; why: string[] }[] }> {
  const reg = register(ws), { list, of } = wholePeople(ws), by = new Map(list.map((p) => [p.id, p])), out = new Map<string, { me: string; of: { id: string; why: string[] }[] }>();
  for (const r of rows) {
    const me = r.state === "done" && r.person_id ? by.get(of.get(r.person_id) ?? "") : undefined;
    // Somebody who was on file before this sheet is asked about on the People page.
    if (!me || me.id !== r.person_id || ws.data.list("visit", { where: { person_id: me.id }, limit: 2 }).length !== 1) continue;
    const found = reg.find({ name: me.name, birth: me.birth, phone: me.phone, zip: me.zip }, me.id).slice(0, 3).map(({ id, why }) => ({ id, why }));
    if (found.length) out.set(r.id, { me: me.id, of: found });
  }
  return out;
}

/** Reads the photo. Safe to run again after the corners or the columns were corrected. */
export async function readPhoto(ws: Space, id: string, fix: { corners?: Corners; roles?: Role[]; header?: number } = {}): Promise<SheetRow> {
  const s = sheet(ws, id);
  if (!s.file_id) throw new Oops(409, "The photo of this sheet was deleted.");
  if (lines(ws, id).some((l) => l.state === "done")) throw new Oops(409, "Some rows are already checked. Reading again would lose that work.");
  const fail = (problem: string) => ws.data.update<SheetRow>("sheet", id, { state: "failed", problem });
  ws.data.update("sheet", id, { state: "reading", problem: null });
  try {
    const on = wholePeople(ws).list.map((p) => ({ id: p.id, names: [p.name, ...p.aliases] }));
    const got = await readSheet(await openPhoto(readFile(ws.id, s.file_id).data), on, fix);
    if (!got) return fail("We could not find the table on this photo. Mark its four corners, or take the photo again from above with the whole table in view.");
    const kept = { corners: JSON.stringify(got.grid.corners), roles: JSON.stringify(got.roles), header: got.header };
    if (!got.roles.some((r) => r === "name" || r === "first" || r === "last")) { ws.data.update("sheet", id, kept); return fail("We could not tell which column holds the names. Choose it below."); }
    if (!got.rows.length) { ws.data.update("sheet", id, kept); return fail("We found the table but no writing in the name column."); }
    return db().transaction(() => {
      db().prepare("delete from sheet_row where workspace_id = ? and sheet_id = ?").run(ws.id, id);
      for (const r of got.rows) {
        const row = ws.data.insert<LineRow>("sheet_row", { sheet_id: id, row_number: r.row, picture: sealBytes(ws.id, r.picture), sealed: seal(ws.id, { text: r.text, guesses: r.guesses }), state: r.accepted ? "sure" : "open", person_id: r.accepted });
        if (r.accepted) ws.data.insert("visit", { session_id: s.session_id, person_id: r.accepted, row_id: row.id });
      }
      return ws.data.update<SheetRow>("sheet", id, { ...kept, state: "check", problem: null });
    })();
  } catch (e) {
    fail("We could not read this photo. Try another one.");
    throw e;
  }
}

export type Decision = { person_id: string } | { name: string } | { skip: true } | { undo: true };
/** Records what a person chose for one row. Choosing again replaces the earlier choice. */
export function decide(ws: Space, rowId: string, d: Decision, by: string): { person_id: string | null; ask: { id: string; why: string[] }[] } {
  return db().transaction(() => {
    const row = ws.data.get<LineRow>("sheet_row", rowId, "That row"), s = sheet(ws, row.sheet_id);
    db().prepare("delete from visit where workspace_id = ? and row_id = ?").run(ws.id, rowId);
    let id: string | null = null, ask: { id: string; why: string[] }[] = [];
    if ("person_id" in d) id = person(ws, d.person_id).id;
    if ("name" in d) {
      const found = register(ws).find({ name: d.name });
      if (found[0]?.verdict === "same") { id = found[0].id; addSpelling(ws, id, d.name); }
      else { id = addPerson(ws, { name: d.name }).id; ask = found.slice(0, 3).map(({ id, why }) => ({ id, why })); }
    }
    if (id) ws.data.insert("visit", { session_id: s.session_id, person_id: id, row_id: rowId });
    const state = "undo" in d ? "open" : "skip" in d ? "skipped" : "done";
    ws.data.update("sheet_row", rowId, { state, person_id: id, decided_by: state === "open" ? null : by });
    const left = lines(ws, s.id).some((l) => l.state === "open");
    ws.data.update("sheet", s.id, { state: left ? "check" : "done" });
    return { person_id: id, ask };
  })();
}

/** Deletes the photo and the cut-out pictures. The visits stay. */
export function forgetPhoto(ws: Space, id: string) {
  const s = sheet(ws, id);
  if (s.state !== "done") throw new Oops(409, "Finish checking this sheet first.");
  if (s.file_id) deleteFile(ws.id, s.file_id);
  ws.data.update("sheet", id, { file_id: null });
  db().prepare("update sheet_row set picture = null where workspace_id = ? and sheet_id = ?").run(ws.id, id);
}
