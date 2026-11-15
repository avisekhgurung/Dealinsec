/**
 * Reset password — lands here from the email link
 * (/reset-password?email=…&token=…). On success the API signs the user in
 * (the email already proved mailbox control) and we go straight to the app.
 *
 * Every outcome is said INSIDE the card, not only in a toast: a toast sits in a corner, fades, and on a phone can be
 * missed next to the cookie banner. A link that can't be used any more (expired, already used, replaced by a newer
 * email, too many tries) turns the card into a one-click "send me a new link".
 */
import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, KeyRound, Eye, EyeOff, AlertCircle, CheckCircle2, MailCheck, Clock } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { authErrorMessage, isResetLinkDead } from "@/lib/auth-copy";

const MIN_PASSWORD = 6;

type Stage = "form" | "done" | "dead" | "resent";

function Notice({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  const error = tone === "error";
  return (
    <div
      role={error ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm ${error ? "border-destructive/40 bg-destructive/10 text-destructive dark:text-red-300" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"}`}
      data-testid={error ? "reset-error" : "reset-ok"}
    >
      {error ? <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

export default function ResetPasswordPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { email, token } = useMemo(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return { email: p.get("email") ?? "", token: p.get("token") ?? "" };
    } catch {
      return { email: "", token: "" };
    }
  }, []);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("form");
  const [resendError, setResendError] = useState<string | null>(null);

  const linkBroken = !email || !token;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) {
      setError(`Your new password needs at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match. Type the same new password in both boxes.");
      return;
    }
    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/auth/reset-password", { email, token, password });
      setStage("done");
      toast({ title: "Your password has been updated", description: "You're now logged in with your new password." });
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      // A moment to read the confirmation in the card before the app opens.
      setTimeout(() => setLocation("/dashboard"), 1200);
    } catch (err: unknown) {
      if (isResetLinkDead(err)) {
        setStage("dead");
      } else {
        setError(authErrorMessage(err, "reset"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const sendNewLink = async () => {
    setResendError(null);
    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/auth/forgot-password", { email });
      setStage("resent");
    } catch (err: unknown) {
      setResendError(authErrorMessage(err, "forgot"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-screen min-h-screen bg-gradient-to-b from-background to-muted flex flex-col items-center justify-center px-4 py-8">
      <Link href="/" className="mb-8" aria-label="Back to home">
        <DealinsecLogo size="md" />
      </Link>
      <div className="glass-card w-full max-w-md rounded-2xl p-6 sm:p-8 border-0 animate-fade-in" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border) / 0.5)" }}>
        {linkBroken ? (
          <div className="text-center py-4">
            <h1 className="text-xl font-bold">This link isn't complete</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Open the reset link from your email again, or request a fresh one.
            </p>
            <Link href="/forgot-password">
              <Button variant="outline" className="mt-6 font-semibold">Request a new link</Button>
            </Link>
          </div>
        ) : stage === "done" ? (
          <div className="text-center py-4" data-testid="reset-done">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold">Password updated</h1>
            <p className="text-sm text-muted-foreground mt-2">You're logged in. Opening your dashboard…</p>
            <Button className="mt-6 font-semibold" onClick={() => setLocation("/dashboard")}>Go to dashboard</Button>
          </div>
        ) : stage === "dead" ? (
          <div className="text-center py-4" data-testid="reset-dead">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
              <Clock className="w-7 h-7 text-amber-600 dark:text-amber-400" />
            </div>
            <h1 className="text-xl font-bold">This link no longer works</h1>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              Reset links work for 30 minutes and only once. If you asked for more than one, only the newest email's
              link works. Your password has not been changed.
            </p>
            {resendError && <div className="mt-4 text-left"><Notice tone="error">{resendError}</Notice></div>}
            <Button className="mt-6 w-full h-11 gradient-btn text-white font-bold" onClick={sendNewLink} disabled={isLoading} data-testid="button-resend-reset">
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Send me a new link
            </Button>
            <p className="text-xs text-muted-foreground mt-3 truncate">to {email}</p>
          </div>
        ) : stage === "resent" ? (
          <div className="text-center py-4" data-testid="reset-resent">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
              <MailCheck className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold">Check your email</h1>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              If an account exists for <b className="text-foreground">{email}</b>, a new reset link is on its way. Use
              the link in the <b>newest</b> email within 30 minutes, and check spam if it doesn't arrive in a minute or
              two. You can ask again after 5 minutes.
            </p>
            <Link href="/auth?mode=signin">
              <Button variant="outline" className="mt-6 font-semibold">Back to log in</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-4">
              <KeyRound className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold">Set a new password</h1>
            <p className="text-sm text-muted-foreground mt-1 mb-6 truncate">for {email}</p>
            <form onSubmit={submit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rp-password">New password</Label>
                <div className="relative">
                  <Input id="rp-password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(null); }} placeholder={`At least ${MIN_PASSWORD} characters`}
                    aria-invalid={!!error} data-testid="input-new-password" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"} data-testid="toggle-password"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rp-confirm">Confirm password</Label>
                <div className="relative">
                  <Input id="rp-confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" value={confirm}
                    onChange={(e) => { setConfirm(e.target.value); setError(null); }} placeholder="Type it again"
                    aria-invalid={!!error} data-testid="input-confirm-password" />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              {error && <Notice tone="error">{error}</Notice>}
              <Button type="submit" className="w-full h-11 gradient-btn text-white font-bold" disabled={isLoading} data-testid="button-reset-password">
                {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {isLoading ? "Updating…" : "Update password & log in"}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
