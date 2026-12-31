import { z } from "zod";
import { choosePair, person } from "@/product/records";
import { api } from "@/server/api";

const Pair = z.object({ a: z.string().max(64), b: z.string().max(64), same: z.boolean() });
export const POST = api(async ({ ws, body }) => {
  const { a, b, same } = await body(Pair), choice = choosePair(ws, a, b, same, ws.userName);
  ws.record(same ? "people.joined" : "people.kept apart", `${person(ws, a).code} and ${person(ws, b).code}`);
  return { choice };
});
