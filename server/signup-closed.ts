/**
 * SIGNUP_CLOSED=true closes new sign-ups (the demo copy at demo.dealinsec.com, 7 Dec 2026): that copy runs with real AI
 * keys so its agents can be shown working, and anyone who could create an account there could spend them. Existing
 * accounts sign in as usual. Google sign-in is off on the archived copy already (no OAuth keys, shared/flags.ts
 * ARCHIVE_COPY), so the email sign-up route is the only way in, and this closes it.
 */
export function signupClosed(env: Record<string, string | undefined> = process.env): boolean {
  return /^(1|true|yes|on)$/i.test(String(env.SIGNUP_CLOSED ?? "").trim());
}

export const SIGNUP_CLOSED_MESSAGE = "Sign-up is closed on this demo copy. Please log in with the demo account.";
