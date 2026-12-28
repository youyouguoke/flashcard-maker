import { Fragment } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { ProseSection, ProseFaq, LinkedText } from "./prose";
import "./pages-styles.css";

/** Shared composition for the site's guide pages (active recall, how to make
 *  flashcards): h1 + lede, the guide's sections in order, FAQ, and a closing
 *  that ends on the tool's own verb with a link back to the maker. */
export default function GuidePage({
  content,
  config,
  closingTitle,
  closingBody,
  workedExample,
  relatedLinks,
}: {
  content: PageContent;
  config: SiteConfig;
  closingTitle: string;
  closingBody: string;
  /** An interactive worked example rendered straight under the guide's
   *  worked-example section, if the content declares one. */
  workedExample?: React.ReactNode;
  /** A related-pages line rendered after the closing section. */
  relatedLinks?: React.ReactNode;
}) {
  const guideSections = content.sections.filter(
    (s) => s.id !== "closing" && s.id !== "faq",
  );
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <article>
            <header className="fcm-page-head">
              <h1>{content.h1}</h1>
              {content.heroText ? (
                <p className="fcm-lede">
                  <LinkedText text={content.heroText} />
                </p>
              ) : null}
              <div className="fcm-head-ctas">
                {content.ctas.map((c) => (
                  <a
                    key={c.href}
                    className={c.primary ? "fcm-btn-primary" : "fcm-btn-secondary"}
                    href={c.href}
                  >
                    {c.label}
                  </a>
                ))}
              </div>
            </header>
            <div className="fcm-prose">
              {guideSections.map((s) => (
                <Fragment key={s.id}>
                  <ProseSection s={s} />
                  {s.id === "worked-example" && workedExample ? workedExample : null}
                </Fragment>
              ))}
              {content.faq && content.faq.length > 0 ? (
                <ProseFaq faq={content.faq} title="Questions readers ask" />
              ) : null}
              <section id="closing" className="fcm-prose-section fcm-closing">
                <h2>{closingTitle}</h2>
                <p className="fcm-prose-body">
                  <LinkedText text={closingBody} />
                </p>
              </section>
              {relatedLinks ? (
                <p className="fcm-prose-body">{relatedLinks}</p>
              ) : null}
            </div>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
