"use client";

import { Analytics } from "@vercel/analytics/next";
import { analyticsUrl } from "@/lib/analytics-path";

// Medição agregada de visitas separada por área: site, app instalado e
// app no navegador. Sem cookie novo e sem identificar a pessoa.
function isInstalledApp(): boolean {
  if (typeof window === "undefined") return false;
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    window.matchMedia?.("(display-mode: minimal-ui)").matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(standalone || iosStandalone);
}

export default function VisitAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => ({ ...event, url: analyticsUrl(event.url, isInstalledApp()) })}
    />
  );
}
