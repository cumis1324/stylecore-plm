"use client";

import { useEffect } from "react";

/** Registers the StyleCore service worker (production only). Renders nothing. */
export default function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // PWA is progressive enhancement — never break the app over it.
    });
  }, []);
  return null;
}
