"use client";

import { useState } from "react";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";
import { ProseSection, ProseFaq, LinkedText } from "./prose";
import "./pages-styles.css";

export default function ContactPage({
  content,
  config,
}: {
  content: PageContent;
  config: SiteConfig;
}) {
  const [status, setStatus] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setOk(null);
    setStatus("Sending…");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          page: window.location.pathname,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && body.ok) {
        setOk(true);
        setStatus("Your message was stored. The owner reads every message and replies by email.");
        form.reset();
      } else {
        setOk(false);
        setStatus(
          body.error === "rate_limited"
            ? "You have sent several messages just now. Please wait a few minutes and try again."
            : "The message could not be stored just now. Please try again in a moment.",
        );
      }
    } catch {
      setOk(false);
      setStatus("The message could not be sent — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-container">
          <header className="fcm-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="fcm-lede"><LinkedText text={content.heroText} /></p> : null}
          </header>

          <section id="write" className="fcm-prose-section" aria-label="Write to us">
            <form className="fcm-contact-card" data-shipsite-contact onSubmit={submit}>
              <div>
                <label htmlFor="contact-email">Your email (for the reply)</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label htmlFor="contact-message">Your message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  placeholder="What happened, and with which email address if it is about billing?"
                />
              </div>
              <button
                type="submit"
                className="ss-primary"
                aria-busy={busy || undefined}
                aria-disabled={busy || undefined}
              >
                {busy ? "Sending…" : "Send message"}
              </button>
              <p
                className="fcm-contact-status"
                data-shipsite-status
                role="status"
                aria-live="polite"
                data-ok={ok === null ? undefined : ok ? "true" : "false"}
              >
                {status}
              </p>
            </form>
          </section>

          <article className="fcm-prose">
            {content.sections.map((s) => (
              <ProseSection key={s.id} s={s} />
            ))}
            {content.faq && content.faq.length > 0 ? (
              <ProseFaq faq={content.faq} title="Before you write" />
            ) : null}
            <p className="fcm-contact-close">
              While you are here:{" "}
              <Link href="/">make flashcards from your notes</Link>.
            </p>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
