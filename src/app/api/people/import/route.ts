import { z } from "zod";
import { peopleIn } from "@/engine/files/people-list";
import { addPerson, people } from "@/product/records";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { assertRoom } from "@/server/plans";

export const POST = api(async ({ ws, body }) => {
  const list = peopleIn((await body(z.object({ text: z.string().max(1_000_000) }))).text).map((p) => ({ ...p, name: p.name.slice(0, 120), phone: p.phone.slice(0, 30) }));
  if (!list.length) throw new Oops(400, "We found no names. Paste rows with a heading, or one name on each line.");
  const key = (p: { name: string; birth?: string | null }) => `${p.name.toLowerCase()}|${p.birth ?? ""}`, have = new Set(people(ws).map(key)), fresh = list.filter((p) => !have.has(key(p)) || !p.birth);
  assertRoom(ws.id, "people", { adding: fresh.length });
  db().transaction(() => { for (const p of fresh) addPerson(ws, { ...p, birth: p.birth ?? "" }); })();
  ws.record("people.imported", `${fresh.length} people`);
  return { added: fresh.length, skipped: list.length - fresh.length };
});
