import type { Metadata } from "next";
import { PrintButton } from "@/client/print-button";

export const metadata: Metadata = { title: "Blank sign-in sheet", description: "A free sign-in sheet that a phone camera reads well. Print it on Letter paper." };
export default function Page() {
  return <main style={{ background: "#fff" }}><p className="noprint"><PrintButton /></p><h1>Sign-in sheet</h1><p>Program: ______________________________ Date: ______________</p>
    <table className="signin"><caption>Please print your name clearly</caption><thead><tr><th scope="col">Name</th><th scope="col">Time in</th></tr></thead><tbody>{Array.from({ length: 16 }, (_, i) => <tr key={i}><td>&nbsp;</td><td>&nbsp;</td></tr>)}</tbody></table></main>;
}
