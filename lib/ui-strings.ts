// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Header / footer
  menuOpen: "Open menu",
  menuClose: "Close menu",
  // Tool: inputs
  notesLabel: "Your notes",
  notesHint: "One card per line, or front::back on one line",
  separatorLabel: "Front / back separator",
  sepNone: "One card per line",
  sepTab: "Tab",
  sepColon: "Double colon (::)",
  sepDash: "Dash ( — or - )",
  // Primary action
  makeDeck: "Make my flashcards",
  pasteFirst: "Paste your notes first",
  // Result: deck
  deckHeading: "Your flashcard deck",
  deckNameLabel: "Deck name",
  defaultDeckName: "flashcards",
  cardCount: "{n} cards",
  cardFront: "Front",
  cardBack: "Back",
  deleteCard: "Delete this card",
  addCard: "Add a card",
  // Review
  reviewStart: "Review these cards",
  moreOptions: "More options",
  reviewStop: "Back to editing",
  flipCard: "Flip card",
  prevCard: "Previous card",
  nextCard: "Next card",
  reviewProgress: "Card {n} of {total}",
  // Export
  downloadTsv: "Download TSV (Anki)",
  downloadCsv: "Download CSV",
  printDeck: "Print deck",
  printError: "Printing failed. Try your browser's own print command.",
  // Library
  saveDeck: "Save to library",
  savedOk: "Deck saved in your browser.",
  libraryHeading: "Saved decks",
  loadDeck: "Load",
  removeDeck: "Remove",
  libraryEmpty: "Nothing saved yet. Decks stay in this browser only.",
  libraryFull: "Your library is full (20 decks). Remove one to save this deck.",
  deckLimit: "A deck holds up to 200 cards — lines past that were left out.",
  // Errors and states
  emptyError: "Paste your notes first — one card per line, or front::back on one line.",
  sampleButton: "Try a sample deck",
  sampleCredit: "Sample notes: world capitals, split on ::",
  startOver: "Start over",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
