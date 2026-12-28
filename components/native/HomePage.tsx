import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import type { PageContent, SiteConfig } from "@/lib/content";
import FlashcardTool from "./FlashcardTool";
import WorkedExample from "./WorkedExample";
import "./home-styles.css";

/** Static export: evaluated once at build time — the day this version was built. */
const LAST_UPDATED = new Date().toISOString().slice(0, 10);

/** Inline copy carries [label](href) links; render them as real anchors. */
function LinkedText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return <span key={i}>{part}</span>;
        return (
          <a key={i} href={m[2]}>
            {m[1]}
          </a>
        );
      })}
    </>
  );
}

export default function HomePage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const t: UiStrings = uiStringsFor(config.language);
  const toolSection = content.sections.find((s) => s.id === "tool");
  const after = content.sections.filter((s) => s.id !== "tool");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <h1 className="home-h1">{content.h1}</h1>
          {content.hint ? <p className="home-hint">{content.hint}</p> : null}
          <p className="home-updated">
            Last updated: <time dateTime={LAST_UPDATED}>{LAST_UPDATED}</time>
          </p>
          <section id="tool" aria-label={toolSection?.title}>
            <FlashcardTool t={t} language={config.language} capability="deck-maker" />
          </section>

          {after.map((s) => (
            <section key={s.id} id={s.id} className="home-section">
              <h2>{s.title}</h2>
              {s.id === "worked-example" ? (
                <>
                  <p className="home-body">
                    <LinkedText text={s.body} />
                  </p>
                  <img
                    className="home-media"
                    src="/images/flashcards-desk.png"
                    alt="A printed deck of study flashcards spread out on a desk beside open revision notes"
                    width={1440}
                    height={960}
                    loading="lazy"
                  />
                  <WorkedExample />
                </>
              ) : "steps" in s && s.steps ? (
                <>
                  <p className="home-body">
                    <LinkedText text={s.body} />
                  </p>
                  <ol className="home-steps">
                    {s.steps.map((st) => (
                      <li key={st.title}>
                        <h3>{st.title}</h3>
                        <p><LinkedText text={st.body} /></p>
                      </li>
                    ))}
                  </ol>
                  {s.id === "how-it-works" ? (
                    <figure className="home-flow">
                      <figcaption>One note line becomes one card you can flip</figcaption>
                      <div className="home-flow-row">
                        <code className="home-flow-note">Tokyo::capital of Japan</code>
                        <span className="home-flow-arrow" aria-hidden="true">→</span>
                        <div className="home-flow-card">
                          <span className="home-flow-front">Tokyo</span>
                          <span className="home-flow-back">capital of Japan</span>
                        </div>
                      </div>
                    </figure>
                  ) : null}
                </>
              ) : "items" in s && s.items ? (
                <>
                  <p className="home-body">
                    <LinkedText text={s.body} />
                  </p>
                  <div className="home-items">
                    {s.items.map((it) => (
                      <div key={it.title} className="home-item">
                        <h3>{it.title}</h3>
                        <p><LinkedText text={it.body} /></p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="home-body">
                  <LinkedText text={s.body} />
                </p>
              )}
            </section>
          ))}

          <section id="faq" className="home-section">
            <h2>Questions about making flashcards</h2>
            <dl className="home-faq">
              {(content.faq ?? []).map((f) => (
                <div key={f.question}>
                  <dt>{f.question}</dt>
                  <dd>
                    <LinkedText text={f.answer} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="home-section home-closing">
            <h2>Ready to turn notes into cards?</h2>
            <p className="home-body">
              Paste them into the maker's <strong>Your notes</strong> box above —{" "}
              <a href="#tool">Paste your notes first</a>, then{" "}
              <strong>Make my flashcards</strong> turns them into the deck.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
