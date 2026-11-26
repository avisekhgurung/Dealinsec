/**
 * "Email these in bulk" above a search's results: the companies with an email address go into a new Bulk email
 * campaign (POST /api/campaigns/from-prospects), Mika starts writing to each one, and the person lands on the campaign
 * to look the emails over and start sending from their own address. Nothing is approved or sent by this button.
 */
import { useMutation } from "@tanstack/react-query";
import { Loader2, Mails } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { leadCall, leadError } from "@/lib/leads";
import type { ProspectCard } from "@/lib/outbound";
import { queryClient } from "@/lib/queryClient";

/** A company that can be emailed: not set aside, and an address was found for it (a named person's, or the company's own). */
export const emailable = (p: ProspectCard) => !p.rejectReason && (p.contact === "verified" || (p.inbox ?? null) !== null);

export function BulkEmailBar({ prospects, canEdit }: { prospects: ProspectCard[]; canEdit: boolean }) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const ready = prospects.filter(emailable);
  const start = useMutation({
    mutationFn: () => leadCall<{ campaign: { id: number }; added: number; noEmail: number; setAside: number }>("POST", "/api/campaigns/from-prospects", { prospectIds: ready.map((p) => p.id) }),
    onSuccess: (r) => {
      trackEvent("bulk_email_started", { companies: r.added });
      void queryClient.invalidateQueries({ predicate: (k) => typeof k.queryKey[0] === "string" && ((k.queryKey[0] as string).startsWith("/api/campaigns") || (k.queryKey[0] as string).startsWith("/api/outbound") || (k.queryKey[0] as string).startsWith("/api/leads")) });
      toast({ title: `Mika is writing ${r.added} ${r.added === 1 ? "email" : "emails"}`, description: "Look them over, then press Approve all and start sending." });
      navigate(`/outbound?view=campaigns&campaign=${r.campaign.id}`);
    },
    onError: (e) => toast({ title: "Couldn't start the bulk email", description: leadError(e), variant: "destructive" }),
  });
  if (!canEdit || ready.length === 0) return null;
  const n = ready.length;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/[0.06] p-4 shadow-sm" data-testid="bulk-email-bar">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm" aria-hidden><Mails className="h-4 w-4" /></span>
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-semibold">Email these in bulk</p>
        <p className="text-xs text-muted-foreground">
          {n} of {prospects.length} {prospects.length === 1 ? "company has" : "companies have"} an email address. Mika writes to each one, you look them over once, then they go out from your own email, about 30 a day. Each email uses one AI draft.
        </p>
      </div>
      <Button size="sm" className="min-h-11 bg-gradient-to-r from-sky-600 to-indigo-600 text-white hover:from-sky-700 hover:to-indigo-700 sm:min-h-8" disabled={start.isPending}
        onClick={() => { if (window.confirm(`Mika writes an email to each of these ${n} ${n === 1 ? "company" : "companies"}. Nothing is sent until you approve them. Start?`)) start.mutate(); }} data-testid="bulk-email-start">
        {start.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}Write {n} {n === 1 ? "email" : "emails"}
      </Button>
    </div>
  );
}
