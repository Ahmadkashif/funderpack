import type { Metadata } from "next";
import { history } from "@/server/audit";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "History" };

const say = (action: string) => { const s = action.replace(".", " "); return s[0]!.toUpperCase() + s.slice(1); };

export default async function Page() {
  const ws = await pageWorkspace();
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes in this workspace. The full record is in the export. People appear by code, not by name.</p>
      <div className="sheet scroll"><table><thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What</th></tr></thead><tbody>{history(ws.id, { count: 200 }).sort((a, b) => b.at.localeCompare(a.at)).map((h) => (
        <tr key={h.id}><td><time dateTime={h.at}>{nice(h.at)}</time><br /><small>{h.at.slice(11, 16)} UTC</small></td><td>{h.user_name}</td><td>{say(h.action)}{h.subject && <><br /><small>{/^\d{4}-\d{2}-\d{2}$/.test(h.subject) ? nice(h.subject) : h.subject}</small></>}</td></tr>
      ))}</tbody></table></div>
    </>
  );
}
