/**
 * One-click demo login for the demo copy at demo.dealinsec.com (8 Dec 2026).
 *
 * Recruiters and hiring teams open the demo to look at the agents. They should not have to create an account
 * (sign-up is closed there, server/signup-closed.ts) or be handed a password. DEMO_LOGIN_EMAIL names the one
 * account a visitor is signed in as; the password is never sent to the browser, so it can't be copied off the page.
 *
 * Everyone who uses the button shares that account, so a demo session (session.demoGuest) is refused anything
 * that could lock the owner out, add people, move money, connect a mailbox or change who the account is. The owner
 * signing in with their own password gets a normal session and keeps full control.
 *
 * Unset DEMO_LOGIN_EMAIL (the live site) = no button, and POST /api/auth/demo-login answers 404.
 */

export function demoLoginEmail(env: Record<string, string | undefined> = process.env): string | null {
  const email = String(env.DEMO_LOGIN_EMAIL ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export const DEMO_GUEST_BLOCKED_MESSAGE =
  "This is a shared demo account, so this part is switched off. Everything else works as normal.";

/**
 * Write requests a shared demo session may not make. Reads (GET/HEAD) always pass.
 * Matched on the path without the query string.
 */
const BLOCKED: RegExp[] = [
  /^\/api\/account(\/|$)/,              // delete the account / export or wipe data
  /^\/api\/profile(\/|$)/,              // name, email, photo, signature, seal
  /^\/api\/org(\/|$)/,                  // workspace details, team invitations, members, roles
  /^\/api\/invitations(\/|$)/,          // accepting an invitation into another workspace
  /^\/api\/integrations(\/|$)/,         // connecting a mailbox or SMTP to send from
  /^\/api\/payments(\/|$)/,             // buying a plan or credits
  /^\/api\/billing(\/|$)/,
  /^\/api\/admin(\/|$)/,                // platform admin tools
  /^\/api\/agent\/settings(\/|$)/,      // the agent's own autonomy level
  /^\/api\/auth\/(change-password|change-email)(\/|$)/,
];

export function demoGuestBlocked(method: string, path: string): boolean {
  const m = String(method || "").toUpperCase();
  if (m === "GET" || m === "HEAD" || m === "OPTIONS") return false;
  const p = String(path || "").split("?")[0];
  return BLOCKED.some((re) => re.test(p));
}

/** Express middleware: put it after the session middleware, before the routes. */
export function demoGuestGuard(req: any, res: any, next: () => void) {
  if (req.session?.demoGuest && demoGuestBlocked(req.method, req.originalUrl || req.url || "")) {
    return res.status(403).json({ code: "DEMO_READ_ONLY", message: DEMO_GUEST_BLOCKED_MESSAGE });
  }
  next();
}
