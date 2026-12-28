// Flashcard Maker's own backend routes, served by worker.mjs.
// Contract: .shipsite/plan/backend-contract.md — ai/generate (Plus only),
// pay/plan, pay/status, Google sign-in, contact storage, and human pages for
// the paused-sales payment routes (no raw JSON to a visitor's address bar).

const ALLOWED_SEPARATORS = new Set(["blank", "tab", "::", "-", "|"]);
const FREE_LOCAL_DECKS_LIMIT = 20;
const FREE_CARDS_PER_DECK_LIMIT = 200;
const PLUS_GENERATIONS_LIMIT = 150;
const MAX_NOTES_CHARS = 50000;
const MAX_CARDS = 60;
const BURST_WINDOW_MS = 60000;
const BURST_LIMIT = 5;
const SESSION_COOKIE = "fcm_session";

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders },
  });
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function siteOrigin(request, env) {
  const configured = env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    try { return new URL(configured).origin; } catch { /* fall through */ }
  }
  return new URL(request.url).origin;
}

function getCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return null;
}

// ── Sales-paused human pages ────────────────────────────────────────────────

function pausedPage(request, env, what) {
  const origin = siteOrigin(request, env);
  return html(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Flashcard Maker — ${what}</title>
<style>
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f3f2ee; color: #24231f; display: grid; place-items: center; min-height: 100vh; }
  main { max-width: 34rem; padding: 3rem 2rem; background: #fffdf8; border-radius: 14px; }
  h1 { font-size: 1.6rem; margin: 0 0 1rem; }
  a { color: #2e5f8a; }
</style>
</head>
<body>
<main>
  <h1>Flashcard Maker is free right now</h1>
  <p>Card sales are paused, so this checkout is closed. The flashcard tool itself needs no account and no payment: paste your notes and make your deck.</p>
  <p><a href="${origin}/">Make flashcards from your notes</a></p>
</main>
</body>
</html>`);
}

// ── Google sign-in (activates itself once the client id/secret exist) ───────

function signInReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

async function sessionUser(request, env) {
  if (!env.DB) return null;
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`
  ).bind(token).first();
  if (!row) return null;
  if (row.expires_at && new Date(row.expires_at + "Z").getTime() < Date.now()) {
    await env.DB.prepare(`DELETE FROM sessions WHERE token = ?`).bind(token).run();
    return null;
  }
  return row;
}

async function handleAuth(request, env, subpath) {
  if (!signInReady(env)) {
    return json({ error: "sign_in_not_configured" }, 503);
  }
  const origin = siteOrigin(request, env);
  if (subpath === "google" && request.method === "GET") {
    const state = crypto.randomUUID();
    const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    auth.searchParams.set("redirect_uri", `${origin}/api/auth/google/callback`);
    auth.searchParams.set("response_type", "code");
    auth.searchParams.set("scope", "openid email profile");
    auth.searchParams.set("state", state);
    auth.searchParams.set("prompt", "select_account");
    return new Response(null, {
      status: 302,
      headers: {
        Location: auth.toString(),
        "Set-Cookie": `fcm_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Max-Age=600; Path=/`,
        "Cache-Control": "no-store",
      },
    });
  }
  if (subpath === "google/callback" && request.method === "GET") {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const cookieState = getCookie(request, "fcm_oauth_state");
    if (!code || !state || state !== cookieState) {
      return html(signInErrorPage("The sign-in link expired. Please try again.", origin), 400);
    }
    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: `${origin}/api/auth/google/callback`,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) throw new Error(`token_${tokenRes.status}`);
      const tokens = await tokenRes.json();
      const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (!infoRes.ok) throw new Error(`userinfo_${infoRes.status}`);
      const info = await infoRes.json();
      const userId = `g_${info.sub}`;
      await env.DB.prepare(
        `INSERT INTO users (id, google_sub, email, name) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name`
      ).bind(userId, info.sub, info.email, info.name ?? null).run();
      const token = crypto.randomUUID() + crypto.randomUUID().replaceAll("-", "");
      const expires = new Date(Date.now() + 30 * 86400000);
      await env.DB.prepare(
        `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)`
      ).bind(token, userId, expires.toISOString().slice(0, 19).replace("T", " ")).run();
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${origin}/`,
          "Set-Cookie": `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000; Path=/`,
          "Cache-Control": "no-store",
        },
      });
    } catch (error) {
      return html(signInErrorPage("Google sign-in did not complete. Please try again in a moment.", origin), 502);
    }
  }
  if (subpath === "logout" && request.method === "POST") {
    const token = getCookie(request, SESSION_COOKIE);
    if (token && env.DB) await env.DB.prepare(`DELETE FROM sessions WHERE token = ?`).bind(token).run();
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${origin}/`,
        "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/`,
        "Cache-Control": "no-store",
      },
    });
  }
  return json({ error: "not_found" }, 404);
}

