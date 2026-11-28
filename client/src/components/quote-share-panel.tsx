/**
 * "Share with {party}" — creates/shows/revokes the public quotation link for
 * one deal. Talks only to /api/deals/:id/quote/share*, never touches the
 * public endpoints (those are for the client's browser, unauthenticated).
 */
import { LINK_CREDITS_KEY, isNoCreditsError, useBuyCredits } from "@/components/link-credits";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { ArrowRight, Check, Copy, Link2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { WhatsAppShareButton } from "@/components/whatsapp-share";
import { quotationMessage } from "@shared/whatsapp-share";
import { Link } from "wouter";

interface ShareStatus {
  active: boolean;
  /** Part of the deal's one client link: managed on the deal page. */
  oneLink?: boolean;
  token?: string;
  url?: string;
  sharedAt?: string | null;
  viewCount?: number;
  acceptedAt?: string | null;
}

export function QuoteSharePanel({ dealId, party = "client" }: { dealId: number; party?: string }) {
  const Party = party.charAt(0).toUpperCase() + party.slice(1);
  const { toast } = useToast();
  const openBuy = useBuyCredits();
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const key = ["/api/deals", dealId, "quote", "share"];

  const { data, isLoading } = useQuery<ShareStatus>({
    queryKey: key,
    queryFn: getQueryFn({ on401: "returnNull" }) as any,
  });

  const create = useMutation({
    mutationFn: async () => (await apiRequest("POST", `/api/deals/${dealId}/quote/share`, {})).json(),
    onSuccess: (d) => {
      qc.setQueryData(key, d);
      qc.invalidateQueries({ queryKey: LINK_CREDITS_KEY });
      trackEvent("quotation_shared");
      trackEvent("quotation_sent", { channel: "link" });
    },
    onError: async (e: any) => {
      if (isNoCreditsError(e)) { if (await openBuy({ empty: true })) create.mutate(); return; }
      toast({ title: e?.message || "Couldn't create the share link.", variant: "destructive" });
    },
  });

  const revoke = useMutation({
    mutationFn: async () => (await apiRequest("POST", `/api/deals/${dealId}/quote/share/revoke`, {})).json(),
    onSuccess: (d) => qc.setQueryData(key, d),
  });

  const copyLink = () => {
    if (!data?.url) return;
    const full = `${window.location.origin}${data.url}`;
    navigator.clipboard?.writeText(full).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (isLoading) return null;

  if (data?.oneLink) {
    return (
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4" data-testid="quote-share-panel-one-link">
        <p className="flex items-center gap-1.5 text-sm font-semibold mb-1">
          <Link2 className="w-4 h-4 text-emerald-600" /> Part of your client link
        </p>
        <p className="text-xs text-muted-foreground mb-3">
          Your {party} sees this quote on the one link you sent. Change or share it on the deal page.
        </p>
        <Link href={`/deals/${dealId}`}>
          <Button size="sm" variant="outline" className="h-8" data-testid="button-open-deal-link">
            Open the deal <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4" data-testid="quote-share-panel">
      <p className="flex items-center gap-1.5 text-sm font-semibold mb-1">
        <Link2 className="w-4 h-4 text-emerald-600" /> Share with client
      </p>
      <p className="text-xs text-muted-foreground mb-3">
        A link your {party} can open without an account — no PAN, GSTIN or bank details shown.
      </p>

      {data?.active ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={`${window.location.origin}${data.url}`}
              className="flex-1 h-9 rounded-md border border-input bg-muted/40 px-2.5 text-xs font-mono truncate"
              data-testid="quote-share-link"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button size="sm" variant="outline" className="h-9 shrink-0" onClick={copyLink} data-testid="button-copy-share-link">
              {copied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
              {copied ? "Copied" : `Copy ${Party} Link`}
            </Button>
          </div>
          <WhatsAppShareButton what="quotation" className="h-8" message={quotationMessage({ url: `${window.location.origin}${data.url}` })} />
          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                data.acceptedAt
                  ? "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                  : (data.viewCount ?? 0) > 0
                  ? "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                  : "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
              }`}
              data-testid="quote-status-badge"
            >
              {data.acceptedAt ? (
                <><ShieldCheck className="w-3 h-3" /> Accepted</>
              ) : (data.viewCount ?? 0) > 0 ? (
                "Viewed"
              ) : (
                "Shared"
              )}
            </span>
            <span className="text-[11px] text-muted-foreground">{data.viewCount ?? 0} view{data.viewCount === 1 ? "" : "s"}</span>
            <button
              type="button"
              onClick={() => revoke.mutate()}
              disabled={revoke.isPending}
              className="flex items-center gap-1 text-[11px] text-rose-600 hover:underline disabled:opacity-50"
              data-testid="button-revoke-share-link"
            >
              {revoke.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3 h-3" />} Revoke
            </button>
          </div>

          {data.acceptedAt && (
            <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Next action</p>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate">{new Date(data.acceptedAt).toLocaleString()}</p>
              </div>
              <Link href={`/deals/${dealId}/contract`}>
                <Button size="sm" className="h-8 text-xs font-bold gradient-btn text-white shrink-0" data-testid="button-create-agreement-from-quote">
                  Create Agreement <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      ) : (
        <Button size="sm" onClick={() => create.mutate()} disabled={create.isPending} className="gradient-btn text-white" data-testid="button-create-share-link">
          {create.isPending ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5 mr-1.5" />}
          {create.isPending ? "Creating…" : `Create ${party} link`}
        </Button>
      )}
    </div>
  );
}
