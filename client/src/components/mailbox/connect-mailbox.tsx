/**
 * Choose the mailbox you send from, and connect it. One component for onboarding's last step and for Settings, so the
 * two can never offer different things.
 *
 * Three kinds, and each card is live only when the SERVER says that kind is offered (GET /api/integrations/gmail
 * `providers`): a card that fails after the click is worse than one that says "not yet" before it.
 *   Google    Gmail or Google Workspace, on Google's own sign-in page. Permission to send, nothing else.
 *   Outlook   Outlook, Hotmail, Live or Microsoft 365, on Microsoft's own page. Permission to send, nothing else.
 *   Other     any other mailbox (Zoho, GoDaddy, Hostinger, your own domain), by its mail server and a password.
 *
 * The "Other" form asks for as little as it can: type the address and it looks up who hosts that mailbox and fills in
 * the server and port. Nothing is saved unless the person's own mail server accepts the sign-in.
 */
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown, Info, Loader2, Lock } from "lucide-react";
import { SiGmail } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { parseApiError } from "@/lib/api-error";
import { suggestSmtp, useConnectGmail, useConnectSmtp, type SmtpSuggestion } from "@/lib/gmail";
import { choiceFor, CHOICES, type MailboxChoice } from "@/lib/mailbox-choice";
import { cn } from "@/lib/utils";
import { CONNECT_DISCLOSURE, CONNECT_DISCLOSURE_BY_KIND, type GmailStatusView } from "@shared/gmail-connect";

/** Outlook's mark, drawn here: the icon set this app ships has none. An envelope on a tile, in Outlook's blue. */
function OutlookMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="3" fill="#0A66C2" />
      <path d="M5.5 8.5l6.5 4.6 6.5-4.6" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function AtMark({ className }: { className?: string }) {
  return <span className={cn("flex items-center justify-center rounded-md bg-emerald-500/15 text-sm font-bold leading-none text-emerald-600 dark:text-emerald-300", className)} aria-hidden>@</span>;
}
const MARK: Record<MailboxChoice, (p: { className?: string }) => JSX.Element> = {
  google: ({ className }) => <SiGmail className={className} color="#EA4335" aria-hidden />,
  outlook: OutlookMark,
  other: AtMark,
};

const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

interface Props {
  status: GmailStatusView | undefined;
  /** Kinds to leave out (Settings shows Google in its own card). */
  hide?: MailboxChoice[];
  /** Holds the Connect button back until the person has agreed to something the page asks (onboarding's checkbox). */
  blocked?: boolean;
  busy?: boolean;
  /** A password mailbox connects in place; the other two leave for the provider's page and come back to Settings. */
  onConnected?: () => void;
  idPrefix?: string;
  /** "onboarding": a provider-page connect returns to the workspace on success, not to Settings. */
  from?: "onboarding";
}

