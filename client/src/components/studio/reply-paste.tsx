/**
 * "They replied": paste what the client wrote (shared/reply-intent.ts). DealInSec never reads the person's inbox, so
 * this is how it learns about a reply and what it asks for. The pasted words are read by fixed rules on the server
 * (nothing stored, no model) and the guess is shown for the person to correct. Recording stops the follow-ups; only
 * "Record and draft my answer" sends the pasted words to the model, and that button says what it costs.
 *
 * Pasting is optional: with the box empty, Record does what "They replied" always did.
 */
import { useEffect, useRef, useState } from "react";
import { Loader2, MessageSquareReply, Sparkles } from "lucide-react";
import { REPLY_ANSWER_HINT, REPLY_INTENTS, REPLY_INTENT_LABEL, REPLY_TEXT_MAX, REPLY_TEXT_MIN, effectSentence, intentEffect, type ReplyIntent } from "@shared/reply-intent";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { leadCall, leadError, messageUrl, refreshLeads } from "@/lib/leads";
import { replyAnswerUrl, replyReadUrl, type ReplyAnswerResult } from "@/lib/studio";
import { cn } from "@/lib/utils";

/** The choices a person is offered, in the order people meet them. */
const CHOICES: ReplyIntent[] = ["interested", "meeting", "question", "price", "proposal", "wrong_person", "not_now", "not_interested", "opt_out", "out_of_office", "unclear"];

export interface ReplyPasteProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  leadId: number;
  company: string;
  /** The sent email they answered, when one is recorded as sent. Null: the message was handed over (copied or opened) and is recorded as sent with the reply. */
  sentId: number | null;
  refresh: () => void;
}

