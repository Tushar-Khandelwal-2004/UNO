import { LandingChrome } from "./landing-chrome";
import { primary } from "./landing-styles";
import { pages, type Path } from "./seo";
import { Breadcrumbs } from "./structured-data";

type Props = {
  path: Path;
  title: string;
  accent: string;
  intro: React.ReactNode;
  children: React.ReactNode;
};

export function Article({ path, title, accent, intro, children }: Props) {
  const updated = pages[path].updated;
  return (
    <LandingChrome>
      <main className="arcade-legal">
        <Breadcrumbs path={path} />
        <h1 className="arcade-heading">{title} <span>{accent}</span></h1>
        <p className="arcade-body">{intro}</p>
        <p className="arcade-label mt-5">Last updated <time dateTime={updated}>
          {new Date(updated).toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "UTC" })}
        </time></p>
        {children}
        <div className="arcade-actions mt-8"><a href="/#quick-start" className={primary}>Quick start</a></div>
      </main>
    </LandingChrome>
  );
}
