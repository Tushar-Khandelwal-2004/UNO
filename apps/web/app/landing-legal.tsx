import { Breadcrumbs } from "./structured-data";
import { UpdatedDate } from "./article";
import type { ReactNode } from "react";
import { LandingChrome } from "./landing-chrome";

export function LegalPage({ path, title, accent, children }: { path: "/privacy" | "/terms"; title: string; accent: string; children: ReactNode }) {
  return (
    <LandingChrome>
      <main className="arcade-legal">
        <Breadcrumbs path={path} />
        <h1 className="arcade-heading">{title} <span>{accent}</span></h1>
        <p className="arcade-body">Last updated <UpdatedDate path={path} />.</p>
        <p className="arcade-body">This is a plain language summary. It is not legal advice.</p>
        {children}
      </main>
    </LandingChrome>
  );
}

export function LegalSection({ title, accent, children }: { title: string; accent: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="arcade-heading">{title} <span>{accent}</span></h2>
      <p className="arcade-body">{children}</p>
    </section>
  );
}
