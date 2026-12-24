import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { ProseSection, ProseFaq, LinkedText } from "./prose";
import "./pages-styles.css";

export default function RefundPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const primary = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  const secondary = content.ctas.filter((c) => c !== primary);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <article>
          <header className="fcm-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="fcm-lede"><LinkedText text={content.heroText} /></p> : null}
            {primary ? (
              <div className="fcm-head-ctas">
                <a className="fcm-btn-primary" href={primary.href}>
                  {primary.label}
                </a>
                {secondary.map((c) => (
                  <a key={c.href} className="fcm-btn-secondary" href={c.href}>
                    {c.label}
                  </a>
                ))}
              </div>
            ) : null}
          </header>
          <div className="fcm-prose">
            {content.sections.map((s) => (
              <ProseSection key={s.id} s={s} />
            ))}
            {content.faq && content.faq.length > 0 ? (
              <ProseFaq faq={content.faq} title="Refund questions" />
            ) : null}
            <section className="fcm-prose-section fcm-closing">
              <h2>Cancelling or refunding?</h2>
              <p className="fcm-prose-body">
                <LinkedText text="Write through [the contact form](/contact/) — it reaches the owner directly, and every message gets a reply." />
              </p>
            </section>
          </div>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
