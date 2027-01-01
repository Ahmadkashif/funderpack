// One email to each owner, a week before a report is due.
import { product } from "../../product.config.ts";
import { db } from "../server/db.ts";
import { sendMail } from "../server/email.ts";
import { env } from "../server/env.ts";
import { dayOf } from "../server/zone.ts";

const DAY = 86400_000, plus = (day: string, days: number) => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);

export async function remind(now = Date.now()): Promise<number> {
  // The day differs between workspaces, by one at most on each side. So we look a bit wider, then ask each row's own workspace.
  const near = [-DAY, 8 * DAY].map((ms) => new Date(now + ms).toISOString().slice(0, 10));
  const due = (db().prepare(`select r.id, r.title, r.due, r.workspace_id ws, f.name funder from report r join funder f on f.id = r.funder_id join workspace w on w.id = r.workspace_id
    where w.sample = 0 and r.state = 'draft' and r.reminded_at is null and r.due between ? and ?`).all(...near) as { id: string; title: string; due: string; ws: string; funder: string }[])
    .filter((r) => { const today = dayOf({ id: r.ws }, now); return r.due >= today && r.due <= plus(today, 7); });
  for (const r of due) {
    // Marked first, so two servers never send it twice.
    if (!db().prepare("update report set reminded_at = ? where id = ? and reminded_at is null").run(new Date().toISOString(), r.id).changes) continue;
    for (const { email } of db().prepare("select u.email from member m join user u on u.id = m.userId where m.organizationId = ? and m.role = 'owner'").all(r.ws) as { email: string }[])
      await sendMail({ to: email, subject: `Due ${r.due}: ${r.funder}`, text: `Your report "${r.title}" for ${r.funder} is due on ${r.due}.\n\nOpen it: ${env.appUrl}/app/reports/${r.id}\n\n${product.name}` });
  }
  return due.length;
}
