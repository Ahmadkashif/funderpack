import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Pad } from "@/client/pad";
import { demo } from "@/product/demo";
import { Site } from "./site";

export const metadata: Metadata = { title: { absolute: "FunderPack: every funder's report from one set of records" }, description: "Photograph your sign-in sheets, count each person once, and make each funder's report from the same records. For small community programs in the United States." };
export default function Home() {
  return (
    <Site>
      <section className="hero">
        <div>
          <h1>Fill it in once. Every funder gets their copy.</h1>
          <p>Photograph your paper sign-in sheets. FunderPack reads the names, counts each person once, and makes the city&apos;s report and the foundation&apos;s report from the same records.</p>
          <div className="row"><span className="lead"><Do path="/api/sample" then="/app">Try it with sample data</Do></span><Link className="button quiet" href="/sign-up">Create account</Link></div>
          <p style={{ marginTop: "1rem", fontSize: "1rem" }}>No account needed for the sample. Press a number on the pad to see who it counts.</p>
        </div>
        <Pad copies={demo()} />
      </section>
      <section className="wide split">
        <div><h2>The sheet stays on paper</h2><p>People go on signing in the way they do now. Take a photo when the session ends. FunderPack finds the rows, reads each name against the people you already know, and shows you the ones it is unsure of in yellow.</p><p>You see the handwriting beside the likely people. Pick one, or type the name.</p></div>
        <img className="shot" src="/shots/check.webp" alt="The checking screen: a handwritten name on the left, and buttons with likely people on the right" width={1200} height={908} loading="lazy" />
      </section>
      <section className="wide split">
        <div><h2>Pat Nolan and Patricia Nolan are one person</h2><p>Or are they? FunderPack asks, and says why it asks. Your answer is kept, and you can undo it. It never joins two people with different birth dates by itself.</p></div>
        <img className="shot" src="/shots/same.webp" alt="A question asking if Patricia Nolan and Pat Nolan are the same person, with the reasons" width={1200} height={249} loading="lazy" />
      </section>
      <section className="wide split">
        <div><h2>&ldquo;Where does this number come from?&rdquo;</h2><p>Press it. Every number opens the people and the sessions behind it. If a record changes after you send a report, FunderPack tells you which numbers moved.</p><p>Names stay out of the report. Your funder gets counts, and you keep the list.</p></div>
        <img className="shot" src="/shots/report.webp" alt="A city report with new people by race and ethnicity, each number underlined to show it opens" width={1200} height={919} loading="lazy" />
      </section>
      <section className="wide">
        <h2>Made for programs that report to a city</h2>
        <p>If a Community Development Block Grant pays for part of your work, the city wants new people only, once each, by race, ethnicity, household income and female head of household. That layout is ready. <Link href="/method">See how we count, and what we based it on</Link>.</p>
        <p>After-school programs, senior centers, food pantries and English classes are who we build for. Victim service providers should not use FunderPack, because special confidentiality rules can apply to them.</p>
      </section>
    </Site>
  );
}
