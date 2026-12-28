# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-28 · QA keeps finding: real-use-run:deck-maker: no tool surface [data-capability="deck-maker"] on /, in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_0a74e80b-dc3-infra-qa)
- 2026-12-25 · 设计阶段 render_draft 在本站不可用（站主暂停了 Cloudflare 浏览器费用），首页首屏只能以 self_check 过的 HTML 草稿交付，未实渲染。 — why: 2026-12-24 设计轮：render_draft 返回 owner_browser_unavailable:cloud_browser_held，按平台指示以 check_design 收尾。 (from run_f2cfd383-297-design)

## Lessons
- 2026-12-24 · check_design 的 components finding：组件规格（primary/secondary/not-ready 按钮、upload area、text input、select、slider）必须写在 prose 正文里（英文原词点名），写进 design_system.components 或顶层 components 都不被认。 — why: 本站 Flashcard Maker 设计阶段为此消耗了多轮 check；prose 一次通过。 (from run_a866461a-586-design)
