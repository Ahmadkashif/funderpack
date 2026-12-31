import type { Metadata } from "next";
import { Site } from "../site";
export const metadata: Metadata = { title: "Terms", description: "The terms for using FunderPack." };
// DRAFT: needs a lawyer's review before launch. See STATUS.md.
export default function Page() {
  return <Site><div className="text"><h1>Terms</h1>
    <h2>The service</h2><p>FunderPack helps you count and report. You check every report before you send it, and you are responsible for what you send to a funder.</p>
    <h2>Your records</h2><p>They stay yours. You confirm that you may record the details you add. Do not use FunderPack for victim services, health treatment records, or any records that a law says must be kept in a certified system.</p>
    <h2>Paying</h2><p>Plans are paid by the month and renew until you cancel. After you cancel you can still read and export your records.</p>
    <h2>Fair use</h2><p>Do not share accounts, try to reach other workspaces, or put the service under needless load.</p>
    <h2>If something goes wrong</h2><p>We work to keep the service running and your records safe, but we cannot promise that it never fails. Keep your own exports.</p>
  </div></Site>;
}
