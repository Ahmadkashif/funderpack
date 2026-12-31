// One email to each owner, a week before a report is due.
import { product } from "../../product.config.ts";
import { db } from "../server/db.ts";
import { sendMail } from "../server/email.ts";
import { env } from "../server/env.ts";

export async function remind(today = new Date().toISOString().slice(0, 10)): Promise<number> {
  const until = new Date(Date.parse(today) + 7 * 86400_000).toISOString().slice(0, 10);
  const due = db().prepare(`select r.id, r.title, r.due, r.workspace_id ws, f.name funder from report r join funder f on f.id = r.funder_id join workspace w on w.id = r.workspace_id
    where w.sample = 0 and r.state = 'draft' and r.reminded_at is null and r.due between ? and ?`).all(today, until) as { id: string; title: string; due: string; ws: string; funder: string }[];
  for (const r of due) {
    // Marked first, so two servers never send it twice.
    if (!db().prepare("update report set reminded_at = ? where id = ? and reminded_at is null").run(new Date().toISOString(), r.id).changes) continue;
    for (const { email } of db().prepare("select u.email from member m join user u on u.id = m.userId where m.organizationId = ? and m.role = 'owner'").all(r.ws) as { email: string }[])
      await sendMail({ to: email, subject: `Due ${r.due}: ${r.funder}`, text: `Your report "${r.title}" for ${r.funder} is due on ${r.due}.\n\nOpen it: ${env.appUrl}/app/reports/${r.id}\n\n${product.name}` });
  }
  return due.length;
}
