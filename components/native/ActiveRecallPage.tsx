import GuidePage from "./GuidePage";

/** /active-recall/ — the active recall guide, ending on the tool's verb. */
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
    />
  );
}
