/**
 * Settings → Email: connect your own mailbox by its outgoing server and a password (SMTP), so an approved message can
 * be sent from DealInSec with one press. The only kind offered since Google refused OAuth verification (17 Nov 2026).
 *
 * Built for someone who has never seen the words "SMTP" or "app password": pick Gmail, Zoho, business email or other,
 * follow three or four numbered steps with the right links, paste one password. The server fills in from the address
 * where it can, and nothing is saved unless the person's own mail server accepts the sign-in.
 * The guides themselves are shared/email-connect-guide.ts.
 */
import { useRef, useState } from "react";
import { AlertTriangle, AtSign, Check, ChevronDown, ExternalLink, Loader2, Mail, RotateCw, Unplug } from "lucide-react";
import { SiGmail } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useConfirm } from "@/components/confirm-dialog";
import { SectionSkeleton, SettingsSection } from "@/components/settings/section-card";
import { useToast } from "@/hooks/use-toast";
import { parseApiError } from "@/lib/api-error";
import { suggestSmtp, useConnectSmtp, useDisconnectGmail, useGmailStatus, useVerifyGmail, type SmtpSuggestion } from "@/lib/gmail";
import { cn } from "@/lib/utils";
import { EMAIL_GUIDES, FOLLOW_UP_STEPS, SENDING_PROMISES, cleanPassword, emailGuide, guideForAddress, type EmailGuideKey } from "@shared/email-connect-guide";

const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function GuideMark({ k, className }: { k: EmailGuideKey; className?: string }) {
  if (k === "gmail") return <SiGmail className={className} color="#EA4335" aria-hidden />;
  if (k === "zoho") return <span className={cn("flex items-center justify-center rounded bg-amber-500/15 text-[10px] font-bold text-amber-700 dark:text-amber-300", className)} aria-hidden>Z</span>;
  if (k === "business") return <Mail className={cn("text-emerald-600", className)} aria-hidden />;
  return <AtSign className={cn("text-muted-foreground", className)} aria-hidden />;
}

export function EmailSendingCard() {
  const status = useGmailStatus();
  const s = status.data;
  const c = s?.connection ?? null;
  const connected = !!c && c.provider === "smtp";

  return (
    <SettingsSection
      title="Send from your own email"
      description="Connect your email once. Then every message you write in DealInSec has a Send button, and it goes out from your own address."
      icon={AtSign}
      testId="email-sending"
    >
      {status.isLoading ? <SectionSkeleton /> : !s?.available ? (
        <p className="rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground" data-testid="email-unavailable">
          Sending from your own email isn't switched on yet. You can still copy each message, or open it in Gmail or WhatsApp, and send it there.
        </p>
      ) : connected ? <Connected email={c!.accountEmail} problem={c!.status !== "active" ? c!.problem?.message ?? "Your mail server stopped accepting the password. Connect it again." : null} cap={s.dailyCap} />
        : c ? <OtherKind email={c.accountEmail} />
        : !s.canConnect ? (
          <p className="text-sm text-muted-foreground" data-testid="email-not-allowed">Your role doesn't allow sending email from DealInSec. Ask your workspace owner.</p>
        ) : <ConnectForm cap={s.dailyCap} />}
    </SettingsSection>
  );
}

