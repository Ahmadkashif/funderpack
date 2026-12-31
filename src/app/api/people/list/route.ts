import { wholePeople } from "@/product/records";
import { api, download } from "@/server/api";
import { csv } from "@/server/export";

const FACTS = ["race", "hispanic", "income", "female_head", "disability", "veteran", "sex", "household"];
/** The list with names, readable outside FunderPack. The workspace export keeps names sealed. */
export const GET = api(({ ws }) => {
  ws.record("people.list downloaded");
  return download(`\ufeff${csv(["code", "name", "also_written", "birth", "phone", "zip", ...FACTS], wholePeople(ws).list.map((p) => ({ ...p.answers, code: p.code, name: p.name, also_written: p.aliases.join("; "), birth: p.birth, phone: p.phone, zip: p.zip })))}`, "people.csv", "text/csv; charset=utf-8");
}, { always: true });
