import { Link } from "react-router";
import { TrialButton } from "~/components/ui/button";
import { Logo } from "~/components/ui/logo";
import { audiencePages, productPages, resourcePages } from "~/data/navigation";
import { networks } from "~/data/networks";
import { repositoryUrl } from "~/lib/meta";
import { telemetry } from "~/lib/telemetry";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-medium text-haze">{title}</h2>
      <ul className="mt-3 grid text-[0.9375rem] font-medium tight [&_a]:block [&_a]:py-1.5 [&_a:hover]:text-azure [&_button]:cursor-pointer [&_button]:py-1.5 [&_button:hover]:text-azure">
        {children}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[76rem] px-4 pt-16 pb-10 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[20rem_1fr] lg:gap-16">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-2xl font-semibold tracking-[-0.03em]"
          >
            <Logo className="size-9" />
            Zilfu
          </Link>
          <p className="mt-4 max-w-xs leading-relaxed text-pretty text-slate">
            The social media scheduler that charges for accounts, not for people. Open source, from
            $19 a month.
          </p>
          <TrialButton size="sm" look="sky" className="mt-6" />
          <p className="mt-6 text-sm text-slate">
            Questions? A person answers at{" "}
            <a href="mailto:info@zilfu.app" className="font-medium text-ink hover:text-azure">
              info@zilfu.app
            </a>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
          <Column title="Product">
            {productPages.map((item) => {
              return (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              );
            })}
          </Column>
          <Column title="Networks">
            {networks.map((item) => {
              return (
                <li key={item.key}>
                  <Link to={item.to}>{item.name}</Link>
                </li>
              );
            })}
          </Column>
          <Column title="Resources">
            <li>
              <a href="/pricing">Pricing</a>
            </li>
            {[...audiencePages, ...resourcePages].map((item) => {
              return (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              );
            })}
            <li>
              <a href="/docs/api">API reference</a>
            </li>
            <li>
              <a href={repositoryUrl} target="_blank" rel="noopener">
                GitHub
              </a>
            </li>
          </Column>
          <Column title="Company">
            <li>
              <a href="https://status.zilfu.app/">Status</a>
            </li>
            <li>
              <Link to="/terms">Terms of service</Link>
            </li>
            <li>
              <Link to="/privacy">Privacy policy</Link>
            </li>
            <li>
              <button type="button" onClick={telemetry.openSettings}>
                Cookie settings
              </button>
            </li>
            <li>
              <a href="/images/photos/credits.txt">Photo credits</a>
            </li>
            <li>
              <a href="/sitemap.xml">Sitemap</a>
            </li>
            <li>
              <a href="/llms.txt">llms.txt</a>
            </li>
          </Column>
        </div>
      </div>
      <p className="mt-14 border-t border-line pt-6 text-sm text-slate">
        © {new Date().getFullYear()} Zilfu. Free software under the AGPL-3.0 license.
      </p>
    </footer>
  );
}
