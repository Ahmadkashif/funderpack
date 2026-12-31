import { FunderIn, type FunderRow, funderFields } from "@/product/reports";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws }) => ({ funders: ws.data.list<FunderRow>("funder") }));
export const POST = api(async ({ ws, body }) => {
  const given = await body(FunderIn);
  for (const p of given.programs) ws.data.get("program", p, "That program");
  assertRoom(ws.id, "funders");
  const funder = ws.data.insert<FunderRow>("funder", funderFields(given));
  ws.record("funder.added", funder.name);
  return { funder };
});
