"use client";

import { useEffect } from "react";
import siteConfig from "@/lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

type MeasurementWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

function addScript(src: string, attrs?: Record<string, string>) {
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  }
  document.head.appendChild(s);
}

// Renders nothing. On a production build only, it reads the owner's analytics
// tags from lib/site-config.json (analyticsTags) and appends each vendor's
// bootstrap to document.head. No tag is mounted on a preview build.
export default function AnalyticsLoader() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags as AnalyticsTags | undefined;
    if (!tags) return;
    const w = window as MeasurementWindow;

    if (tags.ga4 && !document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) {
        w.dataLayer?.push(args);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      addScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    if (tags.clarity && !document.querySelector('script[src*="clarity.ms/tag/"]')) {
      const makeClarity = (): ((...args: unknown[]) => void) & { q: unknown[] } => {
        const clarity = ((...args: unknown[]) => {
          (clarity.q = clarity.q || []).push(args);
        }) as ((...args: unknown[]) => void) & { q: unknown[] };
        return clarity;
      };
      const clarity = w.clarity || makeClarity();
      w.clarity = clarity;
      addScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    if (tags.gtm && !document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    if (tags.cloudflare && !document.querySelector("script[data-cf-beacon]")) {
      addScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    const plausible = tags.plausible;
    if (plausible?.src && plausible.domain && !document.querySelector("script[data-domain]")) {
      try {
        if (new URL(plausible.src).protocol === "https:") {
          addScript(plausible.src, { "data-domain": plausible.domain });
        }
      } catch {
        // skip invalid URLs
      }
    }
  }, []);

  return null;
}