function signInErrorPage(message, origin) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Flashcard Maker — Sign-in</title></head>
<body style="font-family: system-ui, sans-serif; max-width: 34rem; margin: 4rem auto; padding: 0 1rem;">
<h1>Sign-in did not finish</h1><p>${message}</p><p><a href="${origin}/">Back to Flashcard Maker</a></p>
</body></html>`;
}

// ── Rate limiting (per isolate, best-effort worker enforcement) ─────────────

const burstCounts = new Map();
function burstOk(key, limit = BURST_LIMIT) {
  const now = Date.now();
  for (const [k, v] of burstCounts) if (now - v.first > BURST_WINDOW_MS) burstCounts.delete(k);
  const entry = burstCounts.get(key);
  if (!entry || now - entry.first > BURST_WINDOW_MS) {
    burstCounts.set(key, { first: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

// ── Plan state ──────────────────────────────────────────────────────────────

async function periodStart() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

async function planFor(request, env) {
  const user = await sessionUser(request, env);
  if (!user) {
    return { user: null, plan: { tier: "free", billing_period: null, generations_remaining: 0, generations_limit: 0, local_decks_limit: FREE_LOCAL_DECKS_LIMIT, cards_per_deck_limit: FREE_CARDS_PER_DECK_LIMIT } };
  }
  const sub = await env.DB.prepare(`SELECT tier, status FROM subscriptions WHERE user_id = ?`).bind(user.id).first();
  const active = sub && sub.tier === "plus" && sub.status === "active";
  if (!active) {
    return { user, plan: { tier: "free", billing_period: null, generations_remaining: 0, generations_limit: 0, local_decks_limit: FREE_LOCAL_DECKS_LIMIT, cards_per_deck_limit: FREE_CARDS_PER_DECK_LIMIT } };
  }
  const start = await periodStart();
  const usage = await env.DB.prepare(`SELECT generations_used FROM usage_counts WHERE user_id = ? AND period_start = ?`).bind(user.id, start).first();
  const used = usage?.generations_used ?? 0;
  return {
    user,
    plan: {
      tier: "plus",
      billing_period: "monthly",
      generations_remaining: Math.max(0, PLUS_GENERATIONS_LIMIT - used),
      generations_limit: PLUS_GENERATIONS_LIMIT,
      local_decks_limit: FREE_LOCAL_DECKS_LIMIT,
      cards_per_deck_limit: FREE_CARDS_PER_DECK_LIMIT,
    },
  };
}

// ── AI generation (Plus entitlement; 503 until the owner adds the key) ──────

async function callLLM(env, notes, separator) {
  const apiKey = env.LLM_API_KEY;
  if (!apiKey) {
    return { error: "llm_api_not_connected" };
  }
  const base = env.LLM_BASE_URL || "https://generativelanguage.googleapis.com/v1beta";
  const model = env.LLM_MODEL || "gemini-2.0-flash";
  const sepHint = separator === "blank"
    ? "Separate the front and back of each card with a blank line, and separate cards with a line containing only ---."
    : separator === "tab"
      ? "Separate the front and back of each card with a single tab character, one card per line."
      : separator === "-"
        ? "Format each card as a line like: front - back"
        : "Format each card as a line like: front :: back";
  const prompt = `Turn the student's notes below into flashcards. Rules:\n- Keep the student's own wording and structure; do not invent facts.\n- One card per fact: a short question or cue on the front, a concise answer on the back.\n- At most ${MAX_CARDS} cards; prefer fewer, denser cards.\n- Output ONLY the cards, no commentary, no numbering.\n- ${sepHint}\n\nNOTES:\n${notes}`;
  const res = await fetch(`${base}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 4096 },
    }),
  });
  if (res.status === 429) return { error: "rate_limited" };
  if (!res.ok) return { error: `upstream_${res.status}` };
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text.trim()) return { error: "empty_response" };
  return { text };
}

