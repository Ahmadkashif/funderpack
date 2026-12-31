import { z } from "zod";
import { decide, picture } from "@/product/sheets";
import { api, download } from "@/server/api";
import { assertRoom } from "@/server/plans";

const Choice = z.union([z.strictObject({ person_id: z.string().max(64) }), z.strictObject({ name: z.string().trim().min(1, "Type a name").max(120) }), z.strictObject({ skip: z.literal(true) }), z.strictObject({ undo: z.literal(true) })]);
/** The cut-out picture of the handwriting. */
export const GET = api(({ ws, params }) => download(new Uint8Array(picture(ws, params.id)), "row.png", "image/png", { inline: true }));
export const POST = api(async ({ ws, params, body }) => { const d = await body(Choice); if ("name" in d) assertRoom(ws.id, "people"); return decide(ws, params.id, d, ws.userName); });
