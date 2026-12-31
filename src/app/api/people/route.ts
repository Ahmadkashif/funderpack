import { PersonIn, addPerson, register, wholePeople } from "@/product/records";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws }) => ({ people: wholePeople(ws).list }));
/** Adds a person, and says who on file they might already be. */
export const POST = api(async ({ ws, body }) => {
  const given = await body(PersonIn);
  assertRoom(ws.id, "people");
  const like = register(ws).find({ name: given.name, birth: given.birth, phone: given.phone, zip: given.zip }).slice(0, 3).map(({ id, why }) => ({ id, why }));
  const person = addPerson(ws, { ...given, birth: given.birth ?? "" });
  ws.record("person.added", person.code);
  return { person, like };
});
