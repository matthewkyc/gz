"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useLang } from "@/lib/i18n";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Registers the service worker (production only) that saves the site for offline use. */
export function useServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
}

/** Small pill shown in the header while the device has no connection. */
export function OfflinePill() {
  const { ui } = useLang();
  const offline = useSyncExternalStore(subscribe, () => !navigator.onLine, () => false);
  if (!offline) return null;
  return (
    <span className="offline-pill" role="status" title={ui("offlineHint")}>
      <i className="fa-solid fa-cloud-arrow-down" aria-hidden />
      {ui("offline")}
    </span>
  );
}
