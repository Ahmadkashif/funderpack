import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Tabs } from "@/client/kit";
import { Menu } from "@/client/menu";
import { nice } from "@/product/view";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf, today } from "@/server/zone";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace();
  const { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top"><div>
        <Link className="brand" href="/app"><img src="/symbol.svg" alt="" />FunderPack</Link>
        <Menu><Tabs items={[["/app", "Today"], ["/app/sessions", "Sessions"], ["/app/people", "People"], ["/app/outcomes", "Outcomes"], ["/app/reports", "Reports"], ["/app/funders", "Funders"], ["/app/settings", "Workspace"]]} />
        <div className="end row">{!ws.sample && <><Link href="/app/account">Account</Link><Do path="/api/auth/sign-out" then="/">Sign out</Do></>}</div></Menu>
      </div></header>
      {state === "sample" && <p role="note" className="banner">This is sample data, set to {nice(today(ws))}. It is deleted after 24 hours. <Link href="/sign-up">Create an account to use your own</Link></p>}
      {state === "trial" && billing && <p role="note" className="banner">Free trial until {dayOf(ws, trialEndsAt)}. <Link href="/app/settings#plan">See plans</Link></p>}
      {state === "ended" && <p role="note" className="banner">Your free trial has ended. You can read and export everything. <Link href="/app/settings#plan">Choose a plan to make changes</Link></p>}
      <main id="main">{children}</main>
    </>
  );
}
