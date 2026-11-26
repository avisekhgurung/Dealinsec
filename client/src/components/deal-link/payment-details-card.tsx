/**
 * Settings → Business: where clients pay the advance. The UPI ID (and optional payment link) is shown on the
 * client's deal link after they sign. Money goes straight to the freelancer; DealInSec never handles it.
 */
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { IndianRupee, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PermissionNote, SettingsSection } from "@/components/settings/section-card";
import { errorText, type PaymentDetails } from "@/lib/deal-link-api";

export function PaymentDetailsCard({ canEdit }: { canEdit: boolean }) {
  const { toast } = useToast();
  const { data, isLoading } = useQuery<PaymentDetails>({ queryKey: ["/api/payment-details"] });
  const [upiId, setUpiId] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [paymentLink, setPaymentLink] = useState("");
  useEffect(() => {
    if (!data) return;
    setUpiId(data.upiId ?? "");
    setPayeeName(data.payeeName ?? "");
    setPaymentLink(data.paymentLink ?? "");
  }, [data]);

  const save = useMutation({
    mutationFn: async () => (await apiRequest("PUT", "/api/payment-details", { upiId, payeeName, paymentLink })).json(),
    onSuccess: (d: PaymentDetails) => {
      queryClient.setQueryData(["/api/payment-details"], d);
      toast({ title: "Saved", description: "Clients will see this when paying the advance." });
    },
    onError: (e) => toast({ title: "Not saved", description: errorText(e), variant: "destructive" }),
  });

  return (
    <SettingsSection
      id="payment"
      testId="payment-details-card"
      title="Where clients pay you"
      icon={IndianRupee}
      description="Your client sees this after signing, to pay the advance. Money comes straight to you."
    >
      {isLoading ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : (
        <div className="space-y-4 max-w-md">
          <div className="space-y-1.5">
            <Label htmlFor="pay-upi">Your UPI ID</Label>
            <Input id="pay-upi" placeholder="e.g. rahul@okaxis" value={upiId} onChange={(e) => setUpiId(e.target.value)} disabled={!canEdit} autoCapitalize="none" autoCorrect="off" spellCheck={false} data-testid="input-upi-id" />
            <p className="text-xs text-muted-foreground">Find it in GPay, PhonePe or Paytm, in your profile.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-name">Name clients see</Label>
            <Input id="pay-name" placeholder="e.g. Rahul Designs" value={payeeName} onChange={(e) => setPayeeName(e.target.value)} disabled={!canEdit} data-testid="input-payee-name" />
            <p className="text-xs text-muted-foreground">Same name as your UPI account, so clients trust it.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-link">Payment link for foreign clients <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Input id="pay-link" placeholder="e.g. https://paypal.me/rahul" value={paymentLink} onChange={(e) => setPaymentLink(e.target.value)} disabled={!canEdit} autoCapitalize="none" autoCorrect="off" spellCheck={false} data-testid="input-payment-link" />
            <p className="text-xs text-muted-foreground">Your PayPal, Wise, Stripe, Razorpay or Payoneer link.</p>
          </div>
          {canEdit ? (
            <Button onClick={() => save.mutate()} disabled={save.isPending} className="gradient-btn text-white" data-testid="button-save-payment-details">
              {save.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Save
            </Button>
          ) : (
            <PermissionNote>Only the Owner or an Admin can change where clients pay.</PermissionNote>
          )}
        </div>
      )}
    </SettingsSection>
  );
}
