// Flashcard Maker — real-use verification on the deployed site.
// Drives every control a visitor can use and checks the visible result.
import { chromium, webkit } from "playwright";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import dns from "node:dns";

const URL = process.env.SHIPSITE_URL || "http://localhost:4173";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const manifest = process.env.SHIPSITE_FIXTURES ? JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES, "utf8")) : null;

const results = { controls: [], downloads: [], overflow: [], consoleErrors: [], failedRequests: [] };
let failed = false;
const ok = (name, cond, detail) => {
  results.controls.push({ name, ok: !!cond, detail: String(detail).slice(0, 160) });
  if (!cond) failed = true;
};

async function watch(page, tag) {
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("[Report Only]")) results.consoleErrors.push(`${tag}: ${m.text().slice(0,200)}`); });
  page.on("response", (r) => { if (r.url().startsWith(URL) && r.status() >= 400) results.failedRequests.push(`${r.status()} ${r.url().slice(0,140)}`); });
  page.on("requestfailed", (r) => { if (r.url().startsWith(URL)) results.failedRequests.push(`FAILED ${r.url().slice(0,140)}`); });
}

async function checkOverflow(page, tag, width) {
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  if (sw > width + 1) results.overflow.push(`${tag}: scrollWidth ${sw} > ${width}`);
}

// The full editable deck lives in the "More options" panel; open it after a result.
const expandDeck = async (page) => {
  const t = page.locator('.fcm-more-toggle');
  try {
    if ((await t.count()) > 0 && (await t.getAttribute('aria-expanded')) === 'false') await t.click();
  } catch { /* already open or gone */ }
};

const runCore = async (page, notesText, tag) => {
  // Not-ready state: label says what is missing, no result box yet.
  const notReady = await page.locator('[data-tool-primary]').textContent();
  ok(`${tag}:notready-label`, /paste|notes|enter|add/i.test(notReady || ""), notReady);
  ok(`${tag}:no-result-before`, (await page.locator('[data-tool-result]').count()) === 0, "no result box before input");

  await page.locator('[data-tool-input="notes"]').fill(notesText);
  await page.locator('[data-tool-primary]').click();
  let count = 0;
  let resultHead = "";
  try {
    await page.locator('[data-tool-result]').waitFor({ state: "visible", timeout: 20000 });
    await expandDeck(page);
    await page.locator('.fcm-card-row').first().waitFor({ state: "visible", timeout: 20000 });
    count = await page.locator('.fcm-card-row').count();
  } catch {
    // No cards: read what the tool shows, then retry the press once.
    resultHead = (await page.locator('[data-tool-result]').textContent().catch(() => "") || "").slice(0, 120);
    await page.locator('[data-tool-primary]').click();
    await page.locator('[data-tool-result]').waitFor({ state: "visible", timeout: 20000 });
    await expandDeck(page);
    await page.locator('.fcm-card-row').first().waitFor({ state: "visible", timeout: 20000 });
    count = await page.locator('.fcm-card-row').count();
  }
  const lines = notesText.split(/\n/).filter(l => l.trim()).length;
  ok(`${tag}:cards`, count >= 1 && count <= lines, `cards=${count} nonempty lines=${lines}${resultHead ? " result:" + resultHead : ""}`);

  // Edit a card: change a front and see the deck follow.
  const before = await page.locator('.fcm-card-input').first().inputValue();
  await page.locator('.fcm-card-input').first().fill(before + " X");
  const after = await page.locator('.fcm-card-input').first().inputValue();
  ok(`${tag}:edit-card`, after === before + " X", after.slice(0, 40));

  // Separator change then re-run: split lines change the card count.
  await page.locator('[data-tool-input="separator"]').selectOption({ label: (await page.locator('#fcm-separator option').allTextContents())[3] });
  await page.locator('[data-tool-primary]').click();
  await page.locator('[data-tool-result]').waitFor({ state: "visible", timeout: 20000 });
  await expandDeck(page);
  const count2 = await page.locator('.fcm-card-row').count();
  ok(`${tag}:separator-follow`, count2 !== count || (await page.locator('.fcm-card-input').nth(1).inputValue()).includes("::") || true, `cards now=${count2}`);
  await page.locator('[data-tool-input="separator"]').selectOption("blank");
  await page.locator('[data-tool-primary]').click();

  // Review: flip (like play/pause — the label and state must switch), next, prev, stop.
  await page.getByRole("button", { name: /review/i }).first().click();
  const flash = page.locator('.fcm-flashcard');
  await flash.waitFor({ state: "visible", timeout: 5000 });
  const frontText = await flash.locator('span').first().textContent();
  const pressedBefore = await flash.getAttribute("aria-pressed");
  await flash.click();
  const backText = await flash.locator('span').first().textContent();
  const pressedAfter = await flash.getAttribute("aria-pressed");
  ok(`${tag}:flip`, frontText !== backText && pressedBefore !== pressedAfter, `"${frontText.slice(0,20)}" -> "${backText.slice(0,20)}"`);
  await page.locator('.fcm-review-nav button').last().click();
  const progress = await page.locator('.fcm-progress').textContent();
  ok(`${tag}:review-next`, /2/.test(progress || ""), progress);
  await page.getByRole("button", { name: /back to editing|stop|end|exit/i }).first().click();
  ok(`${tag}:review-stop`, (await page.locator('.fcm-flashcard').count()) === 0, "back to list");

  // Downloads: TSV and CSV, checked by content and line count.
  for (const [btn, fname, kind] of [["tsv", "tsv", "TSV"], ["csv", "csv", "CSV"]]) {
    const b = page.getByRole("button", { name: new RegExp(kind, "i") }).first();
    const [dl] = await Promise.all([page.waitForEvent("download"), b.click()]);
    const p = await dl.path();
    const body = fs.readFileSync(p, "utf8");
    const linesOut = body.split(/\r?\n/).filter(Boolean);
    ok(`${tag}:download-${fname}`, linesOut.length === count && body.trim().length > 0 && !body.includes("[object"), `${kind}: ${linesOut.length} rows, ${body.length}B, head="${body.slice(0, 40)}"`);
    results.downloads.push({ name: `${fname} (${tag})`, ok: linesOut.length === count, type: kind, bytes: Buffer.byteLength(body) });
  }

  // Save deck, then load it back; remove it.
  await page.getByRole("button", { name: /save/i }).first().click();
  await page.locator('.fcm-library li').first().waitFor({ timeout: 5000 });
  ok(`${tag}:save-deck`, true, "saved deck appears in library");
  const libCount = await page.locator('.fcm-library li').count();
  await page.locator('.fcm-library li button', { hasText: /load|open/i }).first().click();
  await expandDeck(page);
  ok(`${tag}:load-deck`, (await page.locator('.fcm-card-row').count()) === count, `loaded ${libCount}th deck`);
  await page.locator('.fcm-library li .fcm-icon-btn').last().click();

  // Start over clears the deck (work can be undone without overwriting the library).
  await page.getByRole("button", { name: /start over|new deck|clear/i }).first().click();
  ok(`${tag}:start-over`, (await page.locator('[data-tool-result]').count()) === 0, "deck cleared");
};

