import type { Metadata } from "next";
import { CDBG_SOURCES } from "@/engine/report/cdbg";
import { Site } from "../site";
export const metadata: Metadata = { title: "The method", description: "How FunderPack reads names, decides who is who, and counts. With test results." };
const Results = ({ title, head, rows }: { title: string; head: string[]; rows: string[][] }) => <div className="scroll" tabIndex={0} role="region" aria-label={title}><table><caption>{title}</caption><thead><tr>{head.map((h, i) => <th key={h} scope="col" className={i ? "n" : undefined}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th>{r.slice(1).map((c, i) => <td key={i} className="n">{c}</td>)}</tr>)}</tbody></table></div>;
export default function Page() {
  return <Site><div className="text"><h1>The method</h1>
    <h2>Reading names</h2><p>A small open model gives each letter in the picture a chance. We then score every name on your list against those chances, which works better than reading the word first and searching for it after. Everything runs on our own server. No picture is sent to another company.</p>
    <p>We tested it on 1,791 pictures of real handwriting that we had not used while building. Each was two neighboring words from a public collection, standing in for a first and last name. With 200 names to choose from, the right one came first 98.3% of the time. Reading the text and taking the closest name got 95.1%. </p>
    <p>We also read 40 whole made-up sheets, photographed at an angle, with 584 signatures cut from real handwriting. We found every table and all but one signed row, and the right person came first for 520 of the 525 signers who were on file. Real sheets are messier than ours, so expect more questions on yours.</p>
    <p>When a name is not on your list, the app can still take it for somebody else. That happened in 2.8% of those tests. This is why we ask you to look over the matched rows.</p>
    <Results title="Right person first" head={["Test", "Closest text", "FunderPack"]} rows={[["1,791 written names, 50 on the list", "96.3%", "98.5%"], ["The same, 200 on the list", "95.1%", "98.3%"], ["40 made-up sheets, 525 signers", "98.5%", "99.0%"]]} />
    <h2>Deciding who is who</h2><p>We compare first names, last names, nicknames, sounds, birth dates, phones and ZIP codes. A name that is common on your own list counts for less. When it is not clear, we ask you.</p>
    <p>On 1,970 made-up records of 985 people with many typing errors, counting each spelling once gave 51% too many people. FunderPack gave 4% too many when birth dates were on file and its questions were answered. With names alone it still gave 24% too many. So a birth date, or even a birth year, is worth asking for.</p>
    <Results title="People counted, when the truth is 985" head={["Way of counting", "Too many", "Wrongly joined"]} rows={[["Each spelling once", "51.1%", "Not measured"], ["Join names that are 92% alike", "26.2%", "21"], ["FunderPack, names only", "24.3%", "2"], ["FunderPack, with birth years", "21.8%", "0"], ["FunderPack, with birth dates", "4.3%", "0"]]} />
    <h2>Counting</h2><p>People are counted once in a period, however often they came. New people are those whose first visit in the program year falls in the period. The parts of a table always add up to its total, with a line for answers that were not recorded.</p>
    <h2>The city layout</h2><p>The race and income groups follow {CDBG_SOURCES.map((s, i) => <span key={s.url}>{i > 0 && " and "}<a href={s.url}>{s.title}</a></span>)}. We read both on December 31, 2026. Other cities may ask for other things, so compare with your own form.</p>
    <h2>Credits</h2><p>Handwriting samples: GoodNotes Handwriting Kollection, by Lee, Chung and Lee, under CC BY 4.0. Letter reading: PP-OCRv5 by PaddlePaddle, under Apache 2.0. Made-up records: the FEBRL data sets.</p>
  </div></Site>;
}
