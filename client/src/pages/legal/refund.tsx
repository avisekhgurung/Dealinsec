import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";

export default function RefundPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <header className="glass-header sticky top-0 z-40">
        <div className="flex items-center gap-3 px-4 py-4">
          <Link href="/">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <h1 className="text-xl font-bold">Refund Policy</h1>
        </div>
      </header>

      <main className="px-4 py-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert animate-fade-in">
        <p className="text-muted-foreground text-xs">Last updated: {CLIENT_FINDER_HIDDEN ? "28 November 2026" : "22 November 2026"}</p>

        <p>
          This Refund Policy applies to all purchases made on DealInSec ("Platform"),
          operated by DealInSec, a sole proprietorship of Avisekh Gurung ("we", "us").
        </p>

        {CLIENT_FINDER_HIDDEN ? (<>
        <h2>1. What You Purchase</h2>
        <p>
          DealInSec is free, and no paid plan or pack is on sale right now. This policy covers any plan or
          pack bought earlier, and any paid product we offer in future, at the price shown when it is bought.
        </p>
        <p>
          Payments your clients make to you through your one link go straight to you, not to DealInSec, so
          refunds of those payments are between you and your client.
        </p>
        </>) : (<>
        <h2>1. What You Purchase</h2>
        <p>
          DealInSec offers the following paid products (prices as displayed at the time
          of purchase):
        </p>
        <ul>
          <li><strong>DealInSec Starter (₹299 a month)</strong>: the Starter allowance of researched client leads and AI drafts, for one person, for 1 month.</li>
          <li><strong>DealInSec Pro (₹999 a month)</strong>: Client Radar with the Pro allowance of researched client leads, the Pro AI-draft allowance and up to 3 team members, for 1 month. The deal-to-invoice flow is free on every plan and is not part of what Pro charges for.</li>
          <li><strong>DealInSec Agency (₹2,999 a month)</strong>: the larger Agency allowance of researched client leads and AI drafts and up to 10 team members, for 1 month.</li>
          <li><strong>Top-up packs</strong>: one-time packs of extra Client Radar searches or AI drafts, with the size and price shown before you pay.</li>
          <li><strong>Extra team seats (₹99 per seat a month)</strong>: an add-on for Pro and Agency.</li>
          <li>Pro Annual purchased before October 2026 remains valid for its paid term; it is no longer sold.</li>
        </ul>
        <p>
          All plans are <strong>one-time payments</strong> for a fixed term. Nothing
          auto-renews and no auto-debit mandate is created.
        </p>

        </>)}

        <h2>2. Refund Eligibility</h2>
        <table>
          <thead>
            <tr><th>Scenario</th><th>Refund</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>{CLIENT_FINDER_HIDDEN ? "Plan or pack purchased but none of what it adds has been used during the term" : "Plan or pack purchased but none of what it adds has been used (no researched leads or AI drafts beyond the free plan's during the term)"}</td>
              <td><strong>Full refund</strong> — request within 7 days of purchase</td>
            </tr>
            <tr>
              <td>Plan or pack purchased and what it adds has been used</td>
              <td><strong>No refund</strong> — the service has been consumed</td>
            </tr>
            <tr>
              <td>{CLIENT_FINDER_HIDDEN ? "Something you paid for failed because of a platform bug" : "A paid search or AI draft failed or was wrong because of a platform bug"}</td>
              <td><strong>Term extension or replacement</strong> granted after verification</td>
            </tr>
          </tbody>
        </table>
        <p>
          When a refund is processed, the corresponding plan term is
          revoked from the account.
        </p>

        <h3>Failed Payments</h3>
        <p>
          If money was debited from your account but your plan was not activated (e.g., due
          to a payment gateway error), we will:
        </p>
        <ul>
          <li>Automatically reconcile within 24–48 hours, or</li>
          <li>Process a full refund to your original payment method within 5–7 business days.</li>
        </ul>

        {CLIENT_FINDER_HIDDEN ? (<>
        <h2>3. Free Use</h2>
        <p>
          DealInSec is free. No paid plan is sold right now, so we charge you nothing and there is nothing to
          refund. The free features have no money value and cannot be exchanged for cash.
        </p>
        </>) : (<>
        <h2>3. Free Plan Allowance</h2>
        <p>
          The free plan's monthly sample of Client Radar research and AI drafts is granted at no charge, is
          non-refundable, has no monetary value, and cannot be exchanged for cash. Deals, quotations,
          agreements and invoices are free on every plan.
          Unused monthly allowance does not roll over.
        </p>
        <p>
          DealInSec no longer offers a trial of Pro. A trial granted before 18 October 2026
          was free of charge and has no monetary value — nothing was billed for it, so
          nothing about it is refundable. It ends automatically on its original expiry date;
          unused trial days are not credited against a later purchase. Documents created
          during it remain accessible after it ends.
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
          Plans are <strong>one-time payments for a fixed term</strong> — there is no
          recurring billing to cancel. Your plan simply ends at the end of its term unless
          you choose to renew, and your account then returns to the free plan.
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
