import { guides, origin, pages, type Path } from "./seo";
import { profile } from "./landing-chrome";

function Schema({ data }: { data: object }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll("<", "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function HomeSchema() {
  const url = origin + "/";
  const creator = { "@id": url + "#creator" };
  return <Schema data={{ "@graph": [
    { "@type": "WebSite", name: "PlayUNO", alternateName: ["Play UNO", "playuno.xyz"], url: origin, creator },
    { "@type": "Person", ...creator, name: "Tushar", sameAs: [profile.github, profile.x] },
    { "@type": "WebApplication", name: "PlayUNO", url, creator,
      description: pages["/"].description, applicationCategory: "GameApplication",
      operatingSystem: "Any", browserRequirements: "JavaScript and an internet connection",
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" } },
  ] }} />;
}

export function Breadcrumbs({ path }: { path: Path }) {
  const trail: Path[] = guides.some(item => item === path) ? ["/", "/guides", path] : ["/", path];
  return (
    <nav className="arcade-body mb-6" aria-label="Breadcrumb">
      <Schema data={{ "@type": "BreadcrumbList", itemListElement: trail.map((item, i) => ({
        "@type": "ListItem", position: i + 1, name: pages[item].name, item: origin + item,
      })) }} />
      {trail.map(item => item === path
        ? <span key={item} aria-current="page">{pages[item].name}</span>
        : <span key={item}><a href={item}>{pages[item].name}</a> / </span>)}
    </nav>
  );
}
