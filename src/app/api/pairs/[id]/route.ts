import { person } from "@/product/records";
import { api } from "@/server/api";

/** Undo an answer. No visit was moved, so the counts go back to what they were. */
export const DELETE = api(({ ws, params }) => { const c = ws.data.remove<{ a: string; b: string }>("pair_choice", params.id, "That answer"); ws.record("people.answer undone", `${person(ws, c.a).code} and ${person(ws, c.b).code}`); });
