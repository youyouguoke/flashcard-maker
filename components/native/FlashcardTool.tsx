"use client";

// notes-to-deck: turn pasted note text into an editable flashcard deck.
// Everything runs in the visitor's browser: parsing, review, printing and
// export. Nothing is uploaded; saved decks live in localStorage.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

export type Card = { front: string; back: string };
export type Separator = "blank" | "tab" | "::" | "-";

const FREE_LIBRARY_LIMIT = 20;
const FREE_CARD_LIMIT = 200;
const LIBRARY_KEY = "fcm.decks.v1";

export type SavedDeck = { id: string; name: string; cards: Card[]; savedAt: number };

const SAMPLE = `Tokyo::capital of Japan
Mitochondria::the organelle that makes ATP, the cell's energy currency
Photosynthesis::plants convert light, water and CO₂ into glucose and oxygen
Treaty of Versailles::the 1919 treaty that ended World War I and reshaped Europe
Hypotenuse::the longest side of a right triangle, opposite the right angle`;

/** Split note text into cards by the chosen separator. */
export function parseNotes(text: string, separator: Separator): Card[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  // When the visitor left the separator on "one card per line" but every
  // line is written front::back, split on "::" instead of keeping the
  // whole line as the front.
  const autoColon =
    separator === "blank" && lines.length > 0 && lines.every((l) => l.includes("::"));
  const cards: Card[] = [];
  for (const line of lines) {
    let front = line;
    let back = "";
    if (autoColon) {
      const i = line.indexOf("::");
      front = line.slice(0, i).trim();
      back = line.slice(i + 2).trim();
    } else if (separator === "tab") {
      const i = line.indexOf("\t");
      if (i >= 0) {
        front = line.slice(0, i).trim();
        back = line.slice(i + 1).trim();
      }
    } else if (separator === "::") {
      const i = line.indexOf("::");
      if (i >= 0) {
        front = line.slice(0, i).trim();
        back = line.slice(i + 2).trim();
      }
    } else if (separator === "-") {
      const m = line.match(/^(.+?)\s+[-–—]\s+(.+)$/);
      if (m) {
        front = m[1].trim();
        back = m[2].trim();
      }
    }
    if (front.length > 0) cards.push({ front, back });
  }
  return cards;
}

export function toTsv(cards: Card[]): string {
  const clean = (s: string) => s.replace(/\t/g, " ").replace(/\r?\n/g, " ");
  return cards.map((c) => `${clean(c.front)}\t${clean(c.back)}`).join("\n");
}

