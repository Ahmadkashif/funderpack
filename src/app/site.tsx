import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "@/client/menu";

const links = [["/how-it-works", "How it works"], ["/pricing", "Pricing"], ["/method", "The method"], ["/help", "Help"]] as const;
export function Site({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top"><div><Link prefetch={false} className="brand" href="/"><img src="/symbol.svg" alt="" width={30} height={30} />FunderPack</Link><Menu><nav aria-label="Main">{links.map(([h, t]) => <Link prefetch={false} key={h} href={h}>{t}</Link>)}</nav><div className="end row"><Link prefetch={false} href="/sign-in">Sign in</Link><Link prefetch={false} className="button" href="/sign-up">Create account</Link></div></Menu></div></header>
      <main id="main" className={narrow ? "narrow" : undefined}>{children}</main>
      <footer className="foot"><div><p>FunderPack. One set of records, every funder&apos;s report.</p><nav aria-label="More">{[["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([h, t]) => <Link prefetch={false} key={h} href={h}>{t}</Link>)}</nav></div></footer>
    </>
  );
}
