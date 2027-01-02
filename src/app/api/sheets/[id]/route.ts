import { type SheetRow, asked, forgetPhoto, lines, sheet } from "@/product/sheets";
import { api } from "@/server/api";
import { deleteFile } from "@/server/files";

export const GET = api(({ ws, params }) => { const rows = lines(ws, params.id), ask = asked(ws, rows); return { sheet: sheet(ws, params.id), rows: rows.map((r) => ({ ...r, ask: ask.get(r.id)?.of ?? [] })) }; });
/** Forget the photo, keep the visits. */
export const PATCH = api(({ ws, params }) => { forgetPhoto(ws, params.id); ws.record("sheet.photo deleted"); });
export const DELETE = api(({ ws, params }) => { const s = ws.data.remove<SheetRow>("sheet", params.id, "That sheet"); if (s.file_id) deleteFile(ws.id, s.file_id); ws.record("sheet.deleted"); });
