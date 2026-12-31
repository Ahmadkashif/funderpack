import { ProgramIn, type ProgramRow } from "@/product/records";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => {
  const change = await body(ProgramIn.partial()), old = ws.data.get<ProgramRow>("program", params.id, "That program");
  const program = ws.data.update<ProgramRow>("program", old.id, change);
  ws.record("program.changed", program.name, { name: old.name, year_start: old.year_start }, { name: program.name, year_start: program.year_start });
  return { program };
});
export const DELETE = api(({ ws, params }) => { ws.record("program.deleted", ws.data.remove<ProgramRow>("program", params.id, "That program").name); }, { owner: true });
