import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-background">
      <header className="glass-header sticky top-0 z-40">
        <div className="flex items-center gap-3 px-4 py-4">
          {/* One named link styled as a button (a button inside a link has no name for a screen reader). */}
          <Button asChild variant="ghost" size="icon">
            <Link href="/" aria-label="Back to home"><ArrowLeft className="w-5 h-5" aria-hidden /></Link>
          </Button>
          <h1 className="text-xl font-bold">Terms of Service</h1>
        </div>
      </header>

      <main className="px-4 py-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert animate-fade-in">
        <p className="text-slate-600 text-xs">Last updated: 28 November 2026</p>

        <h2>1. Acceptance of Terms</h2>
        <p>
          By accessing or using DealInSec ("Platform"), operated by DealInSec, a sole proprietorship of Avisekh Gurung
          ("Company", "we", "us"), you agree to be bound by these Terms of Service. If you
          do not agree, do not use the Platform.
        </p>

        <p>
          <strong>Who you are contracting with.</strong> DealInSec is operated as a sole
          proprietorship by Avisekh Gurung, at Darjeeling, West Bengal 734101, India. It is not a
          company or LLP, and no separate corporate entity exists behind it. Your contract is with
          the proprietor personally. Questions: support@dealinsec.com.
        </p>

        <h2>2. Eligibility</h2>
        <p>
          You must be at least 18 years old and legally capable of entering into contracts
          under the Indian Contract Act, 1872. By using the Platform, you represent that you
          meet these requirements.
        </p>

        <h2>3. Account Registration</h2>
        <ul>
          <li>You must provide accurate, current, and complete information during registration.</li>
          <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
          <li>You are responsible for all activities that occur under your account.</li>
          <li>Notify us immediately of any unauthorised use of your account.</li>
        </ul>

        <h2>4. Platform Services</h2>
        {(<>
        <p>DealInSec gives you one link for each deal. Your client opens it on any device, with no account, and in one place:</p>
        <ul>
          <li><strong>Quotation</strong> — sees your quotation and accepts it online.</li>
          <li><strong>Agreement</strong> — signs the agreement made from your deal data. See Section 5 for what our electronic acceptance does and does not mean.</li>
          <li><strong>Advance</strong> — sees how to pay the advance: your UPI ID (with buttons for UPI apps and a QR code) or your own payment link.</li>
          <li><strong>Invoices</strong> — once you confirm the advance, sees and downloads the invoices you issued for the deal.</li>
        </ul>
        <p>You can also create and track deals, quotations, agreements and invoices in your workspace.</p>
        <p>
          <strong>Your client's money goes straight to you.</strong> DealInSec never collects, holds,
          processes or verifies payments between you and your client, and takes no cut. "I have paid" on
          the link is your client's own statement; an advance is marked received only when you confirm it.
          Checking that the money reached you is your responsibility.
        </p>
        </>)}

        <h2>5. Documents, Electronic Acceptance &amp; Signatures</h2>
        <ul>
          <li>
            DealInSec generates document templates from the information you enter. We are not a law
            firm, we do not provide legal advice, and we do not review, verify or guarantee the
            legal enforceability, adequacy or tax treatment of any document you generate. Have
            important agreements reviewed by a qualified professional.
          </li>
          {(
          <li>
            <strong>What our e-signature is.</strong> Signing an agreement in DealInSec is an
            <em>electronic acceptance recorded with an audit record</em>. For you, we store the signature saved in
            your Settings when you sign. For your client, who signs on your link without an account, we store the
            name and email they give, the signature they type or draw, the time, their IP address and a
            fingerprint (hash) of the agreement they signed. Acceptance may also be recorded by uploading a
            signed copy.
          </li>
          )}
          <li>
            <strong>What it is not.</strong> It is <em>not</em> a Digital Signature Certificate issued by a
            Certifying Authority under Section 3 of the Information Technology Act, 2000, and it is not an
            Aadhaar-based eSign through a licensed eSign Service Provider. We make no claim that any
            document carries the statutory presumption attaching to those mechanisms. Where such a
            signature is required, execute the document through an appropriate provider or on paper.
          </li>
          <li>
            <strong>Invoices and tax.</strong> Invoices generated by DealInSec record the agreed contract
            value. Unless you use a document that expressly presents a GST computation, they are not tax
            invoices under Rule 46 of the CGST Rules, 2017. Charging, collecting, reporting and remitting
            GST, TDS and any other tax is entirely your responsibility.
          </li>
          <li>
            You are responsible for the accuracy of every figure, name, date and term in the documents you
            generate and send.
          </li>
        </ul>

        {(<>
        <h2>6. AI Features</h2>
        <ul>
          <li>
            Some features, such as checks and suggestions on a deal page, use a third-party large language
            model. Only what that feature needs is sent to the provider, and only when it runs. AI never
            sends anything to your client.
          </li>
          <li>
            AI output can be wrong, incomplete or out of date. It is a suggestion, never advice — legal,
            tax, financial or otherwise. Check it before you rely on it.
          </li>
        </ul>
        </>)}

        {(<>
        <h2>7. Price &amp; Payments</h2>
        <ul>
          <li><strong>DealInSec is priced in link credits.</strong> One credit makes one new deal link (the quote, agreement and advance request for one deal). Every new workspace gets 5 free credits, with no card needed. There is no free trial and no monthly plan.</li>
          <li>A credit is used once per deal, when its first client link is made. Editing the deal, making a fresh link for it, re-sending it, your client opening, accepting, signing or paying, invoices and reminders do not use credits.</li>
          <li>More credits can be bought in India as one-time packs, at the price shown before you pay. Payments to DealInSec are processed by Razorpay, never auto-renew, and are listed in Indian Rupees (INR) inclusive of applicable taxes. Credits do not expire. They belong to your workspace, are non-transferable and have no cash value.</li>
          <li>Workspaces outside India are not charged for links for now. If that changes, we will tell you before it does.</li>
          <li>DealInSec takes no cut of what your clients pay you. Their payments go straight to you, never through DealInSec.</li>
        </ul>
        </>)}

        <h2>8. User Responsibilities</h2>
        <p>You agree to:</p>
        <ul>
          <li>Use the Platform only for lawful purposes and in compliance with all applicable Indian laws.</li>
          <li>Not impersonate any person or entity or misrepresent your affiliation.</li>
          <li>Not upload harmful, offensive, or illegal content.</li>
          <li>Not attempt to reverse-engineer, hack, or disrupt the Platform.</li>
          <li>Ensure that all deal information, client details, payment details (such as your UPI ID), and financial data you enter are accurate.</li>
        </ul>

        <h2>9. Intellectual Property</h2>
        <p>
          All content, branding, design, code, and materials on the Platform are owned by
          Avisekh Gurung, proprietor of DealInSec, and protected under the Copyright Act, 1957 and the
          Trade Marks Act, 1999. You may not copy, reproduce, or distribute any part of
          the Platform without our prior written consent.
        </p>

        <h2>10. Limitation of Liability</h2>
        <ul>
          <li>The Platform is provided on an "as-is" and "as-available" basis.</li>
          <li>We do not guarantee uninterrupted or error-free service.</li>
          <li>
            DealInSec is not a party to any agreement between you and your clients. We provide
            tools to generate documents but do not guarantee their legal enforceability.
          </li>
          <li>
            To the maximum extent permitted by law, our total liability shall not exceed
            the amount you have paid us in the preceding 12 months.
          </li>
        </ul>

        <h2>11. Termination</h2>
        <ul>
          <li>You may delete your account at any time by contacting support.</li>
          <li>
            We may suspend or terminate your account if you violate these Terms, engage in
            fraudulent activity, or if required by law.
          </li>
          <li>Upon termination, any remaining term of a plan bought earlier is forfeited and non-refundable.</li>
        </ul>

        <h2>12. Dispute Resolution</h2>
        <p>
          Any disputes arising from these Terms shall be subject to the exclusive
          jurisdiction of the courts in Darjeeling, West Bengal, India. Disputes shall first
          be attempted to be resolved through good-faith negotiation for 30 days before
          initiating legal proceedings.
        </p>

        <h2>13. Modifications</h2>
        <p>
          We reserve the right to update these Terms at any time. Continued use of the
          Platform after changes constitutes acceptance of the revised Terms. We will
          notify registered users of material changes via email.
        </p>

        <h2>14. Contact Us</h2>
        <p>
          For questions about these Terms, contact us at:<br />
          <strong>Email:</strong> support@dealinsec.com<br />
          <strong>Address:</strong> DealInSec (proprietor: Avisekh Gurung), Darjeeling, West Bengal 734101, India
        </p>
      </main>
    </div>
  );
}
