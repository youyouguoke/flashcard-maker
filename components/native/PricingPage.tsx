import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, PageSection, SiteConfig } from "@/lib/content";
import { LinkedText, ProseSection, ProseFaq } from "./prose";
import "./pages-styles.css";

/* Sales are paused (publicSalesAllowed: false in the site config), so the
   page shows the plans and their real prices with no checkout button. When
   selling resumes, each paid card gets its checkout link here. */
function PlanCard({ title, body, featured }: { title: string; body: string; featured?: boolean }) {
  const dash = title.indexOf("—");
  const name = dash > 0 ? title.slice(0, dash).trim() : title;
  const price = dash > 0 ? title.slice(dash + 1).trim() : "";
  return (
    <div className="fcm-plan" data-plan={name.toLowerCase().startsWith("plus") ? "plus" : "free"}>
      <p className="fcm-plan-name">{name}</p>
      {price ? <p className="fcm-plan-price">{price}</p> : null}
      <p>
        <LinkedText text={body} />
      </p>
      {featured ? <p className="fcm-plan-flag">For exam season</p> : null}
    </div>
  );
}

function formatDay(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function UpdatedMarker({ table }: { table?: { lastCheckedAt?: string } }) {
  if (!table?.lastCheckedAt) return null;
  return (
    <p className="fcm-checked">
      Prices last checked{" "}
      <time dateTime={table.lastCheckedAt}>{formatDay(table.lastCheckedAt)}</time>.
    </p>
  );
}

function ComparisonTable({ s }: { s: PageSection }) {
  if (!s.table) return null;
  return (
    <div className="ss-scroll">
      <table className="fcm-table">
        {s.table.caption ? <caption>{s.table.caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">What changes</th>
            {s.table.columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {s.table.rows.map((r) => (
            <tr key={r.recordKey ?? r.cells[0]}>
              <th scope="row">{r.cells[0]}</th>
              {r.cells.slice(1).map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PricingPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const plans = content.sections.find((s) => s.id === "plans");
  const comparison = content.sections.find((s) => s.id === "comparison");
  const other = content.sections.filter(
    (s) => s.id !== "plans" && s.id !== "comparison" && s.id !== "faq"
  );
  const faqIntro = content.sections.find((s) => s.id === "faq")?.body;
  const startCta = content.ctas.find((c) => !("action" in c && c.action === "checkout"));

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <header className="fcm-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="fcm-lede"><LinkedText text={content.heroText} /></p> : null}
            {startCta ? (
              <div className="fcm-head-ctas">
                <a className="fcm-btn-secondary" href={startCta.href}>
                  {startCta.label}
                </a>
              </div>
            ) : null}
          </header>

          {plans ? (
            <section id="plans" className="fcm-prose-section">
              <h2>{plans.title}</h2>
              <p className="fcm-prose-body">
                <LinkedText text={plans.body} />
              </p>
              <div className="fcm-plans">
                {(plans.items ?? []).map((it, i) => (
                  <PlanCard key={it.title} title={it.title} body={it.body} featured={i === 1} />
                ))}
              </div>
              {plans.table ? <ComparisonTable s={plans} /> : null}
              <UpdatedMarker table={plans.table ?? undefined} />
            </section>
          ) : null}

          {comparison ? (
            <section id="comparison" className="fcm-prose-section">
              <h2>{comparison.title}</h2>
              <p className="fcm-prose-body">
                <LinkedText text={comparison.body} />
              </p>
              <ComparisonTable s={comparison} />
              <UpdatedMarker table={comparison.table ?? undefined} />
            </section>
          ) : null}

          {other.map((s) => (
            <ProseSection key={s.id} s={s} />
          ))}

          {content.faq && content.faq.length > 0 ? (
            <ProseFaq faq={content.faq} title="Billing questions" intro={faqIntro} />
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
