import { FunderIn, type FunderRow, funderFields } from "@/product/reports";
import { api } from "@/server/api";

const facts = ({ name, layout, programs, hide_under }: FunderRow) => ({ name, layout, programs, hide_under });
export const PATCH = api(async ({ ws, params, body }) => {
  const change = await body(FunderIn.partial()), old = ws.data.get<FunderRow>("funder", params.id, "That funder");
  for (const p of change.programs ?? []) ws.data.get("program", p, "That program");
  const funder = ws.data.update<FunderRow>("funder", old.id, funderFields(change));
  ws.record("funder.changed", funder.name, facts(old), facts(funder));
  return { funder };
});
export const DELETE = api(({ ws, params }) => { ws.record("funder.deleted", ws.data.remove<FunderRow>("funder", params.id, "That funder").name); }, { owner: true });
