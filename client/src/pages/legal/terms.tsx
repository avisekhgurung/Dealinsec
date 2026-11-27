import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-background">
      <header className="glass-header sticky top-0 z-40">
        <div className="flex items-center gap-3 px-4 py-4">
          <Link href="/">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <h1 className="text-xl font-bold">Terms of Service</h1>
        </div>
      </header>

      <main className="px-4 py-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert animate-fade-in">
        <p className="text-muted-foreground text-xs">Last updated: {CLIENT_FINDER_HIDDEN ? "28 November 2026" : "22 November 2026"}</p>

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
        {CLIENT_FINDER_HIDDEN ? (<>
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
        </>) : (<>
        <p>DealInSec provides tools to find clients and to run the work you win, including:</p>
        <ul>
          <li><strong>Client Radar</strong> — AI research of companies that may need your services, with sources, limited per plan (see Section 7).</li>
          <li><strong>AI drafts</strong> — First messages and answers written for you to read, edit and send yourself, limited per plan. Nothing is sent without your action.</li>
          <li><strong>Deal Management</strong> — Create and track client deals, on every plan, with no monthly cap.</li>
          <li><strong>Quotation Generation</strong> — Generate professional quotations, on every plan.</li>
          <li><strong>Agreement Generation</strong> — Create professionally formatted agreement documents from your deal data, on every plan. See Section 5 for what our electronic acceptance does and does not mean.</li>
          <li><strong>Invoice Generation &amp; Payment Tracking</strong> — Generate professional invoices and track payments (included on every plan).</li>
        </ul>

        </>)}

        <h2>5. Documents, Electronic Acceptance &amp; Signatures</h2>
        <ul>
          <li>
            DealInSec generates document templates from the information you enter. We are not a law
            firm, we do not provide legal advice, and we do not review, verify or guarantee the
            legal enforceability, adequacy or tax treatment of any document you generate. Have
            important agreements reviewed by a qualified professional.
          </li>
          {CLIENT_FINDER_HIDDEN ? (
          <li>
            <strong>What our e-signature is.</strong> Signing an agreement in DealInSec is an
            <em>electronic acceptance recorded with an audit record</em>. For you, we store the signature saved in
            your Settings when you sign. For your client, who signs on your link without an account, we store the
            name and email they give, the signature they type or draw, the time, their IP address and a
            fingerprint (hash) of the agreement they signed. Acceptance may also be recorded by uploading a
            signed copy.
          </li>
          ) : (
          <li>
            <strong>What our e-signature is.</strong> Marking an agreement as signed in DealInSec is an
            <em>electronic acceptance recorded with an audit record</em>: we store who accepted it, when,
            and the signature image held on that person's profile at that moment. Recipient acceptance
            may also be recorded by uploading a signed copy.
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

        {CLIENT_FINDER_HIDDEN ? (<>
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
        </>) : (<>
        <h2>6. AI Features (Nibo and Mika)</h2>
        <ul>
          <li>
            DealInSec's two AI helpers, Nibo (finds and researches clients) and Mika (writes messages), use
            a third-party large language model. To do a task you start, what it needs is sent to that
            provider for processing: your offer and ideal client, the businesses being researched and what
            their public websites say, your messages, and any client reply you paste.
          </li>
          <li>
            AI output can be wrong, incomplete or out of date. It is a suggestion, never advice — legal,
            tax, financial or otherwise. Check what the helpers find and write before you rely on it or
            send it to anyone.
          </li>
          <li>
            The helpers never send emails or messages on your behalf. A message goes out only when you
            send it yourself.
          </li>
          <li>
            The helpers only ever see data belonging to your organisation, subject to your own role
            permissions. The public assistant on our website has no access to any customer data at all.
          </li>
          <li>
            You must not enter or paste another person's sensitive personal data without a lawful basis
            for doing so.
          </li>
        </ul>

        </>)}

        {CLIENT_FINDER_HIDDEN ? (<>
        <h2>7. Price &amp; Payments</h2>
        <ul>
          <li><strong>DealInSec is free</strong>, with no card needed, in every country. There is no free trial and no paid plan on sale.</li>
          <li>If we offer a paid plan or pack in future, its price and what it includes will be shown before you pay. Payments to DealInSec are processed by Razorpay, are one-time payments for a fixed term, never auto-renew, and are listed in Indian Rupees (INR) inclusive of applicable taxes.</li>
          <li>A plan bought earlier keeps what it included until its paid term ends. It is non-transferable and tied to your account.</li>
        </ul>
        </>) : (<>
        <h2>7. Plans, Credits &amp; Payments</h2>
        <ul>
          <li><strong>No free trial</strong> — new accounts start on the free plan; DealInSec no longer offers a trial of DealInSec Pro. A trial granted before 18 October 2026 continues until its original end date: it has no monetary value, is non-transferable and ends automatically, and nothing is charged for it. Accounts created to obtain further trials could have that trial revoked or the account suspended.</li>
          <li>The free plan includes a small monthly sample of Client Radar research and AI drafts; the current amounts are shown on the pricing page and in the app. Unused allowance does not roll over.</li>
          <li><strong>DealInSec Starter</strong> (₹299/month) raises the research and drafting allowances to the Starter level, for one person, for the paid term, on the same terms as Pro. If you move to Pro or Agency before it ends, the time left is added to the new plan at its value (days of a lower-priced plan are worth fewer days of a higher-priced one). The same applies when you move from Pro to Agency.</li>
          <li><strong>DealInSec Pro</strong> (₹999/month) raises Client Radar to the Pro research allowance, adds AI outreach drafts and team members for the paid term. Deals, quotations, agreements, invoices and payment tracking are included on every plan, free of charge. Client Radar research is limited per plan and per day; no plan includes unlimited research or sending.</li>
          <li><strong>DealInSec Agency</strong> (₹2,999/month) raises the research and drafting allowances further and includes up to 10 team members, for the paid term, on the same terms as Pro.</li>
          <li><strong>Top-up packs</strong> are one-time purchases of extra Client Radar searches or AI drafts. They never renew, are used only after your plan's own allowance, and stay yours if your plan ends.</li>
          <li>All plans are one-time payments for a fixed term processed via our integrated Razorpay payment gateway — nothing auto-renews.</li>
          <li>Plans and credits are non-transferable and tied to your account.</li>
          <li>All prices are listed in Indian Rupees (INR) and inclusive of applicable taxes.</li>
        </ul>

        </>)}

        <h2>8. User Responsibilities</h2>
        <p>You agree to:</p>
        <ul>
          <li>Use the Platform only for lawful purposes and in compliance with all applicable Indian laws.</li>
          <li>Not impersonate any person or entity or misrepresent your affiliation.</li>
          <li>Not upload harmful, offensive, or illegal content.</li>
          <li>Not attempt to reverse-engineer, hack, or disrupt the Platform.</li>
          <li>Ensure that all deal information, {CLIENT_FINDER_HIDDEN ? "client details, payment details (such as your UPI ID)" : "brand details"}, and financial data you enter are accurate.</li>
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
            DealInSec is not a party to any agreement between you and {CLIENT_FINDER_HIDDEN ? "your clients" : "brands"}. We provide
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
          <li>{CLIENT_FINDER_HIDDEN ? "Upon termination, any remaining term of a plan bought earlier is forfeited and non-refundable." : "Upon termination, any remaining plan term or unused credits are forfeited and non-refundable."}</li>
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
