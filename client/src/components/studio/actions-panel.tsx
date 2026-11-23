/**
 * Right panel: getting the message out, by the person. Where it goes, approve it, copy it or open the platform with it,
 * say "I sent it", record what they replied, plan a follow-up, and the recent activity on this channel. Copying and
 * opening are recorded as exactly that, never as a send; "sent" is only what the person says (or what their connected
 * Gmail did). Nothing here invents a delivery, an open or a read.
 */
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CalendarClock, Check, CheckCheck, Copy, ExternalLink, Loader2, Mail, MessageSquareReply, X as XIcon } from "lucide-react";
import { CHANNEL_LABEL, type Channel } from "@shared/channels";
import { ACTIVITY_LABEL, activityDetail } from "@shared/activity-text";
import { GmailSendState, SendFromGmailButton, useGmailCanSend } from "@/components/leads/gmail-send";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/confirm-dialog";
import { useToast } from "@/hooks/use-toast";
import { channelMessageUrl } from "@/lib/channels";
import { leadCall, leadError, messageUrl, refreshLeads, stageLabel, type LeadEventView, type LeadTicketView } from "@/lib/leads";
import {
  DESTINATION, HOW_YOU_SEND, OUTREACH_EVENT_KINDS, REPLY_OUTCOMES, copyText, eventChannel, followUpDoneUrl, followUpsUrl, handoffUrl,
  gmailComposeUrl, mailtoUrl, openUrlFor, replyNoteUrl, type StudioMessage,
} from "@/lib/studio";
import { cn } from "@/lib/utils";
import { SIGN_IN_NEEDED, profileUrl, type ShortChannel } from "@shared/channels";
import { SiGmail } from "react-icons/si";
import { mailboxKind } from "@shared/site-emails";
import { OUTREACH_SUITE_HIDDEN } from "@shared/flags";
import { Link } from "wouter";
import { useSendFromGmail } from "@/lib/gmail";
import type { FollowUpView } from "@shared/campaign";
import { followUpCopy, followUpState } from "@/lib/follow-up-state";
import { FOLLOW_UP_SUMMARY } from "@shared/email-connect-guide";
import { ReplyPasteDialog } from "./reply-paste";

export interface ActionsPanelProps {
  leadId: number;
  company: string;
  channel: Channel;
  current: StudioMessage | null;
  leadEmail: string | null;
  doNotContact: boolean;
  events: LeadEventView[];
  tickets: LeadTicketView[];
  canEdit: boolean;
  /** Unsaved words in the composer: nothing is approved or handed out until they are saved. */
  dirty: boolean;
  pendingTo: string;
  setPendingTo: (v: string) => void;
  refresh: () => void;
  /** Where the message could go, from what is known about the lead (shared by the page), and where that came from. */
  suggested?: { to: string; from: string } | null;
  /** The website is being read for their social profiles right now. */
  looking?: boolean;
  /** The lead's Google Maps listing, when it was saved from one: where its current phone number is. */
  listingUrl?: string | null;
  /** Every email message of the lead (not versions), for the follow-up block. */
  emails?: StudioMessage[];
  /** What the server says comes next after a sent email (a planned follow-up, or a draft waiting). */
  followUp?: FollowUpView | null;
}

