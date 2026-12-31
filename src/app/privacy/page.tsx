import type { Metadata } from "next";
import { Site } from "../site";
export const metadata: Metadata = { title: "Privacy", description: "What FunderPack keeps, why, and how to delete it." };
// DRAFT: needs a lawyer's review before launch. See STATUS.md.
export default function Page() {
  return <Site><div className="text"><h1>Privacy</h1>
    <h2>What we keep</h2><p>Your staff accounts: name, email and a scrambled password. Your records: the people, sessions, photos and reports you add. A history of who changed what, without participants&apos; names. If you write to us, your name, email and message.</p>
    <h2>Participants&apos; details</h2><p>Your organization decides what to record and why. We keep it only to run the service for you. Names, phones, birth dates and pictures of handwriting are encrypted in the database. The photo of the whole sheet is stored as a file until you delete it, and you can delete it as soon as the sheet is checked.</p>
    <h2>Who sees it</h2><p>The members of your workspace. Pictures are read on our own server and are not sent to another company. The software that reads them can send usage data to its maker, Microsoft. We switch that off. We do not sell data and we do not train models on it.</p>
    <h2>Cookies</h2><p>We set cookies only to keep you signed in. There is no tracking.</p>
    <h2>Deleting</h2><p>You can delete a photo, a person, a workspace or your account at any time. Sample workspaces are deleted after 24 hours. Backups may hold deleted records for a time.</p>
  </div></Site>;
}
