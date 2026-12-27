import GuidePage from "./GuidePage";
import FlashcardTool from "./FlashcardTool";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import type { PageContent, SiteConfig } from "@/lib/content";

/** /flashcards-from-pdf/ — the PDF text-to-cards variant: the same home
 *  tool, introduced by the PDF copy-paste workflow around it. */
export default function FlashcardsFromPdfPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const t: UiStrings = uiStringsFor(config.language);
  return (
    <GuidePage
      content={content}
      config={config}
      closingTitle="Make your deck from your PDF"
      closingBody="Scroll back to the creator, paste in the text you copied from your PDF, and flip through the deck it makes — then, when you want the fronts and backs to land harder, the guide on [how to make flashcards](/how-to-make-flashcards/) shows the rules behind cards that stick."
      toolSlot={<FlashcardTool t={t} language={config.language} />}
    />
  );
}
