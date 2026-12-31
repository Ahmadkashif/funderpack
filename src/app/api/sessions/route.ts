import { SessionIn, type SessionRow } from "@/product/records";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ sessions: ws.data.list<SessionRow>("meeting", { order: "date", desc: true, limit: 5000 }) }));
export const POST = api(async ({ ws, body }) => {
  const given = await body(SessionIn);
  ws.data.get("program", given.program_id, "That program");
  const session = ws.data.insert<SessionRow>("meeting", given);
  ws.record("session.added", session.date);
  return { session };
});
