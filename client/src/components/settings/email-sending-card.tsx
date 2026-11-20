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
import {
  AlertTriangle, AtSign, CalendarClock, Check, ChevronDown, Clock3, ExternalLink, Eye, EyeOff, Gauge, Inbox, KeyRound, LifeBuoy, Loader2, Lock, Mail,
  MessageSquareReply, MousePointerClick, Plug, RotateCw, Send, Server, ShieldCheck, Unplug, type LucideIcon,
} from "lucide-react";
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

/** The provider's mark in a rounded tile, the same size for all four so the choices line up. */
function GuideMark({ k }: { k: EmailGuideKey }) {
  const tile = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl";
  if (k === "gmail") return <span className={cn(tile, "bg-red-500/10")} aria-hidden><SiGmail className="h-5 w-5" color="#EA4335" /></span>;
  if (k === "zoho") return <span className={cn(tile, "bg-amber-500/15 text-base font-extrabold text-amber-700 dark:text-amber-300")} aria-hidden>Z</span>;
  if (k === "business") return <span className={cn(tile, "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300")} aria-hidden><Mail className="h-5 w-5" /></span>;
  return <span className={cn(tile, "bg-muted text-muted-foreground")} aria-hidden><AtSign className="h-5 w-5" /></span>;
}

/** One numbered step of connecting: its number, an icon and a title, then the step's content. */
function Step({ n, icon: Icon, title, children, testId }: { n: number; icon: LucideIcon; title: string; children: React.ReactNode; testId?: string }) {
  return (
    <section className="space-y-3" data-testid={testId}>
      <h3 className="flex items-center gap-2.5 text-sm font-bold">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white" aria-hidden>{n}</span>
        <Icon className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden />
        <span><span className="sr-only">Step {n}: </span>{title}</span>
      </h3>
      <div className="space-y-3 sm:pl-[38px]">{children}</div>
    </section>
  );
}