export function ReplyPasteDialog(p: ReplyPasteProps) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [intent, setIntent] = useState<ReplyIntent | null>(null);
  /** The person picked one themselves: a later reading of the text no longer overrides it. */
  const [chosen, setChosen] = useState(false);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState<"record" | "draft" | null>(null);
  const seq = useRef(0);
  const pasted = text.trim();
  const hasText = pasted.length >= REPLY_TEXT_MIN;

  useEffect(() => { if (p.open) { setText(""); setIntent(null); setChosen(false); setBusy(null); } }, [p.open]);

  // Read the pasted words once typing stops (fixed rules on the server; nothing is stored).
  useEffect(() => {
    if (!p.open || chosen || !hasText) { if (!hasText && !chosen) setIntent(null); return; }
    const mine = ++seq.current;
    const t = setTimeout(() => {
      setReading(true);
      leadCall<{ intent: ReplyIntent }>("POST", replyReadUrl(p.leadId), { text: pasted.slice(0, REPLY_TEXT_MAX) })
        .then((r) => { if (mine === seq.current && (REPLY_INTENTS as readonly string[]).includes(r.intent)) setIntent(r.intent); })
        .catch(() => { if (mine === seq.current) setIntent((v) => v ?? "unclear"); })
        .finally(() => { if (mine === seq.current) setReading(false); });
    }, 500);
    return () => clearTimeout(t);
  }, [pasted, p.open, chosen, hasText, p.leadId]);

  const effect = intent ? intentEffect(intent) : null;
  const canAnswer = hasText && !!effect?.answer;
  const done = () => { void refreshLeads(); p.refresh(); p.onOpenChange(false); };

  const record = async (draft: boolean) => {
    setBusy(draft ? "draft" : "record");
    try {
      // Nothing pasted: the plain record, as before (needs a message already recorded as sent).
      if (!hasText) {
        if (!p.sentId) { toast({ title: "Paste their reply first", description: "This message isn't recorded as sent yet. Paste what they wrote and DealInSec records both." , variant: "destructive" }); return; }
        await leadCall("POST", messageUrl(p.sentId, "outcome"), { outcome: "replied" });
        toast({ title: "Recorded: they replied", description: `No more follow-ups go to ${p.company}.` });
        done();
        return;
      }
      const r = await leadCall<ReplyAnswerResult>("POST", replyAnswerUrl(p.leadId), { text: pasted.slice(0, REPLY_TEXT_MAX), intent: intent ?? "unclear", draft });
      if (r.recorded === "none") toast({ title: "Nothing changed", description: `An auto-reply isn't an answer. Follow-ups to ${p.company} stay planned.` });
      else if (r.recorded === "opted_out") toast({ title: "Marked do-not-contact", description: `Nothing more goes to ${p.company}.` });
      else if (r.message) toast({ title: "Recorded, and your answer is written", description: "Read it, change what you like, then send it." });
      else if (r.draftProblem) toast({ title: "Recorded: they replied", description: r.draftProblem.message, variant: "destructive" });
      else toast({ title: "Recorded: they replied", description: `No more follow-ups go to ${p.company}.` });
      done();
    } catch (e) {
      toast({ title: "Couldn't record it", description: leadError(e), variant: "destructive" });
    } finally { setBusy(null); }
  };

  return (
    <Dialog open={p.open} onOpenChange={(v) => { if (!busy) p.onOpenChange(v); }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg" data-testid="reply-paste">
        <DialogHeader>
          <DialogTitle>{p.company} replied</DialogTitle>
          <DialogDescription>
            Paste what they wrote. DealInSec can't read your inbox, so this is how it knows. It stops the follow-ups, and Mika can write your answer.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="reply-paste-text" className="text-sm font-medium">Their reply <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Textarea id="reply-paste-text" value={text} onChange={(e) => setText(e.target.value.slice(0, REPLY_TEXT_MAX))} rows={6} placeholder="Paste their email here…" disabled={!!busy} data-testid="reply-paste-text" />
            <p className="text-xs text-muted-foreground">Only the first lines are kept on the lead as a note. Paste just their words, not the whole thread.</p>
          </div>

          {hasText && (
            <div className="space-y-2" data-testid="reply-paste-intent">
              <p className="flex items-center gap-2 text-sm font-medium">
                What is it about?
                {reading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Reading it" />}
                {!reading && intent && !chosen && <span className="text-xs font-normal text-muted-foreground">DealInSec's guess. Change it if it's wrong.</span>}
              </p>
              <div role="radiogroup" aria-label="What their reply is about" className="flex flex-wrap gap-1.5">
                {CHOICES.map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={intent === c} disabled={!!busy} onClick={() => { setIntent(c); setChosen(true); }}
                    className={cn("min-h-[36px] rounded-full border px-3 py-1 text-xs", intent === c ? "border-primary bg-primary/10 font-semibold text-foreground" : "text-muted-foreground hover:bg-muted")}
                    data-testid={`reply-intent-${c}`}>{REPLY_INTENT_LABEL[c]}</button>
                ))}
              </div>
              {intent && (
                <div className={cn("rounded-lg border p-2.5 text-xs", intent === "opt_out" ? "border-destructive/40 bg-destructive/5" : "border-border/70 bg-muted/30")} data-testid="reply-paste-effect">
                  <p><span className="font-semibold">When you record it:</span> {effectSentence(intent, p.company)}{!p.sentId && effect?.record !== "none" ? " Your message is recorded as sent, too." : ""}</p>
                  {REPLY_ANSWER_HINT[intent] && <p className="mt-1 text-muted-foreground"><span className="font-semibold text-foreground">Mika's answer:</span> {REPLY_ANSWER_HINT[intent]}</p>}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
          {canAnswer && (
            <Button onClick={() => void record(true)} disabled={!!busy || reading} data-testid="reply-paste-draft">
              {busy === "draft" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Sparkles className="mr-1.5 h-4 w-4" />}Record and draft my answer
            </Button>
          )}
          <Button variant={canAnswer ? "outline" : "default"} onClick={() => void record(false)} disabled={!!busy || reading || (hasText && !intent)} data-testid="reply-paste-record">
            {busy === "record" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin motion-reduce:animate-none" /> : <MessageSquareReply className="mr-1.5 h-4 w-4" />}
            {!hasText ? "Just record that they replied" : intent === "opt_out" ? "Mark do-not-contact" : intent === "out_of_office" ? "It's an auto-reply: change nothing" : "Record their reply"}
          </Button>
          {canAnswer && <p className="text-xs text-muted-foreground" data-testid="reply-paste-cost">Drafting uses 1 of your plan's AI drafts, and sends the pasted reply to the AI that writes for you. You read and send the answer yourself.</p>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