function parseCards(text, separator) {
  const lines = text.replace(/\r/g, "").split("\n");
  const cards = [];
  if (separator === "blank") {
    let front = null;
    for (const line of lines) {
      if (line.trim() === "---" || line.trim() === "") {
        if (front && cards.length < MAX_CARDS) { /* back may follow */ }
        if (front !== null) { cards.push({ front, back: "" }); front = null; }
        continue;
      }
      if (front === null) front = line.trim();
      else if (cards.length && !cards[cards.length - 1].back && front !== null && cards.length && cards[cards.length - 1].front === front) {
        cards[cards.length - 1].back = line.trim();
        front = null;
      } else { front = line.trim(); }
    }
  } else {
    const sep = separator === "tab" ? "\t" : separator;
    for (const line of lines) {
      if (!line.trim()) continue;
      const idx = line.indexOf(sep);
      if (idx <= 0) continue;
      if (cards.length >= MAX_CARDS) break;
      cards.push({ front: line.slice(0, idx).trim(), back: line.slice(idx + sep.length).trim() });
    }
  }
  return cards.filter((c) => c.front && c.back).slice(0, MAX_CARDS);
}

async function handleGenerate(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const { user, plan } = await planFor(request, env);
  if (!user) return json({ error: "sign_in_required" }, 401);
  if (plan.tier !== "plus") return json({ error: "plan_required", required_tier: "plus" }, 402);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
  const notes = typeof body.notes === "string" ? body.notes : "";
  const separator = typeof body.separator === "string" && ALLOWED_SEPARATORS.has(body.separator) ? body.separator : "blank";
  if (!notes.trim()) return json({ error: "empty_notes", message: "Paste your notes first." }, 400);
  if (notes.length > MAX_NOTES_CHARS) return json({ error: "too_long", max_chars: MAX_NOTES_CHARS }, 413);
  if (!burstOk(`gen:${user.id}`)) return json({ error: "burst_limited", message: "A few too many in a minute — try again shortly." }, 429);
  const start = await periodStart();
  const usage = await env.DB.prepare(`SELECT generations_used FROM usage_counts WHERE user_id = ? AND period_start = ?`).bind(user.id, start).first();
  if ((usage?.generations_used ?? 0) >= PLUS_GENERATIONS_LIMIT) {
    return json({ error: "quota_exhausted", limit: PLUS_GENERATIONS_LIMIT, resets: "next calendar month" }, 403);
  }
  const result = await callLLM(env, notes, separator);
  if (result.error) {
    if (result.error === "llm_api_not_connected") return json({ error: result.error, message: "AI generation is not connected yet. The offline parser below still works." }, 503);
    if (result.error === "rate_limited") return json({ error: "rate_limited", message: "The AI service is busy — try again in a moment." }, 429);
    return json({ error: result.error, message: "Generation failed. Your notes are still here — try again." }, 502);
  }
  const cards = parseCards(result.text, separator);
  if (!cards.length) return json({ error: "no_cards", message: "The AI could not find card-sized facts in these notes. Try the offline separator parser." }, 422);
  await env.DB.prepare(
    `INSERT INTO usage_counts (user_id, period_start, generations_used) VALUES (?, ?, 1)
     ON CONFLICT(user_id, period_start) DO UPDATE SET generations_used = generations_used + 1, updated_at = datetime('now')`
  ).bind(user.id, start).run();
  const after = await env.DB.prepare(`SELECT generations_used FROM usage_counts WHERE user_id = ? AND period_start = ?`).bind(user.id, start).first();
  return json({
    cards,
    remaining: Math.max(0, PLUS_GENERATIONS_LIMIT - (after?.generations_used ?? 0)),
    limit: PLUS_GENERATIONS_LIMIT,
  });
}

