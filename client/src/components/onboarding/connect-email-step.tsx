/**
 * The last onboarding step: connect the email you will send from.
 *
 * It is never required. The workspace is already saved by the time this shows, so "Skip for now" is a real choice,
 * not a dead end: the same connection lives in Settings → Integrations afterwards.
 *
 * The provider cards and the form are ConnectMailbox, shared with Settings. Each card is live only when the server
 * offers that kind of mailbox; one that isn't says so before the click. What a connection lets DealInSec do is
 * deliberately narrow: for Google and Outlook it is permission to SEND and nothing else, granted on the provider's
 * own page, and a grant that carries any wider access is refused outright (server/mail/provider.ts MAILBOX_ACCESS).
 */
import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConnectMailbox } from "@/components/mailbox/connect-mailbox";
import { useGmailStatus } from "@/lib/gmail";

export function ConnectEmailStep({ onDone, busy }: { onDone: () => void; busy?: boolean }) {
  const status = useGmailStatus();
  // Unticked until the person ticks it: a pre-ticked pledge is not an agreement.
  const [agreed, setAgreed] = useState(false);
  const connected = status.data?.connection ?? null;

  return (
    <div className="space-y-5">
      <div className="space-y-1.5 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Connect the email you'll send from</h2>
        <p className="text-sm text-muted-foreground">
          DealInSec writes each message for you to read and approve. Connect your email and you can send an approved one in one click, from your own address. You still press send.
        </p>
      </div>

      {connected ? (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50/60 p-3 dark:border-emerald-900 dark:bg-emerald-950/30" data-testid="onboarding-email-connected">
          <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
          <div className="min-w-0">
            <p className="break-all text-sm font-medium">{connected.accountEmail} is connected</p>
            <p className="text-xs text-muted-foreground">You can change or disconnect it any time in Settings → Integrations.</p>
          </div>
        </div>
      ) : (
        <>
          <ConnectMailbox status={status.data} blocked={!agreed} busy={busy} idPrefix="onboarding" from="onboarding" />
          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
            <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-0.5" data-testid="onboarding-email-agree" />
            <span>
              I'll only write to people I have a genuine reason to contact, and I won't send spam, bulk unsolicited or harassing email.
              DealInSec never sends anything by itself: every message waits for me to approve the exact words.
            </span>
          </label>
        </>
      )}

      <div className="flex flex-col items-center gap-2">
        <Button type="button" variant={connected ? "default" : "ghost"} className={connected ? "gradient-btn h-11 w-full text-white" : "h-10 w-full text-muted-foreground"} onClick={onDone} disabled={busy} data-testid="onboarding-email-skip">
          {connected ? "Go to my workspace" : "Skip for now"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">Optional. You can do this later in Settings → Integrations, and you can always send by copying a message into your own email app.</p>
      </div>
    </div>
  );
}
