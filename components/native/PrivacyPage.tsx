import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { LinkedText } from "./prose";
import { ProseSection, ProseFaq } from "./prose";
import "./pages-styles.css";

export default function PrivacyPage({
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
          </div>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