// ── Contact form ────────────────────────────────────────────────────────────

async function handleContact(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!burstOk(`contact:${ip}`, 8)) return json({ ok: false, error: "too_many", stored: false, message: "A few messages in a short time — please wait a minute." }, 429);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : null;
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 200) : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return json({ ok: false, error: "invalid_email", message: "Please give an email address we can reply to." }, 400);
  }
  if (!message || message.length > 5000) {
    return json({ ok: false, error: "invalid_message", message: "Write your message (up to 5000 characters)." }, 400);
  }
  const id = "msg_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare(`INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)`)
    .bind(id, page ?? "/contact/", JSON.stringify({ name, email, message }), new Date().toISOString()).run();
  return json({ ok: true, stored: true, id, message: "Thanks — your message is stored and we will reply by email." });
}

// ── First-party events ──────────────────────────────────────────────────────

async function handleEvents(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
  const name = typeof body.name === "string" && /^[a-z][a-z0-9_]{1,39}$/.test(body.name) ? body.name : null;
  if (!name) return json({ ok: false, error: "invalid_name" }, 400);
  const path = typeof body.path === "string" ? body.path.slice(0, 200) : null;
  const sid = typeof body.sid === "string" ? body.sid.slice(0, 64) : null;
  let props = null;
  if (body.props && typeof body.props === "object" && !Array.isArray(body.props)) {
    try { props = JSON.stringify(body.props).slice(0, 4000); } catch { props = null; }
  }
  const id = "evt_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare(`INSERT INTO shipsite_events (id, name, path, sid, props) VALUES (?, ?, ?, ?, ?)`)
    .bind(id, name, path, sid, props).run();
  return json({ ok: true });
}

// ── Router ──────────────────────────────────────────────────────────────────

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  try {
    if (path === "/api/auth/config") {
      return json({ sign_in_ready: signInReady(env) });
    }
    if (path.startsWith("/api/auth/")) {
      return await handleAuth(request, env, path.slice("/api/auth/".length));
    }
    if (path === "/api/ai/generate") {
      return await handleGenerate(request, env);
    }
    if (path === "/api/pay/plan") {
      const { plan } = await planFor(request, env);
      return json({ ...plan, probe_safe: true });
    }
    if (path === "/api/pay/status") {
      return json({ ready: false, keysBound: false, mode: "setup", project: env.SHIPSITE_PROJECT_ID ?? null, products: [] });
    }
    if (path === "/api/pay/checkout") return pausedPage(request, env, "Checkout");
    if (path === "/api/pay/portal") return pausedPage(request, env, "Billing portal");
    if (path === "/api/pay/return") return pausedPage(request, env, "Checkout return");
    if (path === "/api/pay/webhook") return json({ received: true });
    if (path === "/api/_site/contact") {
      return await handleContact(request, env);
    }
    if (path === "/api/_site/events") {
      // The site's own first-party event record (page_view, task_start,
      // task_complete, export): stored in D1, no identifiers kept.
      return await handleEvents(request, env);
    }
    return json({ error: "not_found" }, 404);
  } catch (error) {
    console.error(`api-error:${path}: ${error?.message ?? error}`);
    return json({ error: "internal_error" }, 500);
  }
}
