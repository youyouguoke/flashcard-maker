import GuidePage from "./GuidePage";
import RecallExample from "./RecallExample";
import "./home-styles.css";

/** /active-recall/ — the active recall study method guide, ending on the tool's verb. */
export default function ActiveRecallPage({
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
      closingTitle="Try it on your own notes"
      closingBody="The research only pays off when it runs on your own material. Open the tool, paste a page of notes, and flip through the deck it makes."
      workedExample={<RecallExample toolHref="/#tool" />}
      relatedLinks={
        <>
          Related: <a href="/flashcard-deck-maker/">Flashcard deck maker</a> —
          turn a whole list of notes into one editable, printable deck.
        </>
      }
    />
  );
}
