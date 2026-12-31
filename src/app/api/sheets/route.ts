import { type SessionRow } from "@/product/records";
import { type SheetRow, readPhoto } from "@/product/sheets";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";
import { saveFile } from "@/server/files";
import { limit } from "@/server/limit";

export const POST = api(async ({ ws, req }) => {
  limit(`sheet:${ws.id}`, 60, 3600);
  const f = await form(req), file = f.get("file"), session = ws.data.get<SessionRow>("meeting", String(f.get("session_id") ?? ""), "That session");
  if (!(file instanceof File)) throw new Oops(400, "Choose a photo first.");
  const saved = await saveFile(ws.id, ws.userId, file, ["image/jpeg", "image/png", "image/webp"]);
  const made = ws.data.insert<SheetRow>("sheet", { session_id: session.id, file_id: saved.id });
  ws.record("sheet.added", session.date);
  return { sheet: await readPhoto(ws, made.id) };
});