/** What connecting gives you, in three short chips under the heading. */
const BENEFITS: { icon: LucideIcon; text: string }[] = [
  { icon: Send, text: "One-press send" },
  { icon: CalendarClock, text: "Follow-ups written" },
  { icon: ShieldCheck, text: "Inbox never read" },
];
function Benefits() {
  return (
    <ul className="flex flex-wrap gap-2" data-testid="email-benefits">
      {BENEFITS.map(({ icon: Icon, text }) => (
        <li key={text} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />{text}
        </li>
      ))}
    </ul>
  );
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
      icon={Mail}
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
      <div className={cn("flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center", problem ? "border-amber-500/40 bg-amber-500/5" : "border-emerald-500/30 bg-emerald-500/5")}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", problem ? "bg-amber-500/15 text-amber-600" : "bg-emerald-500/15 text-emerald-600")}>
            {problem ? <AlertTriangle className="h-5 w-5" aria-hidden /> : <Check className="h-5 w-5" aria-hidden />}
          </span>
          <div className="min-w-0">
            <p className="break-all text-sm font-semibold">{email}</p>
            <p className="text-xs text-muted-foreground">{problem ?? "Connected. Messages you send from DealInSec go out from this address."}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          {problem ? <Button className="h-10" onClick={() => setReconnecting(true)} data-testid="email-reconnect"><Plug className="mr-1.5 h-4 w-4" aria-hidden />Connect again</Button>
            : <Button className="h-10" variant="outline" onClick={check} disabled={verify.isPending} data-testid="email-check">{verify.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RotateCw className="mr-1.5 h-4 w-4" aria-hidden />}Check</Button>}
          <Button className="h-10" variant="ghost" onClick={() => void remove()} disabled={disconnect.isPending} data-testid="email-disconnect"><Unplug className="mr-1.5 h-4 w-4" aria-hidden />Disconnect</Button>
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

/** An icon for each promise, in the order shared/email-connect-guide.ts SENDING_PROMISES lists them; a shield for any other. */
const PROMISE_ICONS: LucideIcon[] = [MousePointerClick, CalendarClock, Gauge, Lock, Inbox];

function Promises({ cap }: { cap: number | null | undefined }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-bold"><ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden />What DealInSec promises</p>
        <ul className="grid gap-2 sm:grid-cols-2" data-testid="email-promises">
          {SENDING_PROMISES(cap).map((t, i) => {
            const Icon = PROMISE_ICONS[i] ?? ShieldCheck;
            return (
              <li key={t} className="flex gap-2.5 rounded-xl border border-border/70 bg-muted/20 p-3 text-xs leading-relaxed text-muted-foreground">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" aria-hidden><Icon className="h-3.5 w-3.5" /></span>
                <span className="min-w-0 pt-0.5">{t}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <FollowUpSteps />
    </div>
  );
}

/** An icon for each follow-up step (shared/email-connect-guide.ts FOLLOW_UP_STEPS): send, wait, wait, they replied. */
const FOLLOW_UP_ICONS: LucideIcon[] = [Send, Clock3, Clock3, MessageSquareReply];

/** How follow-ups work after a send, in four steps: a row on wide screens, a list on a phone. */
export function FollowUpSteps() {
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/20 p-4" data-testid="email-follow-up-steps">
      <p className="flex items-center gap-2 text-sm font-bold"><CalendarClock className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden />How follow-ups work</p>
      <ol className="mt-3 grid gap-3 sm:grid-cols-2">
        {FOLLOW_UP_STEPS.map((s, i) => {
          const Icon = FOLLOW_UP_ICONS[i] ?? Clock3;
          return (
            <li key={s.title} className="flex gap-3 text-xs leading-relaxed">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" aria-hidden>
                <Icon className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">{i + 1}</span>
              </span>
              <span className="min-w-0"><span className="block font-semibold text-foreground">{s.title}</span><span className="text-muted-foreground">{s.text}</span></span>
            </li>
          );
        })}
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
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="space-y-6" data-testid="email-connect">
      <Benefits />

      <Step n={1} icon={AtSign} title="Which email do you use?">
        {/* One per row on a phone, two by two from there up. Never four across: the card also opens inside a dialog
            (the first-run page), where that is too tight. */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Email provider">
          {EMAIL_GUIDES.map((g) => (
            <button key={g.key} type="button" role="radio" aria-checked={picked === g.key} onClick={() => pick(g.key)} disabled={connect.isPending}
              className={cn("relative flex min-h-[64px] items-center gap-3 rounded-2xl border p-3 pr-9 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400",
                picked === g.key ? "border-emerald-500 bg-emerald-500/5 ring-1 ring-emerald-500/60" : "border-border/70 hover:border-emerald-500/40 hover:bg-muted/40")}
              data-testid={`email-guide-${g.key}`}>
              <GuideMark k={g.key} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{g.name}</span>
                <span className="block text-[11px] leading-snug text-muted-foreground">{g.covers}</span>
              </span>
              {picked === g.key && <span className="absolute right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-600 text-white" aria-hidden><Check className="h-3 w-3" /></span>}
            </button>
          ))}
        </div>
      </Step>

      <Step n={2} icon={KeyRound} title="Get your password ready" testId="email-steps">
        {guide.before && (
          <p className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
            <span>{guide.before}</span>
          </p>
        )}
        <ol className="space-y-2">
          {guide.steps.map((st, i) => (
            <li key={st.text} className="flex gap-3 rounded-xl border border-border/60 bg-background/60 p-3 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300" aria-hidden>{i + 1}</span>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="pt-0.5">{st.text}</p>
                {/* A real button, not a word in a sentence: it has to be easy to press with a thumb. */}
                {st.link && (
                  <a href={st.link.href} target="_blank" rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/5 px-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300">
                    {st.link.label}<ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Step>

      <Step n={3} icon={Plug} title="Connect">
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="email-address">Your email address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="email-address" type="email" inputMode="email" autoComplete="email" placeholder={picked === "gmail" ? "you@gmail.com" : "you@yourcompany.in"} value={email}
                onChange={(e) => setEmail(e.target.value)} onBlur={lookUp} className="h-11 !pl-10" data-testid="email-address" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email-password">{guide.passwordLabel}</Label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="email-password" type={showPassword ? "text" : "password"} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={guide.passwordPlaceholder} value={password}
                onChange={(e) => setPassword(e.target.value)} onFocus={lookUp} className="h-11 !pl-10 !pr-12" data-testid="email-password" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide the password" : "Show the password"} aria-pressed={showPassword}
                className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400" data-testid="email-password-toggle">
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </div>
          </div>
        </div>

        {looking && <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Finding your mail server…</p>}
        {!looking && outlook && (
          <p className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 px-3 py-2.5 text-sm" data-testid="email-outlook-note">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
            <span>This address is on Microsoft (Outlook, Hotmail or Microsoft 365), which no longer accepts a password from apps. Use a Gmail, Zoho or business email instead.</span>
          </p>
        )}
        {!looking && !outlook && hint?.provider && (
          <p className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2.5 text-xs" data-testid="email-hint">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
            <span><span className="font-semibold">This looks like {hint.provider}.</span>{hint.host ? " The mail server is filled in for you." : ""}</span>
          </p>
        )}

        <div className="rounded-xl border border-border/70">
          <button type="button" onClick={() => setAdvanced((v) => !v)} aria-expanded={advanced} className="flex min-h-[44px] w-full items-center gap-2 px-3 text-left text-xs font-medium text-muted-foreground hover:text-foreground" data-testid="email-advanced">
            <Server className="h-4 w-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 break-words">Mail server settings{host ? `: ${host}, port ${port}` : ""}</span>
            <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", advanced && "rotate-180")} aria-hidden />
          </button>
          {advanced && (
            <div className="grid gap-3 border-t border-border/70 bg-muted/30 p-3 sm:grid-cols-[1fr_auto]">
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
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" className="gradient-btn h-12 w-full text-white sm:w-auto sm:px-8" disabled={!complete || connect.isPending} onClick={go} data-testid="email-connect-button">
            {connect.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Checking with your mail server…</> : <><Plug className="mr-2 h-4 w-4" aria-hidden />Connect my email</>}
          </Button>
          {onCancel && <Button type="button" variant="ghost" className="h-12" onClick={onCancel} disabled={connect.isPending}>Cancel</Button>}
        </div>

        <p className="flex items-start gap-2.5 rounded-xl bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground" data-testid="email-if-fails">
          <LifeBuoy className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span><span className="font-semibold text-foreground">If it doesn't connect:</span> {guide.ifItFails}</span>
        </p>
      </Step>

      <Promises cap={cap} />
    </div>
  );
}