export function ConnectMailbox({ status, hide = [], blocked, busy, onConnected, idPrefix = "mailbox", from }: Props) {
  const { toast } = useToast();
  const reduceMotion = useReducedMotion();
  const connect = useConnectGmail();
  const connectSmtp = useConnectSmtp();
  const shown = CHOICES.filter((c) => !hide.includes(c.key));
  const ready = (k: MailboxChoice) => status?.available !== false && status?.canConnect !== false && !!choiceFor(k, status?.providers);
  const [picked, setPicked] = useState<MailboxChoice>(() => shown.find((c) => ready(c.key))?.key ?? shown[0].key);
  // The status arrives after the first paint: once it does, start on a kind that is really offered.
  const settled = useRef(false);
  useEffect(() => {
    if (settled.current || !status) return;
    settled.current = true;
    const first = shown.find((c) => ready(c.key));
    if (first && !ready(picked)) setPicked(first.key);
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState<465 | 587>(465);
  const [username, setUsername] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [hint, setHint] = useState<SmtpSuggestion | null>(null);
  const [looking, setLooking] = useState(false);
  /** What the person typed themselves is theirs: a later lookup never overwrites it. */
  const typedHost = useRef(false);
  const lookedUp = useRef("");

  const lookUp = async () => {
    const at = email.trim().toLowerCase();
    if (!LOOKS_LIKE_EMAIL.test(at) || lookedUp.current === at) return;
    lookedUp.current = at;
    setLooking(true);
    const s = await suggestSmtp(at);
    if (lookedUp.current !== at) return; // they kept typing: this answer is for an older address
    setLooking(false);
    setHint(s);
    if (s?.host && !typedHost.current) { setHost(s.host); if (s.port) setPort(s.port); }
    if (s && !s.host && !s.useOutlook) setAdvanced(true); // unknown host: the server field is the next thing they need
    if (s?.useOutlook && ready("outlook") && !hide.includes("outlook")) setPicked("outlook");
  };

  const pending = connect.isPending || connectSmtp.isPending;
  const chosen = shown.find((c) => c.key === picked) ?? shown[0];
  const formComplete = LOOKS_LIKE_EMAIL.test(email.trim()) && password.length > 0 && host.trim().length > 3;
  const canGo = ready(picked) && !blocked && !busy && !pending && (picked !== "other" || formComplete);
  const failed = (title: string) => (e: unknown) => toast({ title, description: parseApiError(e).error || "Try again in a moment.", variant: "destructive" });

  const go = () => {
    if (picked === "google") return connect.mutate({ from }, { onError: failed("Couldn't start connecting") });
    if (picked === "outlook") return connect.mutate({ kind: "microsoft", from }, { onError: failed("Couldn't start connecting") });
    connectSmtp.mutate({ email: email.trim(), host: host.trim(), port, username: username.trim(), password }, {
      onSuccess: () => { setPassword(""); toast({ title: "Email connected", description: "Your mail server accepted the sign-in. Approved messages can now go out from this address." }); onConnected?.(); },
      onError: (e) => { setAdvanced(true); failed("Couldn't connect that email")(e); },
    });
  };

  const disclosure = picked === "google" ? CONNECT_DISCLOSURE.slice(0, 2) : picked === "outlook" ? CONNECT_DISCLOSURE_BY_KIND.microsoft.slice(0, 2) : CONNECT_DISCLOSURE_BY_KIND.smtp.slice(0, 2);

  return (
    <div className="space-y-4" data-testid={`${idPrefix}-connect`}>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Choose your email provider</legend>
        <div className={cn("grid gap-2", shown.length >= 3 ? "sm:grid-cols-3" : shown.length === 2 ? "sm:grid-cols-2" : "")} role="radiogroup" aria-label="Email provider">
          {shown.map((c) => {
            const Mark = MARK[c.key];
            const on = picked === c.key, live = ready(c.key);
            return (
              <motion.button
                key={c.key}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={pending}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                onClick={() => setPicked(c.key)}
                className={cn(
                  "relative flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
                  on ? "border-emerald-500 bg-emerald-500/5 ring-1 ring-emerald-500/60" : "border-border/70 hover:border-emerald-500/40 hover:bg-muted/40",
                  !live && "opacity-70",
                )}
                data-testid={`${idPrefix}-provider-${c.key}`}
                data-ready={live}
              >
                <Mark className="mt-0.5 h-5 w-5 shrink-0" />
                <span className="min-w-0 pr-4">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    {c.name}
                    {!live && <Lock className="h-3 w-3 text-muted-foreground" aria-label="Not switched on yet" />}
                  </span>
                  <span className="block break-words text-xs text-muted-foreground">{c.detail}</span>
                </span>
                {on && live && (
                  <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white" aria-hidden>
                    <Check className="h-3 w-3" strokeWidth={3.5} />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </fieldset>

      {!ready(picked) && (
        <p className="flex items-start gap-2 rounded-lg border border-dashed px-3 py-2.5 text-xs text-muted-foreground" data-testid={`${idPrefix}-provider-note`}>
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{status?.canConnect === false && status?.available !== false ? "Your role doesn't allow connecting a mailbox. An owner or admin can connect one in Settings." : chosen.notYet}</span>
        </p>
      )}

      {ready(picked) && picked === "other" && (
        <div className="space-y-3" data-testid={`${idPrefix}-smtp-form`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-email`}>Email address</Label>
              <Input id={`${idPrefix}-email`} type="email" inputMode="email" autoComplete="email" placeholder="you@yourcompany.in" value={email}
                onChange={(e) => setEmail(e.target.value)} onBlur={lookUp} className="h-11" data-testid={`${idPrefix}-smtp-email`} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-password`}>Email password</Label>
              <Input id={`${idPrefix}-password`} type="password" autoComplete="off" placeholder="Password or app password" value={password}
                onChange={(e) => setPassword(e.target.value)} onFocus={lookUp} className="h-11" data-testid={`${idPrefix}-smtp-password`} />
            </div>
          </div>

          {looking && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Finding your mail server…</p>}
          {!looking && hint?.provider && (
            <p className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs" data-testid={`${idPrefix}-smtp-hint`}>
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
              <span><span className="font-semibold">{hint.useOutlook ? `${hint.provider}.` : `This looks like ${hint.provider}.`}</span>{hint.host ? " The mail server is filled in for you." : ""} {hint.note}</span>
            </p>
          )}

          <button type="button" onClick={() => setAdvanced((v) => !v)} aria-expanded={advanced}
            className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground" data-testid={`${idPrefix}-smtp-advanced`}>
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", advanced && "rotate-180")} aria-hidden />
            Mail server{host ? `: ${host}, port ${port}` : " settings"}
          </button>
          {advanced && (
            <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1.5">
                <Label htmlFor={`${idPrefix}-host`}>Outgoing mail server (SMTP)</Label>
                <Input id={`${idPrefix}-host`} placeholder="smtp.zoho.in" autoCapitalize="none" spellCheck={false} value={host}
                  onChange={(e) => { typedHost.current = true; setHost(e.target.value); }} className="h-10" data-testid={`${idPrefix}-smtp-host`} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${idPrefix}-port`}>Port</Label>
                <select id={`${idPrefix}-port`} value={port} onChange={(e) => setPort(Number(e.target.value) === 587 ? 587 : 465)}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm" data-testid={`${idPrefix}-smtp-port`}>
                  <option value={465}>465 (SSL)</option>
                  <option value={587}>587 (TLS)</option>
                </select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor={`${idPrefix}-username`}>User name <span className="font-normal text-muted-foreground">(only if it isn't your email address)</span></Label>
                <Input id={`${idPrefix}-username`} autoCapitalize="none" spellCheck={false} autoComplete="off" placeholder={email.trim() || "you@yourcompany.in"} value={username}
                  onChange={(e) => setUsername(e.target.value)} className="h-10" data-testid={`${idPrefix}-smtp-username`} />
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-2">Not sure? Search your email provider's help for "SMTP settings". Common ones: Zoho smtp.zoho.in · GoDaddy smtpout.secureserver.net · Hostinger smtp.hostinger.com · Titan smtp.titan.email.</p>
            </div>
          )}
        </div>
      )}

      {ready(picked) && (
        <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground" data-testid={`${idPrefix}-disclosure`}>
          {disclosure.map((d) => <li key={d} className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" aria-hidden />{d}</li>)}
        </ul>
      )}

      <Button type="button" className="gradient-btn h-11 w-full text-white" disabled={!canGo} onClick={go} data-testid={`${idPrefix}-connect-button`}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Connecting" /> : <>{chosen.action}</>}
      </Button>
    </div>
  );
}
