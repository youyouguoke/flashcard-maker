import GuidePage from "./GuidePage";

/** /how-to-make-flashcards/ — the how-to guide, ending on the tool's verb. */
export default function HowToMakeFlashcardsPage({
  content,
  config,
}: {
  content: import("@/lib/content").PageContent;
  config: import("@/lib/content").SiteConfig;
}) {
  return (
    <GuidePage
      content={content}
      config={config}
      closingTitle="Make your first deck now"
      closingBody="Take the notes from your last class or chapter, paste them into the free maker, and check the drafted cards against the five rules above — merge what belongs together, sharpen any front that is not a question, and add a hook to the facts you keep missing. Making the deck takes minutes; review it tomorrow, and the recall starts working the way it is supposed to."
      relatedLinks={
        <>
          Related: <a href="/flashcard-deck-maker/">Flashcard deck maker</a> —
          turn a whole list of notes into one editable, printable deck.
        </>
      }
    />
  );
}
