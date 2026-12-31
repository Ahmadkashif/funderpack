import { z } from "zod";
import { api } from "@/server/api";

const In = z.object({ program_id: z.string().max(64), name: z.string().trim().min(1, "Say what should change").max(160) });
export const GET = api(({ ws }) => ({ outcomes: ws.data.list("outcome") }));
export const POST = api(async ({ ws, body }) => { const g = await body(In); ws.data.get("program", g.program_id, "That program"); const outcome = ws.data.insert("outcome", g); ws.record("outcome.added", g.name); return { outcome }; });
