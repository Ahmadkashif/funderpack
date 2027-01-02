import type { Metadata } from "next";
import { Fragment } from "react";
import { Site } from "../site";
export const metadata: Metadata = { title: "Help", description: "Answers about photos, counting, reports and your data." };
const QA: [string, string][] = [
  ["What makes a good photo?", "Lay the sheet flat, hold the phone above it, and keep the whole table in view. Avoid your own shadow. JPEG, PNG and WebP files up to 20 MB work. An iPhone may need its camera set to Most Compatible."],
  ["The table was not found. What now?", "Drag the four marks to the corners of the table, tell us which column holds the names, and press Read again."],
  ["Can it read any handwriting?", "It reads names written in Latin letters, one name on each row. It is sometimes wrong, so look over every sheet. You can always type a name instead."],
  ["Who counts as new?", "A person is new in the first period they attend in a program year. You choose the month each program year starts."],
  ["A line in the city report is not on our form. What now?", "Your funder's form decides. We could not compare lines such as Above moderate income, or Asian and White, with HUD's own form. The app can't rename or remove a line in these tables. Download the report as Word and change it there."],
  ["Somebody signed twice on one day.", "They count as one person and one visit."],
  ["I joined two people by mistake.", "Open People, then Answers so far, and press Undo. No visit was moved, so the numbers go back."],
  ["Can a funder see names?", "No. Reports hold counts only. We also check the words you write, and stop you marking a report as sent if they contain the full name of somebody on file. A first name alone is not caught, so read your words once more."],
  ["Can I change a report after I sent it?", "Yes. Press Open again, correct it, and mark it as sent again. A copy is kept of each time you sent it. Find the copies under Sent before, to read or download."],
  ["Who can delete a report?", "Anyone in the workspace can delete a draft that was never sent. Once a report was sent, only an owner can delete it, also after somebody opened it again."],
  ["How do I get my data out?", "Download the people list from People, and everything else from Workspace. In the full export, names stay sealed, so take both."],
  ["How do I delete a person?", "Open the person and press Delete person. Their visits go too, and numbers in draft reports change."],
];
export default function Page() { return <Site><div className="text"><h1>Help</h1>{QA.map(([q, a]) => <Fragment key={q}><h2>{q}</h2><p>{a}</p></Fragment>)}</div></Site>; }
