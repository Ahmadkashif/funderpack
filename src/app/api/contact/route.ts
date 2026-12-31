import { z } from "zod";
import { addressOf, answer, json } from "@/server/api";
import { db } from "@/server/db";
import { sendMail } from "@/server/email";
import { env } from "@/server/env";
import { Oops } from "@/server/errors";
import { limit } from "@/server/limit";

const Message = z.strictObject({ name: z.string().trim().min(1).max(100), email: z.email("Check your email address"), message: z.string().trim().min(5, "Write a little more").max(4000) });
/** The contact page. Messages go to CONTACT_EMAIL. Until that is set they wait in the outbox (`npm run outbox`). */
export const POST = (req: Request) => answer(req, async () => {
  limit(`contact:${addressOf(req.headers)}`, 5, 3600);
  const m = await json(req, Message, 20_000), to = env.named("CONTACT_EMAIL"), subject = `FunderPack message from ${m.name.replace(/[\r\n]/g, " ")}`, text = `${m.name} <${m.email}>\n\n${m.message}`;
  if (!to) db().prepare("insert into outbox (to_address, subject, body, status) values ('the owner', ?, ?, 'saved')").run(subject, text);
  else if ((await sendMail({ to, subject, text })) === "failed") throw new Oops(502, `Your message was not sent. Please write to ${to} instead.`, "mail");
});
