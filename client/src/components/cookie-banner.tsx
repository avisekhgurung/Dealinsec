/**
 * The SPA's cookie banner (option a): shown while there is no choice, reopened from "Cookie settings". Two equal
 * buttons, nothing pre-selected, not a modal (the page stays usable). Accepting loads Google Analytics and records
 * the current page; declining (or withdrawing later) keeps it off and deletes its cookies. See shared/consent-script.ts.
 */
import { useEffect, useRef, useState } from "react";
import { trackPageView } from "@/lib/analytics";
import { consentChoice, OPEN_CONSENT_EVENT, setConsent, type ConsentChoice } from "@/lib/consent";

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<ConsentChoice | null>(null);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // No consent script (blocked or old page) means no banner: analytics can't load without it either.
    if (typeof window === "undefined" || !window.disConsent) return;
    const c = consentChoice();
    setCurrent(c);
    if (c === null) setOpen(true);
    const reopen = () => { setCurrent(consentChoice()); setOpen(true); setTimeout(() => first.current?.focus(), 0); };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (!open || current === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, current]);

  if (!open) return null;
  const choose = (c: ConsentChoice) => {
    setConsent(c);
    setCurrent(c);
    setOpen(false);
    if (c === "granted") trackPageView(window.location.pathname);
  };
  // A thin strip on the bottom edge (1 Dec 2026): the old card sat in the middle of a phone screen and hid the
  // homepage's buttons on a first visit. It sits above the phone tab bar where there is one (.dis-cookie-strip).
  return (
    <div role="region" aria-label="Cookie choices" data-testid="cookie-banner"
      className="dis-cookie-strip fixed inset-x-0 z-[60] border-t border-neutral-700 bg-neutral-900 px-4 py-2.5 text-neutral-50 shadow-[0_-6px_20px_rgb(0_0_0/0.18)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <p className="flex-1 text-xs leading-snug sm:text-sm">
          We use Google Analytics cookies only if you accept.{" "}
          <a href="/cookies" className="font-semibold text-emerald-300 underline underline-offset-2">Cookie policy</a>
          {current && <span className="text-neutral-400" data-testid="cookie-current"> Now: analytics {current === "granted" ? "allowed" : "off"}.</span>}
        </p>
        <div className="flex shrink-0 gap-2">
          <button ref={first} type="button" onClick={() => choose("granted")} data-testid="cookie-accept"
            className="min-h-[40px] flex-1 rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-emerald-950 hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:flex-none">
            Accept analytics
          </button>
          <button type="button" onClick={() => choose("denied")} data-testid="cookie-decline"
            className="min-h-[40px] flex-1 rounded-lg border border-neutral-500 px-4 text-sm font-semibold text-neutral-50 hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:flex-none">
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
