/**
 * Link credits on screen (rules and words: shared/link-credits.ts; server: server/billing/link-routes.ts):
 *   - useLinkCredits(): this workspace's balance and the packs on sale
 *   - <LinkCreditsProvider> + useBuyCredits(): one "Buy link credits" dialog for the whole app; openBuy() resolves true
 *     when credits were added, so a flow stopped by "no credits" can carry straight on
 *   - isNoCreditsError(e): the 402 a link route answers with when the workspace has no credit left
 *   - <LinkCreditsChip>: "3 links left · Buy more"
 * Nothing is shown for a workspace that isn't charged (unlimited, or outside India).
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Link2, Loader2, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { queryClient } from "@/lib/queryClient";
import { useLinkCreditCheckout } from "@/hooks/use-razorpay-checkout";
import { LINK_CREDIT_COPY, NO_LINK_CREDITS, linksLeftLabel, packLabel, type LinkCreditState } from "@shared/link-credits";

export const LINK_CREDITS_KEY = ["/api/link-credits"];

export function useLinkCredits() {
  const { user } = useAuth();
  return useQuery<LinkCreditState>({ queryKey: LINK_CREDITS_KEY, enabled: !!user, staleTime: 15_000 });
}

/** apiRequest throws "402: {json}"; true when it is the link routes' "no credits left". */
export function isNoCreditsError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  if (!msg.startsWith("402")) return false;
  try {
    return JSON.parse(msg.replace(/^\d{3}:\s*/, ""))?.code === NO_LINK_CREDITS;
  } catch {
    return false;
  }
}

type OpenBuy = (o?: { empty?: boolean }) => Promise<boolean>;
const BuyContext = createContext<OpenBuy | null>(null);

export function useBuyCredits(): OpenBuy {
  const ctx = useContext(BuyContext);
  return ctx ?? (async () => false);
}

const refresh = () => queryClient.invalidateQueries({ queryKey: LINK_CREDITS_KEY });

export function LinkCreditsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [empty, setEmpty] = useState(false);
  const resolver = useRef<((added: boolean) => void) | null>(null);

  const openBuy = useCallback<OpenBuy>((o = {}) => {
    setEmpty(!!o.empty);
    setOpen(true);
    void refresh();
    return new Promise<boolean>((resolve) => { resolver.current = resolve; });
  }, []);

  const settle = (added: boolean) => {
    setOpen(false);
    const r = resolver.current;
    resolver.current = null;
    r?.(added);
  };

  return (
    <BuyContext.Provider value={openBuy}>
      {children}
      <Dialog open={open} onOpenChange={(v) => { if (!v) settle(false); }}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-buy-credits">
          {open && <BuyCreditsBody empty={empty} onAdded={() => settle(true)} />}
        </DialogContent>
      </Dialog>
    </BuyContext.Provider>
  );
}

function BuyCreditsBody({ empty, onAdded }: { empty: boolean; onAdded: () => void }) {
  const { data, isLoading } = useLinkCredits();
  const { buy, busyPack } = useLinkCreditCheckout();
  const { toast } = useToast();
  const [waiting, setWaiting] = useState(false);
  const packs = data?.packs ?? [];
  const cheapestPer = packs.length ? Math.min(...packs.map((p) => p.priceRupees / p.units)) : 0;

  const onBuy = (pack: LinkCreditState["packs"][number]) => buy(pack, {
    onSuccess: async () => {
      await refresh();
      toast({ title: `${packLabel(pack.units)} added`, description: "You can send your link now." });
      onAdded();
    },
    onPending: async () => {
      setWaiting(true);
      // The webhook adds them in a moment: look again a few times, then let the person carry on.
      for (let i = 0; i < 6; i++) {
        await new Promise((r) => setTimeout(r, 2500));
        const before = data?.balance ?? 0;
        await refresh();
        const now = (queryClient.getQueryData(LINK_CREDITS_KEY) as LinkCreditState | undefined)?.balance ?? 0;
        if (now > before) { setWaiting(false); onAdded(); return; }
      }
      setWaiting(false);
      toast({ title: "Payment received", description: "Your credits will show in a few minutes. You'll also get a receipt by email." });
    },
    onError: (message, kind) => toast({ title: kind === "review" ? "We'll sort this out" : "Payment not done", description: message, variant: kind === "review" ? undefined : "destructive" }),
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-xl">{empty ? "You've used your free links" : "Buy link credits"}</DialogTitle>
        <DialogDescription>
          {LINK_CREDIT_COPY.rule} {empty ? "Buy more to send this link." : `You have ${linksLeftLabel(data?.balance ?? 0).toLowerCase()}.`}
        </DialogDescription>
      </DialogHeader>

      {isLoading ? (
        <div className="h-32 rounded-2xl bg-muted animate-pulse" />
      ) : !data?.canBuy ? (
        <p className="text-sm rounded-xl border bg-muted/40 p-4" data-testid="text-cannot-buy">
          {data && packs.length && !data.canBuy
            ? "Only your workspace owner can buy credits. Ask them to buy more, then try again."
            : "Buying credits isn't switched on yet. Please try again later."}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {packs.map((p) => {
            const best = packs.length > 1 && p.priceRupees / p.units === cheapestPer;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onBuy(p)}
                disabled={busyPack != null || waiting}
                className={`relative text-left rounded-2xl border p-4 transition hover:border-emerald-400 hover:shadow-md disabled:opacity-60 ${best ? "border-emerald-300 bg-emerald-50/60 ring-1 ring-emerald-200" : "bg-card"}`}
                data-testid={`button-buy-pack-${p.units}`}
              >
                {best && <span className="absolute -top-2.5 right-3 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">Best value</span>}
                <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-700"><Link2 className="h-4 w-4 text-emerald-600" />{packLabel(p.units)}</span>
                <span className="mt-1 block text-3xl font-extrabold tracking-tight">₹{p.priceRupees}</span>
                <span className="block text-xs text-muted-foreground">{p.units > 1 ? `₹${(p.priceRupees / p.units).toFixed(2).replace(/\.00$/, "")} a link` : "one link"}</span>
                <span className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white">
                  {busyPack === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Buy
                </span>
              </button>
            );
          })}
        </div>
      )}

      {waiting && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Confirming your payment…</p>}

      <ul className="space-y-1.5 text-sm text-slate-600">
        {[LINK_CREDIT_COPY.noCut, LINK_CREDIT_COPY.noMonthly, LINK_CREDIT_COPY.freeParts].map((t) => (
          <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{t}</li>
        ))}
      </ul>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" />Paid safely with Razorpay: UPI, card or net banking. One-time, no auto-debit.</p>
    </>
  );
}

