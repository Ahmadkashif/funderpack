import { z } from "zod";
import type { Corners } from "@/engine/sheet/find";
import { readPhoto } from "@/product/sheets";
import { api } from "@/server/api";
import { limit } from "@/server/limit";

const point = z.object({ x: z.number().min(-200).max(5000), y: z.number().min(-200).max(5000) });
const Fix = z.object({ corners: z.tuple([point, point, point, point]).optional(), roles: z.array(z.enum(["name", "first", "last", "signature", "phone", "zip", "birth", "time", "number", "other"])).max(40).optional(), header: z.number().int().min(-1).max(5).optional() });
/** Read again with the corners or columns that a person marked. */
export const POST = api(async ({ ws, params, body }) => { limit(`sheet:${ws.id}`, 60, 3600); const f = await body(Fix); return { sheet: await readPhoto(ws, params.id, { ...f, corners: f.corners as Corners | undefined }) }; });
