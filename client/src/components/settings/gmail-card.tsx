/**
 * Your Gmail: connect it so approved messages can later go out from your own address, and (when reply sync is on)
 * so replies to your outreach show up in DealInSec. Shows what DealInSec may do with it, reply sync's state, any
 * problem that needs a reconnect, and a clear way to disconnect. Your mailbox only: nobody else's
 * connection is shown or changeable here. Hidden where the integration isn't switched on and nothing is connected.
 */
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Mail, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useConfirm } from "@/components/confirm-dialog";
import { useToast } from "@/hooks/use-toast";
import { parseApiError } from "@/lib/api-error";
import { useConnectGmail, useDisconnectGmail, useGmailStatus, useSyncGmail, useVerifyGmail } from "@/lib/gmail";
import { ConnectMailbox } from "@/components/mailbox/connect-mailbox";
import { connectDisclosure, connectOutcomeText, isConnectOutcome, mailboxWords, replySyncStorage, REPLY_SYNC_TEXT, type ConnectOutcome, type MailboxKind } from "@shared/gmail-connect";

const GOOD: ConnectOutcome[] = ["connected", "reconnected"];
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function GmailCard() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const { data, isLoading, error } = useGmailStatus();
  const connect = useConnectGmail(), verify = useVerifyGmail(), disconnect = useDisconnectGmail(), sync = useSyncGmail();
  const [outcome, setOutcome] = useState<ConnectOutcome | null>(null);
  /** Whose sign-in page the person just came back from; only ever the one fixed word the server sends. */
  const [via, setVia] = useState<MailboxKind | null>(null);

  // Back from Google: show the fixed sentence for the outcome code (never text from the URL), then tidy the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("gmail");
    if (!code) return;
    if (isConnectOutcome(code)) setOutcome(code);
    if (params.get("via") === "microsoft") setVia("microsoft");
    params.delete("gmail");
    params.delete("via");
    const rest = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
    document.getElementById("gmail-card")?.scrollIntoView({ block: "start" });
  }, []);

  if (isLoading || error || !data) return null;
  if (!data.available && !data.connection) return null;
  const c = data.connection;
  const rs = data.replySync;
  // Which kind of mailbox is connected decides the names on this card: every sentence here was written for Gmail.
  const kind: MailboxKind | null = c?.provider ?? null;
  const say = (text: string) => mailboxWords(text, kind);
  const others = (data.providers ?? []).filter((p) => p.id === "microsoft" || p.id === "smtp");
  const disclosure = connectDisclosure(!!rs?.available);
  const busy = connect.isPending || verify.isPending || disconnect.isPending || sync.isPending;
  const onError = (title: string) => (e: unknown) => toast({ title, description: parseApiError(e).error || "Try again in a moment.", variant: "destructive" });

  const startConnect = async () => {
    const upgrade = !!c && rs?.available && !rs.granted;
    if ((!c || upgrade) && !(await confirm({ title: upgrade ? "Allow DealInSec to find replies?" : "Connect your Gmail?", description: <ul className="list-disc space-y-1.5 pl-4 text-left">{disclosure.map((d) => <li key={d}>{d}</li>)}</ul>, confirmText: "Continue to Google" }))) return;
    setOutcome(null);
    connect.mutate(kind === "microsoft" ? "microsoft" : undefined, { onError: onError("Couldn't start connecting") });
  };
  const runVerify = () => verify.mutate(undefined, {
    onSuccess: (r) => toast(r.result === "ok" ? { title: "Connection works" } : r.result === "temporarily_unavailable" ? { title: say("Couldn't reach Google"), description: "Nothing changed. Try again in a moment." } : r.result === "not_connected" ? { title: "No mailbox is connected" } : { title: "Reconnect needed", description: "This card shows why and what to do next.", variant: "destructive" }),
    onError: onError("Couldn't check the connection"),
  });
  const runSync = () => sync.mutate(undefined, {
    onSuccess: (r) => toast(r.outcome === "ok" || r.outcome === "partial"
      ? { title: r.stored ? `${r.stored} new message${r.stored === 1 ? "" : "s"} found` : "No new replies" }
      : r.outcome === "busy" ? { title: "Already checking", description: "A check is running. Try again in a minute." } : { title: "Couldn't check right now", description: "DealInSec will try again shortly." }),
    onError: onError("Couldn't check for replies"),
  });
  const runDisconnect = async () => {
    const what = kind === "smtp" ? "The stored password is deleted, which ends DealInSec's access."
      : kind === "microsoft" ? "The stored credentials are deleted. Microsoft gives apps no way to remove the permission from their side: to remove it there too, open your Microsoft account's app permissions."
      : rs?.granted ? "DealInSec's access is removed at Google, the stored credentials are deleted, and so is every synced message." : "DealInSec's access is removed at Google and the stored credentials are deleted.";
    if (!(await confirm({ title: "Disconnect this mailbox?", description: `${what} You can connect again any time.`, confirmText: "Disconnect", destructive: true }))) return;
    disconnect.mutate(undefined, {
      onSuccess: (r) => { setOutcome(null); toast(kind === "microsoft"
        ? { title: "Outlook disconnected", description: "Stored access deleted. To remove the permission at Microsoft too, open your Microsoft account's app permissions." }
        : kind === "smtp" ? { title: "Email disconnected", description: "The stored password was deleted." }
        : r.revoked === false
        ? { title: "Disconnected", description: "Stored access deleted. Google didn't confirm the removal, so you may also remove DealInSec under Third-party access in your Google account." }
        : { title: "Gmail disconnected" }); },
      onError: onError("Couldn't disconnect"),
    });
  };

  return (
    <Card className="glass-card scroll-mt-20" id="gmail-card" data-testid="gmail-card">
      <CardContent className="space-y-4 p-5 lg:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold"><Mail className="h-5 w-5" aria-hidden />
              {kind === "microsoft" ? <>Outlook <span className="text-sm font-normal text-muted-foreground">Outlook, Hotmail, Live or Microsoft 365</span></>
                : kind === "smtp" ? <>Your email <span className="text-sm font-normal text-muted-foreground">connected by its mail server</span></>
                : <>Google Mail <span className="text-sm font-normal text-muted-foreground">Gmail or Google Workspace</span></>}
            </h2>
            <p className="text-sm text-muted-foreground">
              {kind === "microsoft" || kind === "smtp"
                ? <>Approved messages go out from this address when you press send. Nothing is ever sent automatically.</>
                : data.sendingEnabled
                ? <>Connect your Gmail, or your business address on Google Workspace (you@yourcompany.com), so approved messages go out from it{rs?.available ? ", and replies to your outreach show up in DealInSec" : ""}.</>
                : <>Google Mail (Gmail and Google Workspace) is in limited early access. {rs?.available ? "Connect it so replies to your outreach show up in DealInSec. " : ""}Sending email from DealInSec isn't switched on yet, so nothing is sent from your mailbox. Connecting now gets it ready.</>}
            </p>
          </div>
          {c && (
            <Badge variant={c.status === "active" ? "secondary" : "destructive"} className="shrink-0" data-testid="gmail-status">
              {c.status === "active" ? "Connected" : "Reconnect needed"}
            </Badge>
          )}
        </div>

        {outcome && (
          <div role="status" data-testid="gmail-outcome" data-outcome={outcome}
            className={GOOD.includes(outcome) ? "flex gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm" : "flex gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm"}>
            {GOOD.includes(outcome) ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />}
            <span>{connectOutcomeText(outcome, kind ?? via, data.sendingEnabled)}</span>
          </div>
        )}

        {c ? (
          <div className="space-y-3 rounded-lg border bg-muted/30 p-3" data-testid="gmail-connection">
            <div className="text-sm">
              <div className="font-medium break-all" data-testid="gmail-account">{c.accountEmail}</div>
              <div className="text-xs text-muted-foreground">Connected {fmtDate(c.connectedAt)} · only you can send from it</div>
            </div>
            <ul className="space-y-1 text-sm" aria-label="What DealInSec may do with this mailbox" data-testid="gmail-capabilities">
              <li className="flex items-center gap-2">{c.capabilities.identify ? <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden /> : <XCircle className="h-4 w-4 text-destructive" aria-hidden />}See your email address</li>
              <li className="flex items-center gap-2">{c.capabilities.send ? <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden /> : <XCircle className="h-4 w-4 text-destructive" aria-hidden />}Send email you've approved{!data.sendingEnabled && <span className="text-xs text-muted-foreground">(not switched on yet)</span>}</li>
              {c.capabilities.read
                ? <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden />Read your mail, to find replies to your outreach</li>
                : <li className="flex items-center gap-2"><XCircle className="h-4 w-4 text-muted-foreground" aria-hidden />{kind === "smtp" ? "Read your mail: never done" : "Read your mail: not allowed"}</li>}
              <li className="flex items-center gap-2"><XCircle className="h-4 w-4 text-muted-foreground" aria-hidden />{kind === "smtp" ? "Change or delete your mail: never done" : "Change or delete your mail: never asked for"}</li>
            </ul>
            {rs?.available && c.status === "active" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background/60 p-2.5 text-sm" data-testid="gmail-reply-sync" data-state={rs.state}>
                <span>
                  {rs.inProgress ? "Checking for replies now…" : rs.problem ?? REPLY_SYNC_TEXT[rs.state]}
                  {rs.lastSyncedAt && <span className="block text-xs text-muted-foreground">Last successful check {new Date(rs.lastSyncedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>}
                </span>
                {rs.state === "needs_permission" && data.canConnect && (
                  <Button size="sm" onClick={startConnect} disabled={busy} data-testid="gmail-allow-read">{connect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Allow</Button>
                )}
                {(rs.state === "ok" || rs.state === "retrying" || rs.state === "starting") && !rs.inProgress && (
                  <Button size="sm" variant="outline" onClick={runSync} disabled={busy} data-testid="gmail-sync-now">
                    {sync.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" aria-hidden />}Check now
                  </Button>
                )}
              </div>
            )}
            {c.capabilities.read && rs?.available && <p className="text-xs text-muted-foreground" data-testid="gmail-storage-note">{replySyncStorage(rs.retentionDays)}</p>}
            {c.problem && (
              <div role="alert" className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm" data-testid="gmail-problem" data-code={c.problem.code}>
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                <span>{c.problem.message}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {data.available && data.canConnect && c.status !== "active" && kind !== "smtp" && (
                <Button size="sm" onClick={startConnect} disabled={busy} data-testid="gmail-reconnect">{connect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Reconnect</Button>
              )}
              {data.available && c.status === "active" && (
                <Button size="sm" variant="outline" onClick={runVerify} disabled={busy} data-testid="gmail-verify">{verify.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Check connection</Button>
              )}
              <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={runDisconnect} disabled={busy} data-testid="gmail-disconnect">
                {disconnect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Disconnect
              </Button>
            </div>
            {/* A password mailbox has no sign-in page to return to: reconnecting it is typing the new password here. */}
            {kind === "smtp" && c.status !== "active" && data.available && data.canConnect && (
              <div className="border-t pt-3" data-testid="gmail-smtp-reconnect">
                <p className="mb-3 text-sm font-medium">Enter your email password again to reconnect</p>
                <ConnectMailbox status={data} hide={["google", "outlook"]} idPrefix="settings-reconnect" />
              </div>
            )}
          </div>
        ) : data.canConnect ? (
          <div className="space-y-3">
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground" data-testid="gmail-disclosure">
              {disclosure.map((d) => <li key={d}>{d}</li>)}
            </ul>
            <Button onClick={startConnect} disabled={busy} data-testid="gmail-connect">{connect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Connect Google Mail</Button>
            {/* Outlook, and any other mailbox by its own mail server: shown only where the server offers them. */}
            {others.length > 0 && (
              <div className="border-t pt-4" data-testid="gmail-other-kinds">
                <p className="mb-3 text-sm font-medium">Not on Google? Connect another email</p>
                <ConnectMailbox status={data} hide={["google"]} idPrefix="settings" />
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground" data-testid="gmail-not-allowed">Your role doesn't include working on leads, so you can't connect a mailbox. Ask the workspace Owner.</p>
        )}
      </CardContent>
    </Card>
  );
}
