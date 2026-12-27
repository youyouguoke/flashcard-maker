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
      related={
        <p className="fcm-prose-body">
          Already holding your study material as a PDF? Skip the retyping: the{" "}
          <a href="/flashcards-from-pdf/">flashcard creator from PDF</a> turns the
          text you copy out of a chapter or slide deck into the same editable,
          printable deck.
        </p>
      }
      closingTitle="Make your first deck now"
      closingBody="Take the notes from your last class or chapter, paste them into the free maker, and check the drafted cards against the five rules above — merge what belongs together, sharpen any front that is not a question, and add a hook to the facts you keep missing. Making the deck takes minutes; review it tomorrow, and the recall starts working the way it is supposed to."
    />
  );
}
