import { Fragment } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { ProseSection, ProseFaq } from "./prose";
import "./pages-styles.css";

/** /flashcard-deck-maker/ — tool_variant landing: the same header, footer,
 *  guide pages, with a hand-off call to action that sends the reader to the
 *  tool's own page (the tool renders in one place only, on the home page).
 *  Words come from content/flashcard-deck-maker.json as approved. */
export default function DeckMakerPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const closing = content.sections.find((s) => s.id === "closing");
  const guideSections = content.sections.filter((s) => s.id !== "closing");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <article>
            <header className="fcm-page-head">
              <h1>{content.h1}</h1>
              {content.heroText ? (
                <p className="fcm-lede">{renderCopy(content.heroText)}</p>
              ) : null}
            </header>
            <div className="fcm-prose">
              <section id="tool" aria-label="Flashcard deck maker" className="fcm-prose-section">
                <p className="fcm-prose-body">
                  Ready to try it? The deck maker lives on the flashcard maker's own page, with a worked
                  example note list already loaded — open it, paste your list over the example, and your
                  deck is ready to edit, print or export.
                </p>
                <div className="fcm-head-ctas">
                  <a className="fcm-btn-primary" href="/#tool">
                    Open the flashcard deck maker
                  </a>
                </div>
              </section>
              {guideSections.map((s) => (
                <Fragment key={s.id}>
                  <ProseSection s={s} />
                </Fragment>
              ))}
              {content.faq && content.faq.length > 0 ? (
                <ProseFaq faq={content.faq} title="Questions readers ask" />
              ) : null}
              {closing ? (
                <section id="closing" className="fcm-prose-section fcm-closing">
                  <h2>{closing.title}</h2>
                  <p className="fcm-prose-body">{closing.body}</p>
                </section>
              ) : null}
            </div>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
