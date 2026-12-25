"use client";

// Flashcard Maker's own header and footer. Every page renders both. The look
// is the site's: a plain, quiet bar (the design keeps chrome quiet) with the
// brand's index-card mark, one short row of links, and a menu button on a
// phone. The footer carries every page the site publishes.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteEvents } from "@/components/SiteEvents";

export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true" focusable="false">
      <rect x="3" y="6.5" width="20" height="14" rx="2.5" fill="#fffefb" stroke="#1d2733" strokeWidth="1.6" transform="rotate(-6 13 13)" />
      <rect x="3" y="5.5" width="20" height="14" rx="2.5" fill="#b3263a" stroke="#1d2733" strokeWidth="1.6" transform="rotate(4 13 13)" />
      <line x1="8" y1="11.5" x2="18" y2="10.5" stroke="#fffefb" strokeWidth="1.6" transform="rotate(4 13 13)" />
      <line x1="8.5" y1="15" x2="16" y2="14.2" stroke="#fffefb" strokeWidth="1.6" transform="rotate(4 13 13)" />
    </svg>
  );
}

export function SiteHeader({
  config,
  currentPath,
}: {
  config: SiteConfig;
  currentPath?: string;
}) {
  const t = uiStringsFor(config.language);
  const pathname = currentPath ?? usePathname();
  const [open, setOpen] = useState(false);

  const links =
    config.nav && config.nav.length > 0
      ? config.nav
      : config.routes
          .filter((r) => "nav" in r && (r as { nav?: boolean }).nav)
          .map((r) => ({ label: r.title, href: r.path }));

  const isActive = (href: string) => {
    const base = href.replace(/\/$/, "") || "/";
    const here = pathname.replace(/\/$/, "") || "/";
    return base === here;
  };

  return (
    <header className="fcm-header" data-fcm-header="">
      <a className="fcm-skip-link" href="#main">Skip to main content</a>
      <SiteEvents />
      <div className="fcm-header-inner">
        <Link href="/" className="fcm-brand" aria-label={config.brandName}>
          {config.brandLogo ? (
            <img src={config.brandLogo} alt="" className="brand-logo fcm-brand-logo" />
          ) : (
            <BrandMark />
          )}
          <span className="fcm-brand-name">{config.brandName}</span>
        </Link>
        <nav className="fcm-nav" aria-label="Main">
          <ul className="fcm-nav-list">
            {links.map((l) =>
              l.href === "/" ? null : (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="fcm-nav-link"
                  aria-current={isActive(l.href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </Link>
              </li>
              )
            )}
          </ul>
        </nav>
        <button
          type="button"
          className="fcm-menu-btn"
          aria-expanded={open}
          aria-controls="fcm-mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? t.menuClose : t.menuOpen}
        </button>
      </div>
      {open && (
        <nav id="fcm-mobile-menu" className="fcm-mobile-menu" aria-label="Main">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="fcm-nav-link"
                  aria-current={isActive(l.href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const year = new Date().getFullYear();
  const groups =
    config.footerGroups && config.footerGroups.length > 0
      ? config.footerGroups
      : [
          {
            title: "Site",
            links: config.routes.map((r) => ({ label: r.title, href: r.path })),
          },
        ];
  return (
    <footer className="fcm-footer">
      <div className="fcm-footer-inner">
        <div className="fcm-footer-brand">
          <BrandMark size={22} />
          <span className="fcm-brand-name">{config.brandName}</span>
        </div>
        <div className="fcm-footer-groups">
          {groups.map((g) => (
            <div key={g.title} className="fcm-footer-group">
              <p className="fcm-footer-title">{g.title}</p>
              <ul>
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="fcm-footer-link">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {config.footerNote ? <p className="fcm-footer-note">{config.footerNote}</p> : null}
        <p className="fcm-smallprint">© {year} {config.brandName}</p>
      </div>
    </footer>
  );
}
