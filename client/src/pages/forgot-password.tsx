/**
 * Forgot password — request a reset link.
 * Always shows the same success state whether or not the account exists
 * (the API is anti-enumeration by design).
 */
import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MailCheck, ArrowLeft, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { DealinsecLogo } from "@/components/dealinsec-logo";
import { authErrorMessage } from "@/lib/auth-copy";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  // Said inside the card, not only in a corner toast that fades and can sit behind the cookie banner.
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (error: any) {
      setError(authErrorMessage(error, "forgot"));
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
        {sent ? (
          <div className="text-center py-4" data-testid="reset-sent">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
              <MailCheck className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h1 className="text-xl font-bold">Check your email</h1>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              If an account exists for <b className="text-foreground">{email.trim()}</b>, we've
              sent a password-reset link. It's valid for <b>30 minutes</b> and works once. If you ask
              more than once, only the <b>newest</b> email's link works. Check spam if it doesn't arrive in a
              minute or two; you can ask again after 5 minutes.
            </p>
            <Link href="/auth?mode=signin">
              <Button variant="outline" className="mt-6 font-semibold" data-testid="back-to-signin">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to log in
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-xl font-bold">Reset your password</h1>
            <p className="text-sm text-muted-foreground mt-1 mb-6">
              Enter your registered email address and we'll send you a reset link.
            </p>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fp-email">Email address</Label>
                <Input id="fp-email" type="email" required autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} placeholder="you@company.com" data-testid="input-email" />
              </div>
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive dark:text-red-300" data-testid="forgot-error">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" className="w-full h-11 gradient-btn text-white font-bold" disabled={isLoading || !email.trim()} data-testid="button-send-reset">
                {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Send reset link
              </Button>
            </form>
            <p className="text-sm text-muted-foreground mt-5 text-center">
              Remembered it?{" "}
              <Link href="/auth?mode=signin" className="font-semibold text-primary hover:underline">Log in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
