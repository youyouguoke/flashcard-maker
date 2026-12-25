import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { LinkedText, ProseSection, ProseFaq } from "./prose";
import "./pages-styles.css";

/* Guide page for /active-recall/. Same shell and prose kit as /pricing/:
   content only, free to read, no account. The primary CTA hands the reader
   straight to the Flashcard Maker on the homepage. */

const related = [
  { label: "Flashcard Maker", href: "/", note: "Paste your notes, flip and self-test, free in the browser." },
  { label: "Pricing", href: "/pricing/", note: "What is free today and what the paid tier adds." },
  { label: "Contact", href: "/contact/", note: "Questions about studying with the tool." },
];

export default function ActiveRecallPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const startCta = content.ctas.find((c) => c.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <header className="fcm-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? (
              <p className="fcm-lede">
                <LinkedText text={content.heroText} />
              </p>
            ) : null}
            {startCta ? (
              <div className="fcm-head-ctas">
                <a className="fcm-btn-primary" href={startCta.href}>
                  {startCta.label}
                </a>
              </div>
            ) : null}
          </header>

          {content.sections.map((s) => (
            <ProseSection key={s.id} s={s} />
          ))}

          {content.faq && content.faq.length > 0 ? (
            <ProseFaq faq={content.faq} title="Questions about active recall" />
          ) : null}

          <section id="related" className="fcm-prose-section">
            <h2>Related pages</h2>
            <div className="fcm-items">
              {related.map((r) => (
                <div key={r.href} className="fcm-item">
                  <h3>
                    <a href={r.href}>{r.label}</a>
                  </h3>
                  <p>{r.note}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
