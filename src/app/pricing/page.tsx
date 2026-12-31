import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Site } from "../site";
export const metadata: Metadata = { title: "Pricing", description: "Two plans for the whole organization, with a 30 day free trial." };
export default function Page() {
  return <Site><h1>One price for the whole organization</h1><p>Every plan has every feature. Try it free for {product.trialDays} days, without a card.</p>
    <div className="plans">{product.plans.map((p) => <section className="sheet" key={p.id} aria-labelledby={p.id}><h2 id={p.id}>{p.name}</h2><p className="price">${p.monthly}<small> a month</small></p><ul><li>{p.limits.programs} programs</li><li>{p.limits.people.toLocaleString("en-US")} people on file</li><li>{p.limits.funders} funders, and as many reports as you need</li><li>{p.limits.members} staff accounts</li><li>{p.limits.storageMb / 1000} GB of photos</li></ul><Link className="button" href="/sign-up">Start free trial</Link></section>)}</div>
    <div className="text"><h2>When the trial ends</h2><p>You can still read and export everything. You need a plan to add or change records.</p></div></Site>;
}
