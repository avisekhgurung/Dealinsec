import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CLIENT_FINDER_HIDDEN } from "@shared/flags";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <header className="glass-header sticky top-0 z-40">
        <div className="flex items-center gap-3 px-4 py-4">
          <Link href="/">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
          </Link>
          <h1 className="text-xl font-bold">Privacy Policy</h1>
        </div>
      </header>

      <main className="px-4 py-8 max-w-2xl mx-auto prose prose-sm dark:prose-invert animate-fade-in">
        <p className="text-muted-foreground text-xs">Last updated: {CLIENT_FINDER_HIDDEN ? "28 November 2026" : "21 November 2026"}</p>

        <p>
          This Privacy Policy explains how DealInSec, a sole proprietorship of Avisekh Gurung ("we", "us")
          collects, uses, stores, and protects your personal data in compliance with the
          Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information
          Technology Act, 2000.
        </p>

        <h2>1. Data We Collect</h2>

        <h3>a) Information You Provide</h3>
        <ul>
          <li><strong>Account data:</strong> Name, email address, phone number, password (hashed).</li>
          <li><strong>Profile data:</strong> PAN number, GST number, billing address, digital signature image.</li>
          {CLIENT_FINDER_HIDDEN && (
            <li><strong>How your clients pay you:</strong> the UPI ID, payee name and payment link you save in
            Settings. We show them to your client on your one link so they can pay you. We do not use them for
            anything else.</li>
          )}
          <li><strong>Deal data:</strong> {CLIENT_FINDER_HIDDEN ? "Client names and contact details you type in, deal titles, amounts, deliverables, contract dates." : "Brand names, deal titles, amounts, deliverables, contract dates."}</li>
          {CLIENT_FINDER_HIDDEN && (
            <li><strong>Your client's data, when they use your one link:</strong> the name and email they give when
            they sign, their signature, the time, their IP address and a fingerprint (hash) of the agreement, kept
            as the agreement's audit record; whether they tapped "I have paid"; and the UPI transaction ID (UTR) if
            they choose to type it. We hold it for you, to show your client their quote, agreement and invoices and
            to show you where the deal stands. See Section 6.</li>
          )}
          <li><strong>Payment data:</strong> {CLIENT_FINDER_HIDDEN
            ? "Payments your clients make go straight to you, so DealInSec never sees their card, bank or UPI app details. For a plan bought from DealInSec in the past, we keep its transaction ID and status; card and bank details were entered on Razorpay, not with us."
            : "Transaction IDs, payment status. We do NOT store credit/debit card numbers — payments are processed securely by Razorpay."}</li>
        </ul>

        <h3>b) Information Collected Automatically</h3>
        <ul>
          <li><strong>Usage data (only if you allow analytics):</strong> pages visited and steps completed, through Google Analytics. It is not loaded until you accept, and page addresses are sent without document links or record numbers.</li>
          <li><strong>Device data:</strong> Browser type and operating system, in our server logs and, if you allow analytics, in Google Analytics.</li>
          <li><strong>Cookies and local storage:</strong> a session cookie that keeps you signed in, your preferences on your device, and analytics cookies only with your consent (see our <Link href="/cookies" className="text-primary underline">Cookie Policy</Link>).</li>
        </ul>

        <h2>2. Purpose of Data Collection</h2>
        <p>We collect and process your data for the following purposes:</p>
        <table>
          <thead>
            <tr><th>Purpose</th><th>Legal Basis</th></tr>
          </thead>
          <tbody>
            <tr><td>Account creation and authentication</td><td>Consent &amp; Contract performance</td></tr>
            <tr><td>Generating agreements, quotes, and invoices</td><td>Contract performance</td></tr>
            <tr><td>{CLIENT_FINDER_HIDDEN ? "Keeping records of plans bought earlier through Razorpay (no plan is on sale now)" : "Processing subscription payments via Razorpay"}</td><td>{CLIENT_FINDER_HIDDEN ? "Legal obligation" : "Contract performance"}</td></tr>
            <tr><td>Displaying your profile data on documents</td><td>Consent</td></tr>
            <tr><td>Platform analytics and improvement (Google Analytics)</td><td>Consent, which you can withdraw at any time</td></tr>
            <tr><td>Communication (transactional emails)</td><td>Consent</td></tr>
            {CLIENT_FINDER_HIDDEN
              ? <tr><td>Showing your quote, agreement and invoices to your client on your one link, and recording their acceptance and signature</td><td>Contract performance</td></tr>
              : <tr><td>Finding and researching clients (Nibo) and writing messages (Mika) with AI</td><td>Contract performance</td></tr>}
          </tbody>
        </table>

        <h2>3. Data Storage & Security</h2>
        <ul>
          <li>Your data is stored in a PostgreSQL database on our own server in Mumbai, India (hosted by MilesWeb), and served from that same server over encrypted connections (HTTPS). Uploaded files may be kept with our file-storage provider instead (see Section 4).</li>
          <li>Passwords are hashed using industry-standard algorithms (bcrypt).</li>
          <li>All data transmission is encrypted via HTTPS/TLS.</li>
          <li>We implement access controls so only authorised personnel can access your data.</li>
          <li>Digital signatures and uploaded documents are stored securely with access restricted to your account.</li>
        </ul>

        <h2>4. Data Sharing</h2>
        <p>
          We do NOT sell your personal data and we do not share it for advertising. We use the
          following service providers (sub-processors) to run DealInSec, each receiving only the
          data needed for its function:
        </p>
        <table>
          <thead>
            <tr><th>Provider</th><th>Function</th><th>Data shared</th></tr>
          </thead>
          <tbody>
            <tr><td>Razorpay</td><td>{CLIENT_FINDER_HIDDEN ? "Payments for plans bought from DealInSec in the past. No plan is on sale now, and Razorpay is never used for your clients' payments to you." : "Subscription payments"}</td><td>Name, email, phone, transaction details. Card and bank credentials are entered on Razorpay's own systems — DealInSec never receives or stores them.</td></tr>
            <tr><td>MilesWeb (India)</td><td>Server hosting in Mumbai: the application and its PostgreSQL database</td><td>All account and deal data at rest and in transit through the application, server logs</td></tr>
            <tr><td>Resend</td><td>Transactional email delivery{CLIENT_FINDER_HIDDEN ? ", including the signed agreement and invoices we email to your client" : ""}</td><td>Recipient name, email address, message content</td></tr>
            <tr><td>ImageKit</td><td>File storage for files uploaded to DealInSec, such as signed copies, invoice documents, profile photos, seals and signature images</td><td>The file itself, stored privately and shown only through short-lived links after we check who is asking</td></tr>
            <tr><td>Google (Sign-in)</td><td>Signing in, only if you choose "Continue with Google"</td><td>Your name, email address and profile photo from your Google account</td></tr>
            <tr><td>Google (Analytics)</td><td>Usage analytics, only if you accept analytics cookies</td><td>Page addresses (without document links or record numbers), events such as "signed up" or "created a deal" without names or content, browser and device details, IP address</td></tr>
            {!CLIENT_FINDER_HIDDEN && <tr><td>Your own email provider (for example Google, Zoho or your web host)</td><td>Delivering an email you send from DealInSec, only if you connect your email</td><td>The email you approved and its recipient, sent from your own address through your provider's mail server. See Section 6.</td></tr>}
            {CLIENT_FINDER_HIDDEN
              ? <tr><td>DeepSeek</td><td>The AI model behind DealInSec's AI features, such as checks and suggestions on a deal page</td><td>The deal details that feature needs, only when it runs. See Section 5.</td></tr>
              : <tr><td>DeepSeek</td><td>The AI model behind the two AI helpers: Nibo (finding and researching clients) and Mika (writing messages)</td><td>What the task you started needs: your offer and ideal client, the businesses being researched and what their public websites say, your chat messages, and any client reply you paste. Sent only when you start one of these. See Section 5.</td></tr>}
            {!CLIENT_FINDER_HIDDEN && (<>
            <tr><td>Sarvam AI (India)</td><td>Turning replies into speech: a reply you choose to have read aloud</td><td>The text of the sentence being spoken, only when you press Read aloud on a reply. Not your records.</td></tr>
            <tr><td>Sarvam AI (India)</td><td>Understanding what you say (speech to text) when you dictate a message with the microphone button</td><td>A short recording of what you just said, only while you dictate, so it can be turned into words. DealInSec doesn't keep the recording; the words become your message, like typing it.</td></tr>
            <tr><td>OpenAI</td><td>Backup voice when Sarvam AI can't make a sentence</td><td>The same: only the text of the sentence being spoken.</td></tr>
            </>)}
          </tbody>
        </table>
        <p>We may also disclose data to law enforcement if required by Indian law or a court order.</p>

        {CLIENT_FINDER_HIDDEN ? (<>
        <h2>5. AI Features</h2>
        <ul>
          <li>
            Some features use AI, such as checks and suggestions on a deal page. When one runs, the deal
            details it needs are sent to DeepSeek and the result comes back to you. We never send data
            belonging to other organisations.
          </li>
          <li>
            Your client's one link does not use AI.
          </li>
          <li>
            AI output may be inaccurate. It is informational, not legal, tax or financial advice.
          </li>
        </ul>
        </>) : (<>
        <h2>5. AI Features (Nibo and Mika)</h2>
        <ul>
          <li>
            The two AI helpers run only when you ask: when you start a client search, research a company,
            ask Mika for a message, paste a client's reply, or chat with either helper. Nothing is sent to
            our AI provider otherwise.
          </li>
          <li>
            When you do, what that task needs is sent to DeepSeek and the result comes back to you: your
            offer and ideal client, the businesses being researched and what their public websites say,
            your messages, and any client reply you paste. We do not send data belonging to other
            organisations, and the helpers respect your role permissions.
          </li>
          <li>
            A reply you paste contains your client's own words. Paste only what is needed for the answer,
            and leave out anything sensitive.
          </li>
          <li>
            DealInSec sends a message only after you approve it: when you press Send, or, for a bulk email you
            approved and started yourself, from your own email address a few minutes apart. WhatsApp and social
            messages always go out only when you send them yourself.
          </li>
          <li>
            The assistant on our public website is knowledge-only: it has no connection to any account and
            cannot read customer data.
          </li>
          <li>
            AI output may be inaccurate. It is informational, not legal, tax or financial advice.
          </li>
          <li>
            To use DealInSec without any AI processing, don't start searches, research, messages or chats
            with the helpers; the rest of DealInSec works as usual.
          </li>
        </ul>

        </>)}

        {CLIENT_FINDER_HIDDEN ? (<>
        <h2>6. If You Opened or Signed a DealInSec Link</h2>
        <p>
          This part is for you if a freelancer or business sent you a DealInSec link, so you could accept their
          quote, sign their agreement or pay them an advance. You do not need an account.
        </p>
        <ul>
          <li>
            <strong>Who you deal with.</strong> Your deal is with the freelancer or business who sent the link, not
            with DealInSec. They made the quote and the agreement, and they decide what to do with your details.
            DealInSec keeps the data for them, so the link works and they can see where the deal stands.
          </li>
          <li>
            <strong>What we keep.</strong> The name and email you give when you sign; your signature (typed or
            drawn); the time you signed; your IP address; and a fingerprint (hash) of the agreement you signed.
            Together these are the agreement's audit record. We also keep whether you tapped "I have paid" and the
            UPI transaction ID (UTR) if you chose to type it. We only pass the UTR on to the freelancer; we never
            check it. We also keep any details about you that the freelancer typed into the deal, such as your
            name, email or phone.
          </li>
          <li>
            <strong>What we never get.</strong> Your money goes straight from your UPI app or the freelancer's
            payment link to the freelancer. DealInSec never sees your card, bank or UPI PIN details, and never
            holds or checks the payment.
          </li>
          <li>
            <strong>Emails to you.</strong> If you gave your email while signing, we send you your signed copy and,
            later, the invoices the freelancer issues, through our email provider (Resend). We do not send you
            marketing.
          </li>
          <li>
            <strong>How long we keep it.</strong> As long as the freelancer keeps the deal in DealInSec. The signed
            agreement's audit record and the invoices may be kept for up to 8 years, the period in Section 7, as
            proof of what was agreed and billed.
          </li>
          <li>
            <strong>Seeing, fixing or deleting it.</strong> Ask the freelancer who sent you the link first. You can
            also email us at support@dealinsec.com with the link or the freelancer's name. We will tell the
            freelancer, and delete or correct what the law allows us to, within 30 days.
          </li>
        </ul>
        </>) : (<>
        <h2>6. Your connected email (optional)</h2>
        <ul>
          <li>
            Connecting your email is optional, and only you can connect or disconnect your own address. You give
            DealInSec your email address, its outgoing mail server (SMTP) and an app password (or the mailbox's own
            password). DealInSec signs in to your mail server once to check them; if the server refuses, nothing is
            saved.
          </li>
          <li>
            The password is stored encrypted, is never shown again, and is used only to send email you have approved:
            when you press Send, or as part of a bulk email you approved and started. Every send checks your
            do-not-contact list and a daily limit per address.
          </li>
          <li>
            <strong>DealInSec never reads, syncs or stores your inbox.</strong> Replies stay in your own mailbox. What
            DealInSec keeps is the message you approved, on its lead. Your mailbox content is never sent to an AI model.
          </li>
          <li>
            Disconnecting deletes the stored password at once. A minimal record (which address, when) is kept for your
            organisation's audit history. You can also delete the app password at your email provider at any time.
          </li>
          <li>
            Gmail connections made earlier through Google's own sign-in can no longer send. Any messages synced from
            Gmail before that feature was switched off are deleted when that connection is disconnected, or after one
            year. DealInSec's use of information received from Google APIs adheres to the{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>,
            including the Limited Use requirements: it was used only to provide those features to you, never for
            advertising, never sold, and never used to train AI models.
          </li>
        </ul>
        </>)}

        <h2>7. Data Retention</h2>
        <ul>
          <li>Account data is retained as long as your account is active.</li>
          <li>Upon account deletion, personal data is erased within 30 days.</li>
          <li>Financial records (invoices, transactions) are retained for 8 years as required under the Income Tax Act, 1961.</li>
          {CLIENT_FINDER_HIDDEN && <li>Your clients' data from your one link is kept as described in Section 6.</li>}
        </ul>

        <h2>8. Your Rights (under DPDP Act)</h2>
        <p>As a Data Principal, you have the right to:</p>
        <ul>
          <li><strong>Access:</strong> Download a complete copy of your account data as JSON at any time — Settings → Your data → Download my data.</li>
          <li><strong>Correction:</strong> Request correction of inaccurate data.</li>
          <li><strong>Erasure:</strong> Delete your account and its data from Settings → Your data → Delete my account. Financial records are retained for the statutory period in Section 7.</li>
          <li><strong>Withdraw Consent:</strong> Withdraw consent for data processing at any time.</li>
          <li><strong>Grievance Redressal:</strong> File a complaint with our Grievance Officer (details below).</li>
        </ul>

        <h2>9. Children's Data</h2>
        <p>
          DealInSec is not intended for users under 18 years of age. We do not knowingly
          collect data from minors. If we become aware of such data, we will delete it promptly.
        </p>

        <h2>10. Cross-Border Data Transfer</h2>
        <p>
          {CLIENT_FINDER_HIDDEN
            ? "Our server and database are in Mumbai, India. Some providers in Section 4 work from other countries: the email provider (Resend), the file-storage provider (ImageKit), Google, and the AI provider (DeepSeek). So the data each one needs may be processed outside India."
            : "Some of the providers listed in Section 4 — including our hosting, database, email and AI providers — operate infrastructure outside India, so your data may be processed abroad."}{" "}
          We transfer data only to providers bound by their own data-protection commitments, only for the
          functions described above, and in accordance with the DPDP Act, 2023.
        </p>

        <h2>11. Changes to This Policy</h2>
        <p>
          We may update this Privacy Policy from time to time. We will notify you via email
          or in-app notification of material changes. Continued use of the Platform after
          changes constitutes acceptance.
        </p>

        <h2>12. Grievance Officer</h2>
        <p>
          In accordance with Section 13 of the DPDP Act and Rule 5(9) of the IT Rules, 2011:<br />
          <strong>Name:</strong> Avisekh Gurung, Grievance Officer<br />
          <strong>Email:</strong> support@dealinsec.com<br />
          <strong>Response time:</strong> Within 72 hours of receiving a complaint.
        </p>

        <h2>13. Contact Us</h2>
        <p>
          For privacy-related queries:<br />
          <strong>Email:</strong> support@dealinsec.com<br />
          <strong>Address:</strong> DealInSec (proprietor: Avisekh Gurung), Darjeeling, West Bengal 734101, India
        </p>
      </main>
    </div>
  );
}