function Connected({ email, problem, cap }: { email: string; problem: string | null; cap: number | null | undefined }) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const verify = useVerifyGmail();
  const disconnect = useDisconnectGmail();
  const [reconnecting, setReconnecting] = useState(false);
  if (reconnecting) return <ConnectForm cap={cap} initialEmail={email} onCancel={() => setReconnecting(false)} />;
  const check = () => verify.mutate(undefined, {
    onSuccess: (r) => toast(r.result === "ok" ? { title: "Working", description: "Your mail server accepted the sign-in." }
      : r.result === "needs_reconnect" ? { title: "Connect it again", description: "Your mail server no longer accepts this password.", variant: "destructive" }
      : { title: "Couldn't check right now", description: "Try again in a minute." }),
    onError: () => toast({ title: "Couldn't check right now", description: "Try again in a minute.", variant: "destructive" }),
  });
  const remove = async () => {
    const ok = await confirm({ title: `Disconnect ${email}?`, description: "DealInSec deletes the saved password. You can connect it again any time. For Gmail, also delete the app password in your Google account if you won't use it again.", confirmText: "Disconnect", destructive: true });
    if (!ok) return;
    disconnect.mutate(undefined, {
      onSuccess: () => toast({ title: "Disconnected", description: "The saved password is deleted." }),
      onError: () => toast({ title: "Couldn't disconnect", description: "Try again in a minute.", variant: "destructive" }),
    });
  };
  return (
    <div className="space-y-4" data-testid="email-connected">
      <div className={cn("flex flex-wrap items-center gap-3 rounded-xl border p-3", problem ? "border-amber-500/40 bg-amber-500/5" : "border-emerald-500/30 bg-emerald-500/5")}>
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", problem ? "bg-amber-500/15 text-amber-600" : "bg-emerald-500/15 text-emerald-600")}>
          {problem ? <AlertTriangle className="h-4 w-4" /> : <Check className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-all text-sm font-semibold">{email}</p>
          <p className="text-xs text-muted-foreground">{problem ?? "Connected. Messages you send from DealInSec go out from this address."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {problem ? <Button size="sm" onClick={() => setReconnecting(true)} data-testid="email-reconnect">Connect again</Button>
            : <Button size="sm" variant="outline" onClick={check} disabled={verify.isPending} data-testid="email-check">{verify.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RotateCw className="mr-1.5 h-4 w-4" />}Check</Button>}
          <Button size="sm" variant="ghost" onClick={() => void remove()} disabled={disconnect.isPending} data-testid="email-disconnect"><Unplug className="mr-1.5 h-4 w-4" />Disconnect</Button>
        </div>
      </div>
      <Promises cap={cap} />
    </div>
  );
}

/** A Gmail or Outlook connection from before 18 Nov: it can't send any more, and has to go before an email is connected. */
function OtherKind({ email }: { email: string }) {
  const disconnect = useDisconnectGmail();
  return (
    <div className="space-y-3" data-testid="email-old-kind">
      <p className="text-sm">{email} was connected the old way, which Google and Microsoft no longer allow. Disconnect it, then connect your email again with an app password.</p>
      <Button size="sm" variant="outline" onClick={() => disconnect.mutate()} disabled={disconnect.isPending}>{disconnect.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Unplug className="mr-1.5 h-4 w-4" />}Disconnect {email}</Button>
    </div>
  );
}

function Promises({ cap }: { cap: number | null | undefined }) {
  return (
    <div className="space-y-4">
      <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground" data-testid="email-promises">
        {SENDING_PROMISES(cap).map((t) => <li key={t} className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" aria-hidden />{t}</li>)}
      </ul>
      <FollowUpSteps />
    </div>
  );
}

/** How follow-ups work after a send, in four steps (shared/email-connect-guide.ts FOLLOW_UP_STEPS). */
export function FollowUpSteps() {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/20 p-3" data-testid="email-follow-up-steps">
      <p className="text-sm font-semibold">How follow-ups work</p>
      <ol className="mt-2 space-y-2">
        {FOLLOW_UP_STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-2.5 text-xs leading-relaxed">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300" aria-hidden>{i + 1}</span>
            <span><span className="font-medium text-foreground">{s.title}</span> <span className="text-muted-foreground">{s.text}</span></span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ConnectForm({ cap, initialEmail = "", onCancel }: { cap: number | null | undefined; initialEmail?: string; onCancel?: () => void }) {
  const { toast } = useToast();
  const connect = useConnectSmtp();
  const [picked, setPicked] = useState<EmailGuideKey>(() => guideForAddress(initialEmail) ?? "gmail");
  const guide = emailGuide(picked);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [host, setHost] = useState(guide.host ?? "");
  const [port, setPort] = useState<465 | 587>(guide.port ?? 465);
  const [username, setUsername] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [hint, setHint] = useState<SmtpSuggestion | null>(null);
  const [looking, setLooking] = useState(false);
  const typedHost = useRef(false);
  const lookedUp = useRef("");

  const pick = (k: EmailGuideKey) => {
    setPicked(k);
    const g = emailGuide(k);
    if (!typedHost.current) { setHost(g.host ?? ""); setPort(g.port ?? 465); }
    setHint(null); lookedUp.current = "";
  };

  /** The address decides the server where it can: a gmail.com address moves the guide to Gmail, a domain is looked up. */
  const lookUp = async () => {
    const at = email.trim().toLowerCase();
    if (!LOOKS_LIKE_EMAIL.test(at) || lookedUp.current === at) return;
    lookedUp.current = at;
    const k = guideForAddress(at);
    if (k && k !== picked) pick(k);
    setLooking(true);
    const sug = await suggestSmtp(at);
    if (lookedUp.current !== at) return;
    setLooking(false);
    setHint(sug);
    if (sug?.host && !typedHost.current) { setHost(sug.host); if (sug.port) setPort(sug.port); }
    if (sug && !sug.host && !sug.useOutlook && !emailGuide(k ?? picked).host) setAdvanced(true);
  };

  const outlook = !!hint?.useOutlook;
  const complete = LOOKS_LIKE_EMAIL.test(email.trim()) && password.trim().length > 0 && host.trim().length > 3 && !outlook;
  const go = () => {
    connect.mutate({ email: email.trim(), host: host.trim(), port, username: username.trim(), password: cleanPassword(password, guide) }, {
      onSuccess: () => { setPassword(""); toast({ title: "Email connected", description: "Your mail server accepted the sign-in. You can now send messages from DealInSec." }); onCancel?.(); },
      onError: (e) => { setAdvanced(true); toast({ title: "Couldn't connect that email", description: parseApiError(e).error || "Try again in a moment.", variant: "destructive" }); },
    });
  };

  return (
    <div className="space-y-5" data-testid="email-connect">
      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">1. Which email do you use?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Email provider">
          {EMAIL_GUIDES.map((g) => (
            <button key={g.key} type="button" role="radio" aria-checked={picked === g.key} onClick={() => pick(g.key)} disabled={connect.isPending}
              className={cn("flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
                picked === g.key ? "border-emerald-500 bg-emerald-500/5 ring-1 ring-emerald-500/60" : "border-border/70 hover:border-emerald-500/40 hover:bg-muted/40")}
              data-testid={`email-guide-${g.key}`}>
              <span className="flex items-center gap-2 text-sm font-semibold"><GuideMark k={g.key} className="h-4 w-4" />{g.name}</span>
              <span className="text-[11px] leading-snug text-muted-foreground">{g.covers}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2" data-testid="email-steps">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">2. Get your password ready</p>
        {guide.before && <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm">{guide.before}</p>}
        <ol className="space-y-2">
          {guide.steps.map((st, i) => (
            <li key={st.text} className="flex gap-3 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">{i + 1}</span>
              <span className="min-w-0 pt-0.5">
                {st.text}
                {st.link && <a href={st.link.href} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-1 font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-300">{st.link.label}<ExternalLink className="h-3 w-3" aria-hidden /></a>}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">3. Connect</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="email-address">Your email address</Label>
            <Input id="email-address" type="email" inputMode="email" autoComplete="email" placeholder={picked === "gmail" ? "you@gmail.com" : "you@yourcompany.in"} value={email}
              onChange={(e) => setEmail(e.target.value)} onBlur={lookUp} className="h-11" data-testid="email-address" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email-password">{guide.passwordLabel}</Label>
            <Input id="email-password" type="password" autoComplete="off" placeholder={guide.passwordPlaceholder} value={password}
              onChange={(e) => setPassword(e.target.value)} onFocus={lookUp} className="h-11" data-testid="email-password" />
          </div>
        </div>

        {looking && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Finding your mail server…</p>}
        {!looking && outlook && (
          <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm" data-testid="email-outlook-note">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
            <span>This address is on Microsoft (Outlook, Hotmail or Microsoft 365), which no longer accepts a password from apps. Use a Gmail, Zoho or business email instead.</span>
          </p>
        )}
        {!looking && !outlook && hint?.provider && (
          <p className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs" data-testid="email-hint">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
            <span><span className="font-semibold">This looks like {hint.provider}.</span>{hint.host ? " The mail server is filled in for you." : ""}</span>
          </p>
        )}

        <button type="button" onClick={() => setAdvanced((v) => !v)} aria-expanded={advanced} className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground" data-testid="email-advanced">
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", advanced && "rotate-180")} aria-hidden />
          Mail server settings{host ? `: ${host}, port ${port}` : ""}
        </button>
        {advanced && (
          <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-[1fr_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="email-host">Outgoing mail server (SMTP)</Label>
              <Input id="email-host" placeholder="smtp.titan.email" autoCapitalize="none" spellCheck={false} value={host}
                onChange={(e) => { typedHost.current = true; setHost(e.target.value); }} className="h-10" data-testid="email-host" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email-port">Port</Label>
              <select id="email-port" value={port} onChange={(e) => setPort(Number(e.target.value) === 587 ? 587 : 465)} className="h-10 w-full rounded-md border bg-background px-3 text-sm" data-testid="email-port">
                <option value={465}>465 (SSL)</option>
                <option value={587}>587 (TLS)</option>
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="email-username">User name <span className="font-normal text-muted-foreground">(only if it isn't your email address)</span></Label>
              <Input id="email-username" autoCapitalize="none" spellCheck={false} autoComplete="off" placeholder={email.trim() || "you@yourcompany.in"} value={username}
                onChange={(e) => setUsername(e.target.value)} className="h-10" data-testid="email-username" />
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground" data-testid="email-if-fails"><span className="font-semibold">If it doesn't connect:</span> {guide.ifItFails}</p>

        <div className="flex flex-wrap gap-2">
          <Button type="button" className="gradient-btn h-11 flex-1 text-white sm:flex-none sm:px-8" disabled={!complete || connect.isPending} onClick={go} data-testid="email-connect-button">
            {connect.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Checking with your mail server…</> : "Connect my email"}
          </Button>
          {onCancel && <Button type="button" variant="ghost" className="h-11" onClick={onCancel} disabled={connect.isPending}>Cancel</Button>}
        </div>
      </div>

      <Promises cap={cap} />
    </div>
  );
}
