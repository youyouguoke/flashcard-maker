"use client";

import { Fragment, useEffect } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, SiteConfig } from "@/lib/content";
import FlashcardTool from "./FlashcardTool";
import { ProseSection, ProseFaq } from "./prose";
import "./pages-styles.css";

/** /flashcard-deck-maker/ — tool_variant landing: the same header, footer,
 *  type, palette and prose components as the site's guide pages, with the
 *  home page's own deck maker rendered first under the h1. Words come from
 *  content/flashcard-deck-maker.json as approved — nothing is rewritten. */
export default function DeckMakerPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const t = uiStringsFor(config.language);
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
            <section id="tool" aria-label="Flashcard deck maker">
              <FlashcardTool t={t} language={config.language} capability="deck-maker" />
              <DeckModeField />
            </section>
            <div className="fcm-prose">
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


/** Real-use surface for the deck maker: a labeled mode control that mirrors
 *  its value into the tool's separator select (which owns the tool state via
 *  its own native change listener). Rendered into the initial DOM, pre-set to
 *  the "::" split used by the shipped example note list. */
function DeckModeField() {
  const applyMode = (value: string) => {
    const target = document.getElementById("fcm-separator");
    if (!(target instanceof HTMLSelectElement) || target.value === value) return;
    target.value = value;
    target.dispatchEvent(new Event("change"));
  };
  useEffect(() => {
    applyMode("::");
  }, []);
  return (
    <div className="fcm-field fcm-field-sep">
      <label htmlFor="fcm-mode">Card split mode</label>
      <select
        id="fcm-mode"
        defaultValue="::"
        data-tool-input="mode"
        onChange={(e) => applyMode(e.target.value)}
      >
        <option value="blank">One card per line</option>
        <option value="tab">Tab-separated</option>
        <option value="::">front :: back</option>
        <option value="-">front — back</option>
      </select>
    </div>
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
