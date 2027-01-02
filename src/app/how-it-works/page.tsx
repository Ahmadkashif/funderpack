import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "../site";
export const metadata: Metadata = { title: "How it works", description: "From a photo of a sign-in sheet to a finished funder report, step by step." };
export default function Page() {
  return <Site><h1>How it works</h1><ol className="steps">
    <li className="split"><div><h2>Photograph the sheet</h2><p>Any printed sheet with ruled lines and a column headed Name will do. If the photo is hard to read, you mark the four corners of the table and we try again.</p></div><img className="shot" src="/shots/sheet.webp" alt="A photo of a paper sign-in sheet on a desk, taken at an angle" width={1200} height={800} loading="lazy" /></li>
    <li className="split"><div><h2>Check the yellow rows</h2><p>We match clear names to people on your list. Doubtful ones turn yellow, with the handwriting beside the likely people. Look over the matched rows too.</p></div><img className="shot" src="/shots/check.webp" alt="Two yellow rows with the handwriting beside the likely people" width={1200} height={908} loading="lazy" /></li>
    <li className="split"><div><h2>Answer &ldquo;same person?&rdquo;</h2><p>Nicknames, swapped names and spelling slips come up as questions with the reason for each. Until you answer, they count as two people.</p></div><img className="shot" src="/shots/same.webp" alt="Patricia Nolan and Pat Nolan, with buttons for same person and two people" width={1200} height={304} loading="lazy" /></li>
    <li className="split"><div><h2>Fill in what is missing</h2><p>Funders ask about race, ethnicity and income. The report lists the people who have no answer yet, so you know whom to ask.</p></div><img className="shot" src="/shots/missing.webp" alt="Notes above a report: which people have no answer for race or income" width={1200} height={604} loading="lazy" /></li>
    <li className="split"><div><h2>Make each report</h2><p>Choose the funder and the dates. Add your own words. We check them for participants&apos; names. Download Word, PDF or a spreadsheet file.</p></div><img className="shot" src="/shots/report.webp" alt="New people by race and ethnicity in a city report" width={1200} height={919} loading="lazy" /></li>
    <li className="split"><div><h2>Mark it as sent</h2><p>The numbers are kept as you sent them. If a record changes later, you see what moved. You can open the report again to correct it, and a copy of what you sent is still kept.</p></div><img className="shot" src="/shots/moved.webp" alt="A note on a sent report: sent 5, now 6, with the code of the person who was added" width={1200} height={311} loading="lazy" /></li>
  </ol><p><Link className="button" href="/sign-up">Create account</Link></p></Site>;
}
