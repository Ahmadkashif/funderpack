import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/client/contact-form";
import { env } from "@/server/env";
import { Site } from "../site";
export const metadata: Metadata = { title: "Contact", description: "Write to FunderPack with a question, or about a number that looks wrong." };
export const dynamic = "force-dynamic";
export default function Page() {
  const to = env.named("CONTACT_EMAIL");
  return <Site><h1>Write to us</h1><div className="split even">
    <section className="sheet" aria-label="Your message"><ContactForm /></section>
    <div><h2>What helps us answer</h2><ul><li>Which page you were on, and what you expected to see.</li><li>For a number that looks wrong: the report, the line, and the number you counted yourself.</li><li>For a sheet we could not read: how it is laid out, such as the column headings.</li></ul>
      <h2>Leave out names</h2><p>Please don&apos;t write participants&apos; names or send sign-in sheets here. Use the codes, such as P-0007.</p>
      {to && <p>You can also write to <a href={`mailto:${to}`}>{to}</a>.</p>}<p>The <Link href="/help">help page</Link> may already have the answer.</p></div>
  </div></Site>;
}