const Spin = () => <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />;
const when = (d: string | Date) => new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const day = (d: string | Date) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const isoDay = (offset: number) => { const d = new Date(Date.now() + offset * 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

function Block({ title, children, testId }: { title: string; children: React.ReactNode; testId?: string }) {
  return (
    <section className="space-y-2" data-testid={testId}>
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Copies text that is only known after a server check, without losing the press: the copy is STARTED at once (a
 * phone's browser refuses one that starts after a wait) and is handed its text when it arrives. Browsers without
 * that kind of copy fall back to copying once the text is known. Rejects when the text never arrives or the browser
 * refuses, and then nothing was copied.
 */
export function copyWhenReady(text: Promise<string>): Promise<void> {
  const Item = (globalThis as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
  if (Item && typeof navigator.clipboard?.write === "function") {
    try {
      return navigator.clipboard.write([new Item({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })])
        .catch(async () => navigator.clipboard.writeText(await text));
    } catch { /* an older ClipboardItem that takes no promise: fall through */ }
  }
  return text.then((t) => navigator.clipboard.writeText(t));
}

export function ActionsPanel(p: ActionsPanelProps) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const gmail = useGmailCanSend();
  const m = p.current;
  const isEmail = p.channel === "email";
  const fail = (title: string) => (e: unknown) => { p.refresh(); toast({ title, description: leadError(e), variant: "destructive" }); };
  const act = (action: string, body: Record<string, unknown> = {}) =>
    leadCall(action === "edit" ? "PATCH" : "POST", m!.source === "email" ? messageUrl(m!.id, action === "edit" ? "" : action) : channelMessageUrl(m!.id, action === "edit" ? undefined : action), body);
  const handoff = (action: "copied" | "opened") => { void leadCall("POST", handoffUrl(p.leadId), { channel: p.channel, action, ...(m ? { messageId: m.id } : {}) }).then(p.refresh).catch(() => undefined); };

  /* destination */
  const [to, setTo] = useState(m?.to ?? "");
  useEffect(() => { setTo(m?.to ?? p.pendingTo); }, [m?.id, m?.to, p.channel, m ? null : p.pendingTo]);
  const toEditable = !isEmail && p.canEdit && (!m || m.status === "draft" || m.status === "approved");
  const toDirty = !!m && toEditable && to.trim() !== (m.to ?? "");
  const saveTo = useMutation({ mutationFn: () => act("edit", { to: to.trim() || null }), onSuccess: () => { p.refresh(); toast({ title: "Saved" }); }, onError: fail("Couldn't save where it goes") });

  const approve = useMutation({ mutationFn: () => act("approve", { bodyHash: m!.bodyHash }), onSuccess: p.refresh, onError: fail("Couldn't approve it") });
  const markSent = useMutation({
    mutationFn: () => (m!.source === "email" ? act("sent") : act("sent", { bodyHash: m!.bodyHash })),
    onSuccess: () => { p.refresh(); toast({ title: "Recorded: you sent it", description: isEmail ? "A follow-up reminder is set for four days from now." : "Record their reply here when it comes." }); },
    onError: fail("Couldn't record it"),
  });
  const discard = useMutation({ mutationFn: () => act("cancel"), onSuccess: p.refresh, onError: fail("Couldn't discard it") });

  /** Email leaves only through the server's own check of the approved text (do-not-contact, the list, the exact words). */
  const emailHandOut = useMutation({
    mutationFn: (how: "copy" | "open" | "gmail") => leadCall<{ to: string; subject: string; body: string }>("POST", messageUrl(m!.id, "open"), { bodyHash: m!.bodyHash }).then((r) => ({ r, how })),
    onSuccess: async ({ r, how }) => {
      // Gmail compose in the browser, for people whose default mail app isn't the one they send from. Still their send.
      if (how === "gmail") { handoff("opened"); window.open(gmailComposeUrl(r.to, r.subject, r.body), "_blank", "noopener"); return; }
      if (how === "open") { handoff("opened"); window.location.href = mailtoUrl(r.to, r.subject, r.body); return; }
      try { await navigator.clipboard.writeText(copyText({ channel: "email", subject: r.subject, body: r.body })); handoff("copied"); toast({ title: "Copied", description: "Copying doesn't send it. Paste it, send it, then press \"I sent it\"." }); }
      catch { toast({ title: "Couldn't copy", description: "Select the text and copy it yourself.", variant: "destructive" }); }
    },
    onError: fail("Couldn't hand it over"),
  });
  const copyShort = async () => {
    try { await navigator.clipboard.writeText(m!.body); handoff("copied"); toast({ title: "Copied", description: `Copying doesn't send it. Paste it on ${CHANNEL_LABEL[p.channel]}, send it, then press "I sent it".` }); }
    catch { toast({ title: "Couldn't copy", description: "Select the text and copy it yourself.", variant: "destructive" }); }
  };
  /**
   * LinkedIn, Instagram, X and Messenger accept no pre-filled message from a link (WhatsApp and email do), so
   * opening them copies the approved text at the same time: the app opens with the message one paste away.
   */
  const openShort = () => {
    handoff("opened");
    if (p.channel === "whatsapp") return;
    navigator.clipboard.writeText(m!.body).then(
      () => toast({ title: "Message copied", description: `${CHANNEL_LABEL[p.channel]} can't be filled in from outside. Paste the message there and send it.` }),
      () => toast({ title: "Couldn't copy it", description: "Come back and press Copy, then paste the message there.", variant: "destructive" }),
    );
  };
  const iSentIt = async () => {
    const ok = await confirm({ title: isEmail ? "Did you send this email?" : `Did you send it on ${CHANNEL_LABEL[p.channel]}?`, description: "DealInSec records that you sent it yourself. It can't see your other apps, so it takes your word for it.", confirmText: "Yes, I sent it" });
    if (ok) markSent.mutate();
  };
  const discardIt = async () => {
    const ok = await confirm({ title: "Discard this draft?", description: "It's removed from this lead. Nothing was sent.", confirmText: "Discard", destructive: true });
    if (ok) discard.mutate();
  };

  /* reply + follow-up dialogs */
  const [replyOpen, setReplyOpen] = useState(false);
  const [fuOpen, setFuOpen] = useState(false);
  const followUps = p.tickets.filter((t) => t.kind === "follow_up" && t.status === "open").sort((a, b) => String(a.dueAt ?? "").localeCompare(String(b.dueAt ?? "")));
  const doneFu = useMutation({ mutationFn: (tid: number) => leadCall("POST", followUpDoneUrl(p.leadId, tid), {}), onSuccess: p.refresh, onError: fail("Couldn't close it") });

  /*
   * The hand-over with no queue (shared/flags.ts OUTREACH_SUITE_HIDDEN): Copy, Gmail, the email app, WhatsApp or
   * LinkedIn in one press. That press IS the person's approval of exactly this text, so the server's approval runs
   * first (do-not-contact and the suppression list included) and nothing is handed over when it refuses. A tab that
   * must open is opened at once, while the press still counts as the person's, and pointed at its address after.
   */
  const simple = OUTREACH_SUITE_HIDDEN;
  type How = "copy" | "gmail" | "mail" | "open";
  const [handing, setHanding] = useState<How | null>(null);
  const handOver = (how: How) => {
    if (handing || !m) return;
    setHanding(how);
    const url = how === "open" ? openUrlFor({ channel: p.channel, to: m.to, subject: null, body: m.body }, p.company) : null;
    // Both of these must start inside the press itself (a phone's browser refuses a tab or a copy that starts later).
    const tab = how === "gmail" || how === "open" ? window.open("", "_blank") : null;
    // An email with an address goes out through the server's own check of the approved words; one without (copy, or a
    // compose window the person addresses) uses the text on screen, which is the text just approved.
    const ready = (async () => {
      if (m.status === "draft") await act("approve", { bodyHash: m.bodyHash });
      return isEmail && m.to ? await leadCall<{ to: string; subject: string; body: string }>("POST", messageUrl(m.id, "open"), { bodyHash: m.bodyHash }) : { to: m.to ?? "", subject: m.subject ?? "", body: m.body };
    })();
    const copies = how === "copy" || (how === "open" && p.channel !== "whatsapp");
    const copied = copies ? copyWhenReady(ready.then((mail) => (isEmail ? copyText({ channel: "email", subject: mail.subject, body: mail.body }) : m.body))) : Promise.resolve();
    copied.catch(() => undefined); // read below; a refusal upstream must not surface twice
    void (async () => {
      try {
        const mail = await ready;
        const copyOk = await copied.then(() => true, () => false);
        if (how === "copy" && !copyOk) { toast({ title: "Couldn't copy", description: "Select the text and copy it yourself.", variant: "destructive" }); return; }
        if (how === "gmail" && tab) { tab.opener = null; tab.location.href = gmailComposeUrl(mail.to || null, mail.subject, mail.body); }
        if (how === "open" && tab && url) { tab.opener = null; tab.location.href = url; }
        if (how === "mail") window.location.href = mailtoUrl(mail.to || null, mail.subject, mail.body);
        handoff(how === "copy" ? "copied" : "opened");
        if (how === "copy") toast({ title: "Copied", description: isEmail ? "Paste it into your email and send it." : `Paste it on ${CHANNEL_LABEL[p.channel]} and send it.` });
        else if (how === "open" && p.channel !== "whatsapp") toast(copyOk ? { title: "Message copied", description: `${CHANNEL_LABEL[p.channel]} can't be filled in from outside. Paste the message there and send it.` } : { title: "Couldn't copy it", description: "Come back and press Copy message, then paste it there.", variant: "destructive" });
      } catch (e) {
        tab?.close();
        toast({ title: "Couldn't hand it over", description: leadError(e), variant: "destructive" });
      } finally { setHanding(null); p.refresh(); }
    })();
  };

  /**
   * "Send from my email": the person's own mailbox, connected in Settings → Email by its server and an app password.
   * Confirmed first; the server approves the exact text (do-not-contact, the list), then sends it once, within the
   * mailbox's daily limit. An uncertain send is never retried for them (GmailSendState asks them to check).
   */
  const sendFromMailbox = useSendFromGmail();
  const [sendingNow, setSendingNow] = useState(false);
  const sendNow = async () => {
    if (!m || !m.to || sendingNow) return;
    const ok = await confirm({ title: `Send to ${m.to}?`, description: `It goes out now from ${gmail.account}, exactly as written. This can't be undone.`, confirmText: "Send now" });
    if (!ok) return;
    setSendingNow(true);
    try {
      if (m.status === "draft") await act("approve", { bodyHash: m.bodyHash });
      const r = await sendFromMailbox.mutateAsync({ messageId: m.id, bodyHash: m.bodyHash });
      if (r.outcome === "sent" || r.outcome === "already_sent") toast({ title: "Sent", description: `It went out from ${gmail.account}. ${afterSendNote()}` });
      else if (r.outcome === "uncertain") toast({ title: "Not sure it went out", description: r.send.message, variant: "destructive" });
      else toast({ title: "Nothing was sent", description: r.send.message, variant: "destructive" });
    } catch (e) {
      toast({ title: "Nothing was sent", description: leadError(e), variant: "destructive" });
    } finally { setSendingNow(false); void refreshLeads(); p.refresh(); }
  };

  /*
   * Follow-ups, as a hand-over (client/src/lib/follow-up-state.ts): the server writes each one as a draft when it falls
   * due and never sends it. DealInSec can't read the inbox, so "They replied" is how a person stops them.
   */
  const fState = simple && isEmail ? followUpState(m, p.emails ?? [], p.followUp) : null;
  const fCopy = fState ? followUpCopy(fState, p.company) : null;
  const openFollowUpTicket = followUps[0] ?? null;
  const stopFollowUps = useMutation({
    // Closing the follow-up reminder stops the whole sequence on the server (a draft waiting is discarded with it);
    // with no reminder left, the waiting draft itself is discarded, which ends the sequence just the same.
    mutationFn: async () => {
      if (openFollowUpTicket) return leadCall("POST", followUpDoneUrl(p.leadId, openFollowUpTicket.id), {});
      if (m && fState?.kind === "ready") return act("cancel");
      return null;
    },
    onSuccess: () => { toast({ title: "Follow-ups stopped", description: `No more follow-ups to ${p.company}.` }); void refreshLeads(); p.refresh(); },
    onError: fail("Couldn't stop them"),
  });
  /** What happens next, said after a send: the server plans the next follow-up (3, then 5 working days) or none. */
  const afterSendNote = () => {
    if (fState?.kind === "ready" && fState.step >= fState.of) return "That was the last follow-up.";
    if (fState?.kind === "ready") return "If they still don't reply, one last follow-up is written for you in 5 working days.";
    return "If they don't reply, a short follow-up is written for you in 3 working days. Nothing goes out by itself.";
  };
  /** "They replied" opens the paste box (reply-paste.tsx): what they wrote, what it is about, and Mika's answer. */
  const [pasteFor, setPasteFor] = useState<{ sentId: number | null } | null>(null);
  const askReplied = (sentId: number | null) => setPasteFor({ sentId });
  const askStop = async () => {
    const ok = await confirm({ title: fState?.kind === "ready" ? "Skip this follow-up?" : "Stop follow-ups?", description: `No more follow-ups to ${p.company} are written. Nothing was sent.`, confirmText: fState?.kind === "ready" ? "Skip it" : "Stop them" });
    if (ok) stopFollowUps.mutate();
  };

  const busy = approve.isPending || markSent.isPending || discard.isPending || emailHandOut.isPending || saveTo.isPending || !!handing || sendingNow || stopFollowUps.isPending;
  const unsent = !!m && ["draft", "approved"].includes(m.status);
  const openHref = m && !isEmail ? openUrlFor({ channel: p.channel, to: m.to, subject: null, body: m.body }, p.company) : null;
  // Instagram's and Messenger's message links only open for someone already signed in to that app here; signed out
  // they land on a login page. So their public profile is offered beside the link (shared/channels.ts profileUrl).
  const profileHref = m && !isEmail ? profileUrl(p.channel as ShortChannel, m.to) : null;
  const signInNote = !isEmail ? SIGN_IN_NEEDED[p.channel as ShortChannel] ?? null : null;
  const activity = p.events.filter((e) => OUTREACH_EVENT_KINDS.has(e.kind) && (e.kind === "status_changed" || eventChannel(e) === p.channel)).slice(0, 8);
  const destination = isEmail ? (m?.to ?? p.leadEmail) : null;

  return (
    <section aria-labelledby="studio-actions-h" className="space-y-5" data-testid="studio-actions">
      <h2 id="studio-actions-h" className="sr-only">{simple ? "Copy or open the message" : "Send and follow up"}</h2>

      <Block title="Where it goes" testId="studio-destination">
        {isEmail ? (
          destination ? (
            <>
              <p className="break-all text-sm font-medium">{destination}</p>
              {mailboxKind(destination) === "shared" && <p className="text-xs text-amber-800 dark:text-amber-300" data-testid="studio-shared-inbox">A shared inbox, not the owner's own address. Mika's first email asks them to pass it on. For a better chance, see “Best way to reach them” under Research.</p>}
            </>
          ) : <p className="text-sm text-muted-foreground">{DESTINATION.email.missing}</p>
        ) : (
          <div className="space-y-1.5">
            <label htmlFor="studio-to" className="sr-only">{DESTINATION[p.channel].label}</label>
            <div className="flex gap-1.5">
              <Input id="studio-to" value={to} placeholder={DESTINATION[p.channel].placeholder} disabled={!toEditable || busy}
                onChange={(e) => { setTo(e.target.value); if (!m) p.setPendingTo(e.target.value); }} inputMode={p.channel === "whatsapp" ? "tel" : "text"} autoComplete="off" data-testid="studio-to" />
              {toDirty && <Button size="sm" variant="outline" className="h-10" onClick={() => saveTo.mutate()} disabled={busy}>{saveTo.isPending ? <Spin /> : "Save"}</Button>}
            </div>
            <p className="text-xs text-muted-foreground" data-testid="studio-to-hint">
              {p.suggested && to.trim() === p.suggested.to ? `Filled in from ${p.suggested.from}${/check/i.test(p.suggested.from) ? "." : ". Check it's theirs."}` : `${DESTINATION[p.channel].label}${!to.trim() ? `. ${p.looking ? "Looking on their website…" : DESTINATION[p.channel].missing}` : ""}`}
            </p>
            {p.channel === "whatsapp" && p.listingUrl && !to.trim() && toEditable && (
              <p className="text-xs" data-testid="studio-to-listing">
                Their number is on the Google Maps listing: <a href={p.listingUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-2 hover:underline">open the listing</a>, then type it here.
              </p>
            )}
            {p.suggested && m && !m.to && toEditable && to.trim() !== p.suggested.to && (
              <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setTo(p.suggested!.to)} data-testid="studio-to-use-suggested">Use {p.suggested.to} (from their website)</Button>
            )}
          </div>
        )}
        {p.doNotContact && <p className="text-xs font-medium text-destructive">This lead is marked do-not-contact.</p>}
      </Block>

      {fState && fCopy && (
        <Block title="Follow-up" testId="studio-followup">
          <div className={cn("space-y-2 rounded-xl border p-3", fState.kind === "ready" ? "border-amber-300/70 bg-amber-50/70 dark:border-amber-500/40 dark:bg-amber-500/10" : "border-border/70")}>
            <p className="text-sm font-semibold" data-testid="studio-followup-title">{fCopy.title}</p>
            <p className="text-xs text-muted-foreground" data-testid="studio-followup-note">{fCopy.note}</p>
            {p.canEdit && fState.kind === "replied" && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => askReplied(fState.lastSentId)} disabled={busy} data-testid="studio-followup-replied-again">
                  <MessageSquareReply className="mr-1.5 h-4 w-4" />Paste their reply
                </Button>
              </div>
            )}
            {p.canEdit && fState.kind !== "replied" && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => askReplied(fState.lastSentId)} disabled={busy} data-testid="studio-followup-replied">
                  <MessageSquareReply className="mr-1.5 h-4 w-4" />They replied
                </Button>
                {(fState.kind === "ready" || fState.kind === "planned") && (
                  <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => void askStop()} disabled={busy} data-testid="studio-followup-stop">
                    {stopFollowUps.isPending ? <Spin /> : <XIcon className="mr-1.5 h-4 w-4" />}{fState.kind === "ready" ? "Skip" : "Stop follow-ups"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </Block>
      )}

      <Block title={simple ? "Copy it or open it" : "Send it yourself"} testId="studio-send">
        <p className="text-sm text-muted-foreground">{HOW_YOU_SEND[p.channel]}</p>
        {m && (!simple || !["draft", "approved"].includes(m.status)) && <p className="text-sm" data-testid="studio-state">Now: <span className="font-semibold">{m.stateLabel}</span>{m.sentAt && m.status === "sent" ? <span className="text-muted-foreground"> · {day(m.sentAt)}</span> : null}</p>}
        {!m && <p className="text-sm text-muted-foreground">Write the message first (in the middle).</p>}

        {simple && isEmail && m && (m.status === "approved" || m.status === "sending") && <GmailSendState messageId={m.id} messageStatus={m.status} />}
        {simple && m && p.canEdit && unsent && (
          <div className="sticky-actions flex flex-col gap-2" data-testid="studio-handover">
            {isEmail && gmail.ready && m.to && (
              <Button onClick={() => void sendNow()} disabled={busy || p.dirty || p.doNotContact} title={p.dirty ? "Save your changes first" : undefined} data-testid="studio-send-mailbox">
                {sendingNow ? <Spin /> : <Mail className="mr-1.5 h-4 w-4" />}Send from {gmail.account}
              </Button>
            )}
            <Button variant={isEmail && gmail.ready && m.to ? "outline" : "default"} onClick={() => handOver("copy")} disabled={busy || p.dirty} title={p.dirty ? "Save your changes first" : undefined} data-testid="studio-copy">
              {handing === "copy" ? <Spin /> : <Copy className="mr-1.5 h-4 w-4" />}Copy message
            </Button>
            {isEmail ? (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => handOver("gmail")} disabled={busy || p.dirty} data-testid="studio-open-gmail">
                  {handing === "gmail" ? <Spin /> : <SiGmail className="mr-1.5 h-4 w-4" aria-hidden />}Open in Gmail
                </Button>
                <Button variant="outline" onClick={() => handOver("mail")} disabled={busy || p.dirty} data-testid="studio-open">
                  {handing === "mail" ? <Spin /> : <ExternalLink className="mr-1.5 h-4 w-4" />}Email app
                </Button>
              </div>
            ) : (
              <Button variant="outline" onClick={() => handOver("open")} disabled={busy || p.dirty || !openHref} title={!openHref ? DESTINATION[p.channel].missing : undefined} data-testid="studio-open">
                {handing === "open" ? <Spin /> : <ExternalLink className="mr-1.5 h-4 w-4" />}{p.channel === "whatsapp" ? "Open WhatsApp" : m.to ? `Open ${CHANNEL_LABEL[p.channel]}` : `Find them on ${CHANNEL_LABEL[p.channel]}`}
              </Button>
            )}
            <p className="text-xs text-muted-foreground" data-testid="studio-handover-note">
              {p.dirty ? "Save your changes first, then copy or open it."
                : isEmail ? (m.to ? "Gmail or your email app opens with the email filled in. You read it and press send there." : "No email address is known for them yet, so the email opens without one. Add their address there, or copy the message.")
                : p.channel === "whatsapp" ? (openHref ? "WhatsApp opens with the message filled in. You press send there." : "Add their WhatsApp number above to open WhatsApp, or copy the message.")
                : `${CHANNEL_LABEL[p.channel]} can't be filled in from outside, so opening it also copies the message. Paste it there and send.`}
            </p>
            {isEmail && gmail.ready
              ? <p className="text-xs text-muted-foreground" data-testid="studio-mailbox-note">{m.to ? `Send goes out from your own email, one at a time, within your daily limit.` : "Add their email address to send it from here."} DealInSec can't see their reply: check your inbox.{m.to && !fState ? ` ${FOLLOW_UP_SUMMARY}` : ""}</p>
              : <p className="text-xs text-muted-foreground">DealInSec never sends anything. It can't see whether you sent it or what they replied.</p>}
            {isEmail && !gmail.ready && (
              <p className="text-xs text-muted-foreground" data-testid="studio-connect-hint">Want to send emails from here? <Link href="/settings?tab=email" className="font-medium text-emerald-700 underline underline-offset-2 dark:text-emerald-300">Connect your email</Link> in Settings (takes 2 minutes).</p>
            )}
            {isEmail && m.status === "approved" && !fState && (
              <Button variant="ghost" size="sm" className="self-start" onClick={() => askReplied(null)} disabled={busy || p.dirty} data-testid="studio-handover-replied">
                <MessageSquareReply className="mr-1.5 h-4 w-4" />Sent it and they replied? Paste it here
              </Button>
            )}
            <Button variant="ghost" size="sm" className="self-start text-muted-foreground" onClick={() => void discardIt()} disabled={busy} data-testid="studio-discard"><XIcon className="mr-1.5 h-4 w-4" />Discard draft</Button>
          </div>
        )}

        {!simple && m && p.canEdit && (
          <div className="sticky-actions flex flex-col gap-2">
            {m.status === "draft" && (
              <Button onClick={() => approve.mutate()} disabled={busy || p.dirty} title={p.dirty ? "Save your changes first" : undefined} data-testid="studio-approve">
                {approve.isPending ? <Spin /> : <Check className="mr-1.5 h-4 w-4" />}Approve this message
              </Button>
            )}
            {m.status === "draft" && <p className="text-xs text-muted-foreground">{p.dirty ? "Save your changes, then approve." : "Read it once more. Approving locks this text for sending."}</p>}

            {m.status === "approved" && (
              <>
                {isEmail && <SendFromGmailButton messageId={m.id} bodyHash={m.bodyHash} to={m.to} disabled={busy || p.dirty || p.doNotContact} />}
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => (isEmail ? emailHandOut.mutate("copy") : void copyShort())} disabled={busy || p.dirty} data-testid="studio-copy">
                    {emailHandOut.isPending && emailHandOut.variables === "copy" ? <Spin /> : <Copy className="mr-1.5 h-4 w-4" />}Copy
                  </Button>
                  {isEmail ? (
                    <Button variant="outline" onClick={() => emailHandOut.mutate("open")} disabled={busy || p.dirty || !m.to} data-testid="studio-open">
                      {emailHandOut.isPending && emailHandOut.variables === "open" ? <Spin /> : <ExternalLink className="mr-1.5 h-4 w-4" />}Email app
                    </Button>
                  ) : openHref ? (
                    <Button variant="outline" asChild disabled={p.dirty}>
                      <a href={openHref} target="_blank" rel="noopener noreferrer" onClick={openShort} data-testid="studio-open">
                        <ExternalLink className="mr-1.5 h-4 w-4" />{p.channel === "whatsapp" ? "WhatsApp" : m.to ? CHANNEL_LABEL[p.channel] : "Find them"}
                      </a>
                    </Button>
                  ) : (
                    <Button variant="outline" disabled title={DESTINATION[p.channel].missing}><ExternalLink className="mr-1.5 h-4 w-4" />{CHANNEL_LABEL[p.channel]}</Button>
                  )}
                  {isEmail && (
                    <Button variant="outline" onClick={() => emailHandOut.mutate("gmail")} disabled={busy || p.dirty || !m.to} data-testid="studio-open-gmail">
                      {emailHandOut.isPending && emailHandOut.variables === "gmail" ? <Spin /> : <SiGmail className="mr-1.5 h-4 w-4" aria-hidden />}Gmail
                    </Button>
                  )}
                  {profileHref && (
                    <Button variant="ghost" asChild>
                      <a href={profileHref} target="_blank" rel="noopener noreferrer" onClick={openShort} data-testid="studio-open-profile">
                        <ExternalLink className="mr-1.5 h-4 w-4" />Their profile
                      </a>
                    </Button>
                  )}
                </div>
                {signInNote && <p className="text-xs text-muted-foreground" data-testid="studio-sign-in-note">{signInNote}</p>}
                <p className="text-xs text-muted-foreground">{isEmail ? "Email app or Gmail opens with the email filled in; you press send there." : p.channel === "whatsapp" ? "WhatsApp opens with the message filled in." : `${CHANNEL_LABEL[p.channel]} can't be filled in from outside, so Open also copies the message — paste it there and send.`}</p>
                <Button onClick={() => void iSentIt()} disabled={busy || p.dirty} variant={isEmail && gmail.ready ? "outline" : "default"} data-testid="studio-mark-sent">
                  {markSent.isPending ? <Spin /> : <CheckCheck className="mr-1.5 h-4 w-4" />}I sent it
                </Button>
                {isEmail && <GmailSendState messageId={m.id} messageStatus={m.status} />}
              </>
            )}
            {isEmail && m.status === "sending" && <GmailSendState messageId={m.id} messageStatus={m.status} />}
            {(m.status === "uncertain" || m.status === "failed") && <p className="text-sm text-muted-foreground">Open the lead page to settle this message.</p>}

            {m.status === "sent" && (
              <div className="grid gap-2">
                <Button variant="outline" onClick={() => setReplyOpen(true)} data-testid="studio-record-reply"><MessageSquareReply className="mr-1.5 h-4 w-4" />{m.repliedAt ? "Add a note about their reply" : "They replied"}</Button>
                <Button variant="outline" onClick={() => setFuOpen(true)} data-testid="studio-follow-up"><CalendarClock className="mr-1.5 h-4 w-4" />Plan a follow-up</Button>
              </div>
            )}
            {unsent && <Button variant="ghost" size="sm" className="self-start text-muted-foreground" onClick={() => void discardIt()} disabled={busy} data-testid="studio-discard"><XIcon className="mr-1.5 h-4 w-4" />Discard draft</Button>}
          </div>
        )}
      </Block>

      {!simple && <Block title="Follow-ups" testId="studio-followups">
        {followUps.length === 0 ? (
          <p className="text-sm text-muted-foreground">None planned.{m?.status === "sent" ? "" : " You can plan one after you send."}</p>
        ) : (
          <ul className="space-y-1.5">
            {followUps.slice(0, 4).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-2.5 py-1.5 text-sm">
                <span className="min-w-0"><span className="block truncate">{t.title}</span>{t.dueAt && <span className="text-xs text-muted-foreground">Due {day(t.dueAt)}</span>}</span>
                {p.canEdit && <Button size="sm" variant="ghost" className="h-8 shrink-0 px-2 text-xs" onClick={() => doneFu.mutate(t.id)} disabled={doneFu.isPending} aria-label={`Mark "${t.title}" done`}>Done</Button>}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">Reminders only. DealInSec never sends a follow-up by itself.</p>
      </Block>}

      {!simple && <Block title="Recent activity" testId="studio-activity">
        <p className="-mt-1 text-xs text-muted-foreground">On {CHANNEL_LABEL[p.channel]}, plus the lead's stage changes.</p>
        {activity.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet.</p>
        ) : (
          <ol className="relative space-y-3 border-l border-border/70 pl-4">
            {activity.map((e) => {
              const detail = activityDetail(e.kind, (e.data ?? {}) as Record<string, unknown>, stageLabel);
              return (
                <li key={e.id} className="relative text-sm">
                  <span aria-hidden className={cn("absolute -left-[21px] top-1.5 h-2 w-2 rounded-full", e.kind.includes("sent") ? "bg-primary" : "bg-muted-foreground/40")} />
                  <p className="font-medium leading-tight">{ACTIVITY_LABEL[e.kind] ?? e.kind}</p>
                  {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
                  <p className="text-[11px] text-muted-foreground">{when(e.createdAt)}</p>
                </li>
              );
            })}
          </ol>
        )}
      </Block>}

      {m && <ReplyDialog open={replyOpen} onOpenChange={setReplyOpen} leadId={p.leadId} channel={p.channel} message={m} refresh={p.refresh} />}
      <ReplyPasteDialog open={!!pasteFor} onOpenChange={(v) => { if (!v) setPasteFor(null); }} leadId={p.leadId} company={p.company} sentId={pasteFor?.sentId ?? null} refresh={p.refresh} />
      <FollowUpDialog open={fuOpen} onOpenChange={setFuOpen} leadId={p.leadId} channel={p.channel} refresh={p.refresh} />
    </section>
  );
}

function ReplyDialog({ open, onOpenChange, leadId, channel, message, refresh }: { open: boolean; onOpenChange: (v: boolean) => void; leadId: number; channel: Channel; message: StudioMessage; refresh: () => void }) {
  const { toast } = useToast();
  const [outcome, setOutcome] = useState<string>("interested");
  const [note, setNote] = useState("");
  useEffect(() => { if (open) { setOutcome("interested"); setNote(""); } }, [open]);
  const save = useMutation({
    mutationFn: async () => {
      // The reply itself first (it stops this lead's follow-up drafts and moves the stage), then what it said.
      if (!message.repliedAt) {
        if (message.source === "email") await leadCall("POST", messageUrl(message.id, "outcome"), { outcome: "replied" });
        else await leadCall("POST", channelMessageUrl(message.id, "reply"), {});
      }
      await leadCall("POST", replyNoteUrl(leadId), { channel, outcome, ...(note.trim() ? { note: note.trim() } : {}), messageId: message.id });
    },
    onSuccess: () => { refresh(); onOpenChange(false); toast({ title: "Reply recorded", description: "Follow-up drafts for this lead are stopped." }); },
    onError: (e) => { refresh(); toast({ title: "Couldn't record it", description: leadError(e), variant: "destructive" }); },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="studio-reply-dialog">
        <DialogHeader>
          <DialogTitle>What did they reply?</DialogTitle>
          <DialogDescription>You're recording this yourself. DealInSec doesn't read your {CHANNEL_LABEL[channel]} messages.</DialogDescription>
        </DialogHeader>
        <div role="radiogroup" aria-label="Their reply" className="grid grid-cols-2 gap-2">
          {REPLY_OUTCOMES.map((o) => (
            <button key={o.value} type="button" role="radio" aria-checked={outcome === o.value} onClick={() => setOutcome(o.value)}
              className={cn("min-h-[44px] rounded-lg border px-3 py-2 text-left text-sm", outcome === o.value ? "border-primary bg-primary/10 font-semibold" : "hover:bg-muted")}>{o.label}</button>
          ))}
        </div>
        <div className="space-y-1">
          <label htmlFor="studio-reply-note" className="text-sm font-medium">Note (optional)</label>
          <Textarea id="studio-reply-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder="e.g. Asked for a quote by Friday" />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending} data-testid="studio-reply-save">{save.isPending ? <Spin /> : <Check className="mr-1.5 h-4 w-4" />}Record reply</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FollowUpDialog({ open, onOpenChange, leadId, channel, refresh }: { open: boolean; onOpenChange: (v: boolean) => void; leadId: number; channel: Channel; refresh: () => void }) {
  const { toast } = useToast();
  const [dueOn, setDueOn] = useState(isoDay(4));
  const [note, setNote] = useState("");
  useEffect(() => { if (open) { setDueOn(isoDay(4)); setNote(""); } }, [open]);
  const save = useMutation({
    mutationFn: () => leadCall("POST", followUpsUrl(leadId), { channel, dueOn, ...(note.trim() ? { note: note.trim() } : {}) }),
    onSuccess: () => { refresh(); onOpenChange(false); toast({ title: "Follow-up planned", description: "It shows in your follow-ups on the day. Nothing is sent by itself." }); },
    onError: (e) => toast({ title: "Couldn't plan it", description: leadError(e), variant: "destructive" }),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="studio-followup-dialog">
        <DialogHeader>
          <DialogTitle>Plan a follow-up on {CHANNEL_LABEL[channel]}</DialogTitle>
          <DialogDescription>A reminder for you. DealInSec never sends it by itself.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="studio-fu-date" className="text-sm font-medium">On</label>
            <Input id="studio-fu-date" type="date" value={dueOn} min={isoDay(0)} max={isoDay(365)} onChange={(e) => setDueOn(e.target.value)} data-testid="studio-fu-date" />
          </div>
          <div className="space-y-1">
            <label htmlFor="studio-fu-note" className="text-sm font-medium">Note (optional)</label>
            <Input id="studio-fu-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Share two sample designs" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || !/^\d{4}-\d{2}-\d{2}$/.test(dueOn)} data-testid="studio-fu-save">{save.isPending ? <Spin /> : <CalendarClock className="mr-1.5 h-4 w-4" />}Plan it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
