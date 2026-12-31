import { ProgramIn, type ProgramRow } from "@/product/records";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws }) => ({ programs: ws.data.list<ProgramRow>("program") }));
export const POST = api(async ({ ws, body }) => {
  const given = await body(ProgramIn);
  assertRoom(ws.id, "programs");
  const program = ws.data.insert<ProgramRow>("program", given);
  ws.record("program.added", program.name);
  return { program };
});
