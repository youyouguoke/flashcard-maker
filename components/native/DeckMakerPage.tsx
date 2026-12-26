import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import FlashcardTool from "./FlashcardTool";
import WorkedExample from "./WorkedExample";
import { ProseSection, ProseFaq, LinkedText } from "./prose";
import "./home-styles.css";
import "./pages-styles.css";

/** /flashcard-deck-maker/ — the deck-maker content page: the tool embedded
 *  under the h1 with one short hint, then the guide sections in order, with
 *  the live worked example under its own section and a FAQ at the end. */
export default function DeckMakerPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const t: UiStrings = uiStringsFor(config.language);
  const guideSections = content.sections.filter(
    (s) => s.id !== "tool" && s.id !== "closing" && s.id !== "faq",
  );
  const toolSection = content.sections.find((s) => s.id === "tool");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <article>
            <header className="fcm-page-head">
              <h1>{content.h1}</h1>
              {content.hint ? <p className="fcm-hint">{content.hint}</p> : null}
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
            {toolSection ? (
              <section id="tool" className="fcm-prose-section">
                <h2>{toolSection.title}</h2>
                {toolSection.body ? (
                  <p className="fcm-prose-body">
                    <LinkedText text={toolSection.body} />
                  </p>
                ) : null}
                <div id="deck-tool">
                  <FlashcardTool t={t} language={config.language} />
                </div>
              </section>
            ) : null}
            <div className="fcm-prose">
              {guideSections.map((s) => (
                <ProseSection key={s.id} s={s} />
              ))}
              <WorkedExample toolHref="#deck-tool" />
              {content.faq && content.faq.length > 0 ? (
                <ProseFaq faq={content.faq} title="Questions about making a deck" />
              ) : null}
            </div>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
