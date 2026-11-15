/**
 * Keep / Maybe / Reject on a prospect (shared/prospect-feedback.ts), on the card itself and in the brief. Reject asks
 * "why?" with one-tap reasons or the person's own words, and says plainly what it does: this company is not offered
 * again in later searches. Pressing the chosen answer again takes it back.
 */
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, CircleHelp, Loader2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { leadCall, leadError } from "@/lib/leads";
import { prospectUrl } from "@/lib/outbound";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { FEEDBACK_REASON_MAX, PROSPECT_FEEDBACK_LABEL, REJECT_REASON_CHOICES, type FeedbackRecord, type ProspectFeedback } from "@shared/prospect-feedback";

const ICON: Record<ProspectFeedback, typeof Check> = { keep: ThumbsUp, maybe: CircleHelp, reject: ThumbsDown };
const ON_TONE: Record<ProspectFeedback, string> = {
  keep: "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  maybe: "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300",
  reject: "border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-300",
};

export function ProspectVerdict({ prospectId, feedback, size = "card" }: { prospectId: number; feedback: FeedbackRecord | null | undefined; size?: "card" | "brief" }) {
  const { toast } = useToast();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const save = useMutation({
    mutationFn: (b: { value: ProspectFeedback | null; reason?: string | null }) => leadCall("POST", prospectUrl(prospectId, "feedback"), b),
    onSuccess: (_r, b) => {
      setAsking(false);
      setReason("");
      if (b.value) trackEvent("prospect_feedback", { value: b.value });
      if (b.value === "reject") toast({ title: "Rejected", description: "It won't be offered again in your future searches. Press Reject again to take it back." });
      void queryClient.invalidateQueries({ predicate: (k) => typeof k.queryKey[0] === "string" && (k.queryKey[0] as string).startsWith("/api/outbound") });
    },
    onError: (e) => toast({ title: "Couldn't save your answer", description: leadError(e), variant: "destructive" }),
  });
  const current = feedback?.value ?? null;
  const pick = (v: ProspectFeedback) => {
    if (current === v) return save.mutate({ value: null }); // the same answer again takes it back
    if (v === "reject") return setAsking(true);
    save.mutate({ value: v });
  };
  const small = size === "card";

  return (
    <div className="min-w-0 space-y-2" data-testid="prospect-verdict" data-state={current ?? "none"}>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Your verdict on this company">
        {(["keep", "maybe", "reject"] as const).map((v) => {
          const Icon = ICON[v];
          const on = current === v;
          return (
            <Button key={v} type="button" size="sm" variant="outline" aria-pressed={on} disabled={save.isPending}
              className={cn(small && "h-8 px-2.5 text-xs", on && ON_TONE[v])} onClick={() => pick(v)} data-testid={`verdict-${v}`}>
              {save.isPending && save.variables?.value === v ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Icon className="mr-1 h-3.5 w-3.5" aria-hidden />}
              {PROSPECT_FEEDBACK_LABEL[v]}
            </Button>
          );
        })}
      </div>
      {current === "reject" && feedback?.reason && !asking && (
        <p className="break-words text-xs text-muted-foreground" data-testid="verdict-reason">You rejected it: {feedback.reason}</p>
      )}
      {asking && (
        <div className="space-y-2 rounded-xl border bg-muted/30 p-3" data-testid="verdict-reject-panel">
          <p className="text-xs font-semibold">Why reject it? <span className="font-normal text-muted-foreground">(optional)</span></p>
          <div className="flex flex-wrap gap-1.5">
            {REJECT_REASON_CHOICES.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} aria-pressed={reason === r}
                className={cn("rounded-full border px-2.5 py-1 text-xs", reason === r ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>{r}</button>
            ))}
          </div>
          <Input value={reason} onChange={(e) => setReason(e.target.value.slice(0, FEEDBACK_REASON_MAX))} placeholder="Or say it in your own words" className="h-9 text-sm" aria-label="Reason for rejecting" data-testid="verdict-reason-input" />
          <p className="text-[11px] text-muted-foreground">It won't be offered again in your future searches. You can take it back any time.</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="destructive" disabled={save.isPending} onClick={() => save.mutate({ value: "reject", reason: reason.trim() || null })} data-testid="verdict-reject-confirm">
              {save.isPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden /> : null}Reject
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => { setAsking(false); setReason(""); }}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}
