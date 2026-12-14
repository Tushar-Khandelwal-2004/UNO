import { LandingChrome } from "./landing-chrome";
import { primary } from "./landing-styles";

export const metadata = { title: "Page not found | PlayUNO" };

export default function NotFound() {
  return (
    <LandingChrome>
      <main className="arcade-legal">
        <h1 className="arcade-heading">404 <span>Page not found</span></h1>
        <p className="arcade-body">Check the address or browse the <a href="/guides">Uno guides</a>.</p>
        <div className="arcade-actions mt-5"><a className={primary} href="/">Back to PlayUNO</a></div>
      </main>
    </LandingChrome>
  );
}
