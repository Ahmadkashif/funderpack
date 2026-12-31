import { z } from "zod";
import { type SessionRow, type VisitRow, person } from "@/product/records";
import { api } from "@/server/api";

const One = z.object({ person_id: z.string().max(64), here: z.boolean() });
/** Mark somebody present or not by hand, without a sheet. */
export const POST = api(async ({ ws, params, body }) => {
  const { person_id, here } = await body(One), s = ws.data.get<SessionRow>("meeting", params.id, "That session"), p = person(ws, person_id);
  const old = ws.data.list<VisitRow>("visit", { where: { session_id: s.id, person_id: p.id } });
  if (here && !old.length) ws.data.insert("visit", { session_id: s.id, person_id: p.id });
  if (!here) for (const v of old) ws.data.remove("visit", v.id);
  if (here !== old.length > 0) ws.record(here ? "visit.added" : "visit.removed", `${p.code}, ${s.date}`);
});
