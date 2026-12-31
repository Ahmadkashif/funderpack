import { PersonIn, changePerson, person } from "@/product/records";
import { api } from "@/server/api";

export const GET = api(({ ws, params }) => ({ person: person(ws, params.id) }));
// The history says which facts changed, never what they say.
export const PATCH = api(async ({ ws, params, body }) => {
  const given = await body(PersonIn.partial());
  const p = changePerson(ws, params.id, { ...given, birth: given.birth === undefined ? undefined : given.birth ?? "" });
  ws.record("person.changed", p.code, undefined, { changed: [...Object.keys(given).filter((k) => k !== "answers"), ...Object.keys(given.answers ?? {})] });
  return { person: p };
});
export const DELETE = api(({ ws, params }) => { const p = person(ws, params.id); ws.data.remove("person", p.id); ws.record("person.deleted", p.code); });