/** "3 links left · Buy more" for a charged workspace; nothing otherwise. */
export function LinkCreditsChip({ className = "" }: { className?: string }) {
  const { data } = useLinkCredits();
  const openBuy = useBuyCredits();
  if (!data?.metered) return null;
  const low = data.balance <= 1;
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${low ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50/70 text-emerald-900"} ${className}`} data-testid="chip-link-credits">
      <Link2 className="h-3.5 w-3.5" />
      <span className="font-semibold" data-testid="text-links-left">{linksLeftLabel(data.balance)}</span>
      {data.canBuy && (
        <button type="button" onClick={() => void openBuy({ empty: data.balance <= 0 })} className="font-semibold underline-offset-2 hover:underline" data-testid="button-buy-more">
          · Buy more
        </button>
      )}
    </span>
  );
}

/** One quiet line before a deal's FIRST link is made: what it costs from the balance. */
export function LinkCostLine({ className = "" }: { className?: string }) {
  const { data } = useLinkCredits();
  if (!data?.metered) return null;
  return (
    <p className={`text-xs text-muted-foreground ${className}`} data-testid="text-link-cost">
      {data.balance > 0
        ? `Uses 1 link credit. You have ${data.balance} left.`
        : "You have no link credits left. You can buy more when you send."}
    </p>
  );
}

/**
 * The balance on every app screen, inside the navigation itself: the desktop top bar ("topnav") and a slim row on top
 * of the phone tab bar ("bar"). Both sit on the dark green nav surface. A workspace that is never charged (unlimited,
 * or outside India) reads "Unlimited links"; while the balance is loading nothing shows, so a wrong number never flashes.
 */
export function NavLinkCredits({ variant }: { variant: "topnav" | "bar" }) {
  const { data } = useLinkCredits();
  const openBuy = useBuyCredits();
  if (!data) return null;
  const unlimited = !data.metered;
  const empty = !unlimited && data.balance <= 0;
  const low = !unlimited && data.balance <= 1;
  const label = unlimited ? "Unlimited links" : linksLeftLabel(data.balance);
  const dot = (
    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${low ? "bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/40" : "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/30"}`} aria-hidden>
      <Link2 className="h-3.5 w-3.5" />
    </span>
  );
  const number = unlimited ? label : (
    <>
      <span className="tabular-nums font-bold text-white">{data.balance > 0 ? data.balance : "No"}</span>
      <span className="text-white/75">{data.balance === 1 ? " link left" : " links left"}</span>
    </>
  );
  const buy = !unlimited && data.canBuy && (
    <button type="button" onClick={() => void openBuy({ empty })} data-testid={`button-nav-buy-${variant}`}
      className={`shrink-0 rounded-full font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${low ? "bg-amber-300 text-amber-950 hover:bg-amber-200" : "bg-emerald-400 text-emerald-950 hover:bg-emerald-300"} ${variant === "bar" ? "h-7 px-3 text-xs" : "h-7 px-3 text-[13px]"}`}>
      {empty ? "Buy links" : "Buy more"}
    </button>
  );

  if (variant === "topnav") {
    return (
      <div className="flex h-9 items-center gap-2 rounded-full bg-white/[0.07] pl-1.5 pr-1 ring-1 ring-inset ring-white/15" data-testid="nav-link-credits" title={`${LINK_CREDIT_COPY.rule} ${LINK_CREDIT_COPY.freeParts}`}>
        {dot}
        <span className={`whitespace-nowrap text-sm ${unlimited ? "pr-2 font-semibold text-white/90" : ""}`} data-testid="text-nav-links-left">{number}</span>
        {buy}
      </div>
    );
  }
  return (
    <div className="dis-credit-strip mx-auto flex h-10 max-w-lg items-center justify-between gap-3 border-b border-white/10 px-4" data-testid="bar-link-credits">
      <span className="flex min-w-0 items-center gap-2 text-[13px]" data-testid="text-bar-links-left">
        {dot}
        <span className={`truncate ${unlimited ? "font-semibold text-white/90" : ""}`}>{number}</span>
      </span>
      {buy}
    </div>
  );
}