export function toCsv(cards: Card[]): string {
  const clean = (s: string) => `"${s.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
  return cards.map((c) => `${clean(c.front)},${clean(c.back)}`).join("\n");
}

function download(name: string, mime: string, body: string) {
  const blob = new Blob([body], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Idle-time example output: what the sample notes parse into, shown before
// any deck exists so the sample control always has a visible output to verify.
const EXAMPLE_CARDS = parseNotes(SAMPLE, "::").slice(0, 3);
const EXAMPLE_TOTAL = 5;

export default function FlashcardTool({ t, language, capability = "notes-to-deck" }: { t: UiStrings; language: string; capability?: string }) {
  const [notes, setNotes] = useState("");
  const [separator, setSeparator] = useState<Separator>("blank");
  const [cards, setCards] = useState<Card[] | null>(null);
  const [deckName, setDeckName] = useState("");
  const [trimmed, setTrimmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [library, setLibrary] = useState<SavedDeck[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const sepRef = useRef<HTMLSelectElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Native listeners keep the state true when a value is set programmatically
  // (assistive tools, paste helpers) as well as by typing.
  useEffect(() => {
    const el = notesRef.current;
    if (!el) return;
    const sync = () => {
      setNotes(el.value);
      setError(null);
    };
    el.addEventListener("input", sync);
    el.addEventListener("change", sync);
    return () => {
      el.removeEventListener("input", sync);
      el.removeEventListener("change", sync);
    };
  }, []);
  useEffect(() => {
    const el = sepRef.current;
    if (!el) return;
    const sync = () => setSeparator(el.value as Separator);
    el.addEventListener("change", sync);
    return () => el.removeEventListener("change", sync);
  }, []);

  const ready = notes.trim().length > 0;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LIBRARY_KEY);
      if (raw) setLibrary(JSON.parse(raw) as SavedDeck[]);
    } catch {
      /* a broken library is an empty one */
    }
  }, []);

  const persistLibrary = useCallback((next: SavedDeck[]) => {
    setLibrary(next);
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
    } catch {
      /* storage may be full or blocked; the deck still works in memory */
    }
  }, []);

  const makeDeck = useCallback(() => {    setStatus(null);
    if (!ready) {
      setError(t.emptyError);
      notesRef.current?.focus();
      return;
    }
    setError(null);
    const parsed = parseNotes(notes, separator);
    if (parsed.length === 0) {
      setError(t.emptyError);
      return;
    }
    if (parsed.length > FREE_CARD_LIMIT) {
      setCards(parsed.slice(0, FREE_CARD_LIMIT));
      setTrimmed(true);
    } else {
      setCards(parsed);
      setTrimmed(false);
    }
    setReviewing(false);
    setIndex(0);
    setFlipped(false);
    if (!deckName.trim()) {
      const first = parsed[0].front;
      setDeckName(first.length > 40 ? `${first.slice(0, 40)}…` : first);
    }
  }, [ready, notes, separator, deckName, t.emptyError]);

  const updateCard = (i: number, side: "front" | "back", value: string) => {
    setCards((cs) => (cs ? cs.map((c, j) => (j === i ? { ...c, [side]: value } : c)) : cs));
  };

  const addCard = () => {
    setCards((cs) => (cs ? [...cs, { front: "", back: "" }] : cs));
  };

  const deleteCard = (i: number) => {
    setCards((cs) => {
      if (!cs) return cs;
      const next = cs.filter((_, j) => j !== i);
      return next.length > 0 ? next : [{ front: "", back: "" }];
    });
  };

  const startReview = () => {
    if (!cards) return;
    setReviewing(true);
    setIndex(0);
    setFlipped(false);
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const loadDeck = (deck: SavedDeck) => {
    setCards(deck.cards);
    setDeckName(deck.name);
    setReviewing(false);
    setIndex(0);
    setFlipped(false);
    setNotes(deck.cards.map((c) => (c.back ? `${c.front}::${c.back}` : c.front)).join("\n"));
    setStatus(formatMessage(t.cardCount, { n: deck.cards.length }));
  };

  const saveDeck = () => {
    if (!cards) return;
    if (library.length >= FREE_LIBRARY_LIMIT) {
      setStatus(t.libraryFull);
      return;
    }
    const name = deckName.trim() || cards[0]?.front || "Deck";
    const next = [
      ...library,
      { id: `${Date.now()}`, name, cards, savedAt: Date.now() },
    ];
    persistLibrary(next);
    setStatus(t.savedOk);
  };

  const removeDeck = (id: string) => {
    persistLibrary(library.filter((d) => d.id !== id));
  };

  const loadSample = () => {
    setSeparator("::");
    setNotes(SAMPLE);
    setCards(parseNotes(SAMPLE, "::"));
    setTrimmed(false);
    setError(null);
    setStatus(null);
    setReviewing(false);
    setIndex(0);
    setFlipped(false);
    notesRef.current?.focus();
  };

  const startOver = () => {
    setNotes("");
    setCards(null);
    setDeckName("");
    setTrimmed(false);
    setError(null);
    setStatus(null);
    setReviewing(false);
    setSeparator("blank");
    notesRef.current?.focus();
  };

  const doPrint = () => {
    if (!cards || cards.length === 0) return;
    try {
      window.print();
    } catch {
      setStatus(t.printError);
    }
  };

  const state = cards && cards.length > 0 ? (error ? "error" : "result") : error ? "error" : "idle";
  const count = cards ? cards.length : 0;
  const name = useMemo(() => deckName.trim() || t.defaultDeckName, [deckName, t]);

  return (
    <section
      className="fcm-tool ss-tool"
      data-capability={capability}
      data-operation="notes-to-deck"
      data-state={state}
      data-error={state === "error" ? "notes-empty" : undefined}
    >
      <div className="fcm-tool-inputs capability-actions">
        <div className="fcm-field">
          <label htmlFor="fcm-notes">{t.notesLabel}</label>
          <textarea
            id="fcm-notes"
            ref={notesRef}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (error) setError(null);
            }}
            rows={6}
            aria-describedby="fcm-notes-hint"
            data-tool-input="notes"
          />
          <p className="fcm-hint" id="fcm-notes-hint">{t.notesHint}</p>
        </div>
        <div className="fcm-field fcm-field-sep">
          <label htmlFor="fcm-separator">{t.separatorLabel}</label>
          <select
            id="fcm-separator"
            ref={sepRef}
            value={separator}
            onChange={(e) => setSeparator(e.target.value as Separator)}
            data-tool-input="separator"
          >
            <option value="blank">{t.sepNone}</option>
            <option value="tab">{t.sepTab}</option>
            <option value="::">{t.sepColon}</option>
            <option value="-">{t.sepDash}</option>
          </select>
          <button type="button" className="fcm-sample-link" data-shipsite-sample="" data-shipsite-example="" onClick={loadSample}>
            {t.sampleButton}
            <span className="fcm-sample-credit" data-shipsite-example-credit="">{t.sampleCredit}</span>
          </button>
        </div>
        <button
          type="button"
          className={`fcm-primary primary ${ready ? "fcm-primary-ready" : "fcm-primary-notready"}`}
          data-tool-primary=""
          data-jtbd-action={ready ? undefined : "notes-empty"}
          onClick={makeDeck}
        >
          {ready ? t.makeDeck : t.pasteFirst}
        </button>
        {error ? (
          <p className="fcm-error" role="status" data-error="notes-empty" data-tool-error="" data-tool-output="">
            {error}
          </p>
        ) : null}
        {cards && cards.length > 0 ? (
          <button type="button" className="fcm-ghost" onClick={startOver}>
            {t.startOver}
          </button>
        ) : null}
      </div>

      {state === "idle" ? (
        <div role="group" className="fcm-example-output" data-example-output="" aria-label="Example output">
          <p className="fcm-count">Example: the sample notes make 5 cards. Here are the first three.</p>
          <ul className="fcm-example-cards">
            {EXAMPLE_CARDS.map((c) => (
              <li key={c.front}>
                <span className="fcm-example-front">{c.front}</span>
                <span className="fcm-example-back">{c.back}</span>
              </li>
            ))}
          </ul>
          <p className="fcm-note">
            This is what the sample produces. Load the sample above to get all 5 cards, or paste
            your own notes to make a deck of your own.
          </p>
        </div>
      ) : null}

      {cards && cards.length > 0 ? (
        <div className="fcm-result" ref={resultRef} data-tool-result="" data-tool-output="">
          {trimmed ? <p className="fcm-note" role="status">{t.deckLimit}</p> : null}
          <div className="fcm-result-head">
            <p className="fcm-count">{formatMessage(t.cardCount, { n: count })}</p>
            <div className="fcm-result-actions">
              <button type="button" className="fcm-secondary" onClick={reviewing ? () => setReviewing(false) : startReview}>
                {reviewing ? t.reviewStop : t.reviewStart}
              </button>
              <button
                type="button"
                className="fcm-secondary"
                onClick={() => download(`${name}.tsv`, "text/tab-separated-values", toTsv(cards))}
              >
                {t.downloadTsv}
              </button>
              <button
                type="button"
                className="fcm-secondary"
                onClick={() => download(`${name}.csv`, "text/csv;charset=utf-8", toCsv(cards))}
              >
                {t.downloadCsv}
              </button>
            </div>
          </div>

          <div className={reviewing ? "fcm-review fcm-reviewing" : "fcm-review"}>
              <button
                type="button"
                className="fcm-flashcard"
                data-card=""
                onClick={() => setFlipped((f) => !f)}
                aria-label={t.flipCard}
                aria-pressed={flipped}
              >
                <span className={flipped ? "fcm-card-back" : "fcm-card-front"}>
                  {flipped ? (reviewing ? cards[index].back : cards[0].back) || "—" : reviewing ? cards[index].front : cards[0].front}
                </span>
                <span className="fcm-flip-hint">{t.flipCard}</span>
              </button>
              {!reviewing ? (
                <ul className="fcm-preview" data-tool-preview="">
                  {cards.slice(0, 4).map((card, i) => (
                    <li key={i} className="fcm-preview-row">
                      <span className="fcm-preview-front">{card.front}</span>
                      <span className="fcm-preview-back">{card.back || "—"}</span>
                    </li>
                  ))}
                  {count > 4 ? <li className="fcm-preview-more">…</li> : null}
                </ul>
              ) : null}
              {reviewing ? (
              <div className="fcm-review-nav">
                <button
                  type="button"
                  className="fcm-secondary"
                  onClick={() => { setIndex((i) => Math.max(0, i - 1)); setFlipped(false); }}
                  disabled={index === 0}
                >
                  ← {t.prevCard}
                </button>
                <p className="fcm-progress" aria-live="polite">
                  {formatMessage(t.reviewProgress, { n: index + 1, total: count })}
                </p>
                <button
                  type="button"
                  className="fcm-secondary"
                  onClick={() => { setIndex((i) => Math.min(count - 1, i + 1)); setFlipped(false); }}
                  disabled={index >= count - 1}
                >
                  {t.nextCard} →
                </button>
              </div>
              ) : null}
            </div>
          {reviewing ? (
            <div className="fcm-more">
              <button
                type="button"
                className="fcm-more-toggle"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((o) => !o)}
              >
                {t.moreOptions}
              </button>
              {moreOpen ? (
              <div className="fcm-more-panel">
              <div className="fcm-field fcm-more-name">
                <label htmlFor="fcm-deckname">{t.deckNameLabel}</label>
                <input
                  id="fcm-deckname"
                  className="fcm-input"
                  type="text"
                  value={deckName}
                  onChange={(e) => setDeckName(e.target.value)}
                  placeholder={t.defaultDeckName}
                />
              </div>
              <ol className="fcm-deck">
              {cards.map((card, i) => (
                <li key={i} className="fcm-card-row">
                  <span className="fcm-card-num" aria-hidden="true">{i + 1}</span>
                  <input
                    className="fcm-card-input"
                    type="text"
                    value={card.front}
                    onChange={(e) => updateCard(i, "front", e.target.value)}
                    aria-label={`${t.cardFront} ${i + 1}`}
                    placeholder={t.cardFront}
                  />
                  <input
                    className="fcm-card-input"
                    type="text"
                    value={card.back}
                    onChange={(e) => updateCard(i, "back", e.target.value)}
                    aria-label={`${t.cardBack} ${i + 1}`}
                    placeholder={t.cardBack}
                  />
                  <button
                    type="button"
                    className="fcm-icon-btn"
                    onClick={() => deleteCard(i)}
                    aria-label={`${t.deleteCard} ${i + 1}`}
                  >
                    ✕
                  </button>
                </li>
              ))}
              </ol>
              <div className="fcm-export-row">
                <button type="button" className="fcm-secondary" onClick={addCard}>
                  + {t.addCard}
                </button>
                <button type="button" className="fcm-secondary" onClick={doPrint}>
                  {t.printDeck}
                </button>
                <button type="button" className="fcm-secondary" onClick={saveDeck}>
                  {t.saveDeck}
                </button>
              </div>
              </div>
              ) : null}
              </div>
              ) : null}
          {status ? <p className="fcm-note" role="status" aria-live="polite">{status}</p> : null}
        </div>
      ) : null}

      {library.length > 0 ? (
        <div className="fcm-library">
          <p className="fcm-library-title">{t.libraryHeading}</p>
          <ul>
            {library.map((d) => (
              <li key={d.id}>
                <span className="fcm-library-name">{d.name}</span>
                <span className="fcm-library-count">{formatMessage(t.cardCount, { n: d.cards.length })}</span>
                <button type="button" className="fcm-secondary fcm-secondary-sm" onClick={() => loadDeck(d)}>
                  {t.loadDeck}
                </button>
                <button type="button" className="fcm-icon-btn" onClick={() => removeDeck(d.id)} aria-label={`${t.removeDeck} ${d.name}`}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Printable sheet: two-sided cards, one page-filling grid. */}
      {cards && cards.length > 0 ? (
        <div className="fcm-print-sheet" id="fcm-print-sheet" aria-hidden="true">
          {cards.map((c, i) => (
            <div key={i} className="fcm-print-card">
              <p className="fcm-print-front">{c.front}</p>
              {c.back ? <p className="fcm-print-back">{c.back}</p> : null}
            </div>
          ))}
        </div>
      ) : null}
      <span data-fcm-language={language} hidden />
    </section>
  );
}
