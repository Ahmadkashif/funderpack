import { SessionIn, type SessionRow } from "@/product/records";
import { api } from "@/server/api";
import { deleteFile } from "@/server/files";

export const PATCH = api(async ({ ws, params, body }) => {
  const change = await body(SessionIn.partial()), old = ws.data.get<SessionRow>("meeting", params.id, "That session");
  if (change.program_id) ws.data.get("program", change.program_id, "That program");
  const session = ws.data.update<SessionRow>("meeting", old.id, change), facts = ({ date, title, hours, headcount }: SessionRow) => ({ date, title, hours, headcount });
  ws.record("session.changed", session.date, facts(old), facts(session));
  return { session };
});
export const DELETE = api(({ ws, params }) => {
  const files = ws.data.list<{ file_id: string | null }>("sheet", { where: { session_id: params.id } });
  ws.record("session.deleted", ws.data.remove<SessionRow>("meeting", params.id, "That session").date);
  for (const f of files) if (f.file_id) deleteFile(ws.id, f.file_id);
});
