/**
 * "Write message" on a company found by Client Radar: one press from the card to its message page
 * (/leads/:id/outreach), where the message is drafted and then copied or opened in Gmail, the email app, WhatsApp or
 * LinkedIn. A company that isn't in Leads yet is added first (the normal path, with its evidence), because a message
 * is always written about a saved lead: that is where do-not-contact and the fit check live.
 */
import { useMutation } from "@tanstack/react-query";
import { Loader2, PenLine } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { leadCall, leadError } from "@/lib/leads";
import { prospectUrl } from "@/lib/outbound";
import { queryClient } from "@/lib/queryClient";

export function WriteMessageButton({ prospectId, leadId, contactFindingId, size = "sm", testId = "prospect-message" }: {
  prospectId: number; leadId: number | null | undefined;
  /** The person chosen in the brief, so their name (and address, when usable) goes onto the lead. */
  contactFindingId?: number | null; size?: "sm" | "default"; testId?: string;
}) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const add = useMutation({
    mutationFn: () => leadCall<{ leadId: number; existing: boolean }>("POST", prospectUrl(prospectId, "lead"), contactFindingId ? { contactFindingId } : {}),
    onSuccess: (r) => {
      if (!r.existing) trackEvent("lead_created", { source: "outbound" });
      trackEvent("write_message_opened", { from: "radar" });
      void queryClient.invalidateQueries({ predicate: (k) => typeof k.queryKey[0] === "string" && ((k.queryKey[0] as string).startsWith("/api/outbound") || (k.queryKey[0] as string).startsWith("/api/leads")) });
      navigate(`/leads/${r.leadId}/outreach`);
    },
    onError: (e) => toast({ title: "Couldn't open the message page", description: leadError(e), variant: "destructive" }),
  });
  if (leadId) {
    return <Button size={size} asChild data-testid={testId}><Link href={`/leads/${leadId}/outreach`}><PenLine className="mr-1.5 h-3.5 w-3.5" aria-hidden />Write message</Link></Button>;
  }
  return (
    <Button size={size} onClick={() => add.mutate()} disabled={add.isPending} data-testid={testId}>
      {add.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <PenLine className="mr-1.5 h-3.5 w-3.5" aria-hidden />}Write message
    </Button>
  );
}
