/**
 * "The workspace is saved, but the person is still on the last onboarding screen."
 *
 * Onboarding's final step (connect the email you'll send from) comes AFTER the profile is written with
 * `onboardingComplete: true`. App.tsx decides what to render from that flag alone, so the moment the save landed it
 * swapped the whole onboarding page for the app shell and the last step was never seen (shipped 14 Nov 2026, found the
 * same day). This is the one extra fact App needs: onboarding is complete on the server, and not yet finished on screen.
 *
 * It lives in memory on purpose. A reload during the last step lands the person in their workspace, which is correct:
 * that step is optional, and the same connection is in Settings → Integrations.
 */
import { useSyncExternalStore } from "react";

let finishing = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

/** Call BEFORE the signed-in user is refetched, so the onboarding page is never unmounted in between. */
export function beginOnboardingFinish() {
  if (finishing) return;
  finishing = true;
  tell();
}

/** Call when the person leaves the last step, by connecting, skipping or pressing Done. */
export function endOnboardingFinish() {
  if (!finishing) return;
  finishing = false;
  tell();
}

export const isFinishingOnboarding = () => finishing;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const useFinishingOnboarding = () => useSyncExternalStore(subscribe, isFinishingOnboarding, () => false);

/** The one rule App.tsx applies: show onboarding while it is incomplete OR its last screen is still open. */
export function showsOnboarding(user: { onboardingComplete?: boolean | null } | null | undefined, finishingNow: boolean): boolean {
  if (!user) return false;
  return !user.onboardingComplete || finishingNow;
}
