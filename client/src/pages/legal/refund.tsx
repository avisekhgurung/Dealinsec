import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RefundPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <header className="glass-header sticky top-0 z-40">
        <div className="flex items-center gap-3 px-4 py-4">
          {/* One named link styled as a button (a button inside a link has no name for a screen reader). */}
          <Button asChild variant="ghost" size="icon">
            <Link href="/" aria-label="Back to home"><ArrowLeft className="w-5 h-5" aria-hidden /></Link>
          </Button>
          <h1 className="text-xl font-bold">Refund Policy</h1>
        </div>
      </header>

      <main className="px-4 py-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert animate-fade-in">
        <p className="text-slate-600 text-xs">Last updated: 28 November 2026</p>

        <p>
          This Refund Policy applies to all purchases made on DealInSec ("Platform"),
          operated by DealInSec, a sole proprietorship of Avisekh Gurung ("we", "us").
        </p>

        {(<>
        <h2>1. What You Purchase</h2>
        <p>
          You buy link credits: one credit makes one new deal link. Your first 5 credits are free. More are
          sold as one-time packs at the price shown when you buy. This policy also covers any plan or pack
          bought earlier.
        </p>
        <p>
          Payments your clients make to you through your one link go straight to you, not to DealInSec, so
          refunds of those payments are between you and your client.
        </p>
        </>)}

        <h2>2. Refund Eligibility</h2>
        <table>
          <thead>
            <tr><th>Scenario</th><th>Refund</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Credit pack bought, and none of its credits used</td>
              <td><strong>Full refund</strong> — request within 7 days of purchase</td>
            </tr>
            <tr>
              <td>Credit pack bought, and some or all of its credits used</td>
              <td><strong>No refund</strong> — the links have been made</td>
            </tr>
            <tr>
              <td>A credit was used but the link failed because of a platform bug</td>
              <td><strong>Credit given back</strong> after verification</td>
            </tr>
          </tbody>
        </table>
        <p>
          When a refund is processed, the credits of that pack are removed from your workspace. Free
          credits are used before bought ones.
        </p>

        <h3>Failed Payments</h3>
        <p>
          If money was debited from your account but your credits were not added (e.g., due
          to a payment gateway error), we will:
        </p>
        <ul>
          <li>Automatically reconcile within 24–48 hours, or</li>
          <li>Process a full refund to your original payment method within 5–7 business days.</li>
        </ul>

        {(<>
        <h2>3. Free Credits</h2>
        <p>
          The 5 free credits cost you nothing, so there is nothing to refund. Free credits have no money
          value and cannot be exchanged for cash.
        </p>
        </>)}

        <h2>4. How to Request a Refund</h2>
        <ol>
          <li>Email <strong>support@dealinsec.com</strong> with the subject line "Refund Request".</li>
          <li>Include your registered email address and Razorpay payment ID.</li>
          <li>We will acknowledge your request within 48 hours.</li>
          <li>Approved refunds are processed within <strong>5–7 business days</strong> to your original payment method.</li>
        </ol>

        <h2>5. Cancellation</h2>
        <p>
          Credit packs are <strong>one-time payments</strong>. There is no monthly plan and no
          recurring billing to cancel. Credits do not expire.
        </p>

        <h2>6. Chargebacks</h2>
        <p>
          If you initiate a chargeback/dispute with your bank without first contacting us,
          we reserve the right to suspend your account pending investigation. We encourage
          you to reach out to us first — we are committed to resolving issues quickly.
        </p>

        <h2>7. Contact Us</h2>
        <p>
          For refund-related queries:<br />
          <strong>Email:</strong> support@dealinsec.com<br />
          <strong>Response time:</strong> Within 48 hours<br />
          <strong>Address:</strong> DealInSec (proprietor: Avisekh Gurung), Darjeeling, West Bengal 734101, India
        </p>
      </main>
    </div>
  );
}
