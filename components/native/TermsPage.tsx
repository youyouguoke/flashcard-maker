import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { LinkedText } from "./prose";
import { ProseSection, ProseFaq } from "./prose";
import "./pages-styles.css";

export default function TermsPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <article>
          <header className="fcm-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="fcm-lede"><LinkedText text={content.heroText} /></p> : null}
          </header>
          <div className="fcm-prose">
            {content.sections.map((s) => (
              <ProseSection key={s.id} s={s} />
            ))}
            {content.faq && content.faq.length > 0 ? (
              <ProseFaq faq={content.faq} title="Questions about these terms" />
            ) : null}
          </div>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
