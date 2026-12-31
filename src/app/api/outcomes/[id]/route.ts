import { z } from "zod";
import { person } from "@/product/records";
import { api } from "@/server/api";

const Result = z.object({ person_id: z.string().max(64), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"), reached: z.boolean() });
/** Adds one person's result. */
export const POST = api(async ({ ws, params, body }) => {
  const g = await body(Result), o = ws.data.get<{ id: string; name: string }>("outcome", params.id, "That outcome"), p = person(ws, g.person_id);
  for (const old of ws.data.list<{ id: string }>("outcome_result", { where: { outcome_id: o.id, person_id: p.id, date: g.date } })) ws.data.remove("outcome_result", old.id);
  const result = ws.data.insert("outcome_result", { ...g, outcome_id: o.id }); ws.record("result.added", `${o.name}, ${p.code}`); return { result };
});
export const DELETE = api(({ ws, params }) => { ws.record("outcome.deleted", ws.data.remove<{ name: string }>("outcome", params.id, "That outcome").name); });