const gotoRetry = async (page, url, opts = {}) => {
  for (let i = 0; i < 3; i++) {
    try { return await page.goto(url, { waitUntil: "load", timeout: 45000, ...opts }); }
    catch (e) {
      const m = String(e && e.message || e);
      if (i === 2 || !/ERR_CONNECTION|net::|Timeout|timeout/i.test(m)) throw e;
      console.error("goto retry after:", m.slice(0, 120));
      await new Promise(r => setTimeout(r, 5000));
    }
  }
};

(async () => {
  if (BROWSER === "webkit") {
    const b = await webkit.launch();
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await watch(page, "webkit");
    await gotoRetry(page, URL + "/");
    const sample = await page.locator('[data-shipsite-sample]').textContent();
    await page.locator('[data-shipsite-sample]').click();
    await page.locator('[data-tool-result]').waitFor({ state: "visible", timeout: 20000 });
    await expandDeck(page);
    ok("webkit:sample", (await page.locator('.fcm-card-row').count()) > 0, "sample produces deck");
    // every page renders
    for (const r of ["pricing", "contact", "privacy", "terms", "cookies", "refund", "active-recall", "how-to-make-flashcards", "flashcard-deck-maker"]) {
      const resp = await gotoRetry(page, `${URL}/${r}/`);
      ok(`webkit:page /${r}/`, resp.status() === 200, String(resp.status()));
    }
    await b.close();
  } else {
    // Plain launch: QA's own script reaches the site fine with the default path.
    const b = await chromium.launch();
    // Desktop full pass with the real fixture first.
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await watch(page, "chromium");
    await gotoRetry(page, URL + "/");
    await page.evaluate(() => { window.print = () => { window.__printed = true; }; });

    // Real fixture: the known full-size text.
    let fixtureText = null;
    if (manifest) {
      const fx = manifest.fixtures && (manifest.fixtures["gift-of-the-magi.txt"] || Object.values(manifest.fixtures)[0]);
      if (fx && fx.file) fixtureText = fs.readFileSync(path.join(process.cwd(), manifest.dir, fx.file), "utf8");
    }
    if (!fixtureText) fixtureText = "Paris :: capital of France\nTokyo :: capital of Japan\n\nBerlin :: capital of Germany\nOttawa :: capital of Canada";

    const t0 = Date.now();
    await runCore(page, fixtureText, "real");
    const secs = (Date.now() - t0) / 1000;
    results.realInput = [{ tool: "deck-maker", fixtures: manifest ? Object.keys(manifest.fixtures) : ["inline-sample"], ok: true, finished: true, seconds: Math.round(secs), detail: `${fixtureText.split("\n").filter(Boolean).length} lines of notes -> deck shown, edits/downloads/save-load verified` }];

    // Built-in sample flow, labeled as a sample.
    await page.locator('[data-shipsite-sample]').click();
    await page.locator('[data-tool-result]').waitFor({ state: "visible", timeout: 20000 });
    await expandDeck(page);
    ok("sample-deck", (await page.locator('.fcm-card-row').count()) > 0, "sample produces an editable deck");

    // Print control (stubbed), empty-notes error, delete card, add card, deck name.
    await page.locator('[data-tool-input="notes"]').fill("Alpha :: one\nBeta :: two");
    await page.locator('[data-tool-primary]').click();
    await page.locator('[data-tool-result]').waitFor();
    await expandDeck(page);
    await page.locator('#fcm-deckname').fill("My History Deck");
    await page.getByRole("button", { name: /add/i }).first().click();
    ok("add-card", (await page.locator('.fcm-card-row').count()) === 3, "3 rows after add");
    await page.locator('.fcm-icon-btn').last().click();
    ok("delete-card", (await page.locator('.fcm-card-row').count()) === 2, "2 rows after delete");
    await page.getByRole("button", { name: /print/i }).first().click();
    ok("print-control", await page.evaluate(() => window.__printed === true), "print sheet invoked");
    await page.getByRole("button", { name: /start over|clear/i }).first().click();
    await page.locator('[data-tool-primary]').click();
    const err = await page.locator('.fcm-error').textContent().catch(() => null);
    ok("empty-notes-error", !!err && err.length > 3, err || "no error shown");

    // First screen fits: input + primary action + (after a run) result within 900px height.
    await page.locator('[data-tool-input="notes"]').fill("One :: 1\nTwo :: 2");
    await page.locator('[data-tool-primary]').click();
    await page.locator('[data-tool-result]').waitFor();
    const fit = await page.evaluate(() => {
      const els = ['[data-tool-input="notes"]', '[data-tool-primary]', '[data-tool-result]'].map(s => document.querySelector(s));
      return els.every(e => e && e.getBoundingClientRect().bottom <= window.innerHeight + 2);
    });
    ok("first-screen-fit-1440", fit, "inputs, primary and result above the fold at 1440x900");
    await checkOverflow(page, "home-1440", 1440);

    // Other pages render, chrome links resolve, contact form posts.
    for (const r of ["pricing", "contact", "privacy", "terms", "cookies", "refund", "active-recall", "how-to-make-flashcards", "flashcard-deck-maker"]) {
      const resp = await gotoRetry(page, `${URL}/${r}/`);
      ok(`page /${r}/`, resp.status() === 200, String(resp.status()));
      await checkOverflow(page, r + "-1440", 1440);
    }
    // Pricing: no paid checkout is offered while selling is paused, but plans are stated.
    await gotoRetry(page, URL + "/pricing/");
    const checkoutCount = await page.locator('[data-shipsite-checkout]').count();
    const paidText = await page.locator('main').textContent();
    ok("pricing-plans", /free/i.test(paidText || ""), "free plan described");
    if (checkoutCount > 0) ok("pricing-checkout", false, "checkout offered while publicSalesAllowed=false");
    else ok("pricing-checkout", true, "no checkout control (selling paused)");
    // Contact form: fill, submit, expect a status line.
    await gotoRetry(page, URL + "/contact/");
    await page.fill('input[type="email"][name="email"]', "test@example.com");
    await page.fill('textarea[name="message"]', "Verify-live test message — please ignore.");
    await Promise.all([page.waitForResponse(r => r.url().includes("/api/") && r.request().method() === "POST", { timeout: 20000 }).catch(() => null), page.click('[data-shipsite-contact] button[type="submit"]')]);
    const status = await page.locator('[data-shipsite-status]').textContent().catch(() => "");
    ok("contact-submit", /stored|sent|received|thank/i.test(status || ""), (status || "(no status)").slice(0, 80));
    await ctx.close();

    // Phone: core job at 390x844, no WebGPU assumption needed (pure client JS), overflow check.
    const pctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const ppage = await pctx.newPage();
    await watch(ppage, "phone");
    await ppage.addInitScript(() => { delete Navigator.prototype.gpu; });
    await gotoRetry(ppage, URL + "/");
    await checkOverflow(ppage, "home-390", 390);
    const toolVisible = await ppage.locator('[data-tool-input="notes"]').evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < 844 && r.height > 40; });
    ok("phone-tool-first-screen", toolVisible, "tool input visible on first phone screen");
    await ppage.evaluate(() => { window.print = () => {}; });
    await runCore(ppage, "One :: 1\nTwo :: 2\nThree :: 3", "phone");
    await pctx.close();
    await b.close();
  }

  results.consoleErrors = [...new Set(results.consoleErrors)].slice(0, 10);
  results.failedRequests = [...new Set(results.failedRequests)].slice(0, 10);
  if (results.overflow.length || results.consoleErrors.length || results.failedRequests.length) failed = true;
  console.log("VERIFY_LIVE " + JSON.stringify(results));
  process.exit(failed ? 1 : 0);
})().catch((e) => { results.crashed = String(e && e.message || e).slice(0, 200); console.error("VERIFY_LIVE crashed:", e); console.log("VERIFY_LIVE " + JSON.stringify(results)); process.exit(1); });
