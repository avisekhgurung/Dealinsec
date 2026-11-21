# WhatsApp "Connect" for customers: the plan

Written 12 Nov 2026 from a study of the code and Meta's current documentation, checked by three independent
reviewers. Working note, not committed. Where something could not be confirmed it says so.

---

## The short answer

**Yes, customers can connect with one button.** Meta's official popup ("Embedded Signup") lets a customer click
**Connect WhatsApp**, sign in with Facebook, enter their number, confirm it, and come back connected. They never see
an ID or a token.

**People who already use the free WhatsApp Business app** can connect that same number and keep using the app on
their phone ("coexistence", on by default in Meta's newest popup, 20 Oct 2026). Meta has not said in writing that
this works for Indian (+91) numbers; providers say it does. We test it with a spare number before telling customers.

**Before any customer can use it, DealInSec must be approved by Meta as a "Tech Provider".** That means a verified
business, a Meta app, and Meta's review. This is the slow part: **about 2 to 6 weeks**, one step after another.

**Meta bills each customer directly** for messages, on their own card. DealInSec pays Meta nothing.

## Two things to know before deciding

**1. WhatsApp is not for first messages to strangers.** WhatsApp's rules say a business may message someone only if
that person agreed to hear from them or wrote first. This applies to the WhatsApp Business app on a phone as well as
to the API. So WhatsApp in DealInSec is for **replies and follow-ups with leads who opted in or wrote to you**, not
for the cold first message. Cold first contact stays email. The product already enforces this (an opt-in must be
recorded before a WhatsApp message).

**2. One customer who spams can switch WhatsApp off for every customer.** Meta's terms let it suspend the provider's
own access when its customers break the rules. So launch needs safeguards: customers accept WhatsApp's rules when they
connect, DealInSec pauses a number automatically when Meta flags its quality, and you get a per-workspace off switch.

## Why WhatsApp has never worked on the live site

Three workspaces have pasted IDs and tokens, but the live server has received **zero** messages from WhatsApp. With
pasted tokens, each customer's events go to *their own* Meta app, signed with *their* secret, and DealInSec never
asks Meta to send them to us. The paste-the-IDs design cannot work with one webhook. Embedded Signup under DealInSec's
own Meta app fixes this.

---

## Your steps (once)

Never paste the app secret, tokens or keys into chat or email. They go only into the server's settings file.

### Step 0. A business registration document (if you do not have one)

Meta checks that your business is real, using an official document. As far as I know you have no registered
business yet (payments were set up on your personal PAN), so this comes first.

- **Udyam registration** (MSME): free, online at udyamregistration.gov.in with Aadhaar and PAN, usually the same day.
  Meta's acceptance of Udyam alone is reported differently by different sources.
- **GST registration**: takes several working days and needs proof of address. The most widely accepted document.
- A **bank statement or utility bill in the business name** helps prove the address.
- **The name trap:** on a proprietor's GST certificate, "Legal Name" is usually *your* name and "Trade Name" is the
  business name. Meta compares the name you type with the document. When you have the document, tell me what it shows
  and I will tell you exactly which name to use everywhere.

### Step 1. Get the website ready (I do this)

Meta compares the business name and address on the website with the documents. The footer today shows only
"© DealInSec". I will add the exact legal name and full address to the footer and the privacy page, plus a WhatsApp
paragraph to the privacy policy.

### Step 2. Business portfolio (10 minutes)

1. Open business.facebook.com and sign in with your Facebook account.
2. Create a business portfolio, using the exact legal name from Step 0.
3. Turn on two-step sign-in on your Facebook account.

### Step 3. Business verification (start as soon as Step 0 and 1 are done; wait: days to about 2 weeks)

1. business.facebook.com → **Settings** → **Business info** (or Security Center) → **Start verification**.
2. Enter name, address, phone and website exactly as on the document. Upload the document.
3. Confirm by email on the domain or by phone. (If you choose email, `support@dealinsec.com` must really receive mail.)

### Step 4. Create the Meta app (15 minutes; can be done while you wait)

1. developers.facebook.com → **My Apps** → **Create app** → use case **Connect with customers through WhatsApp**.
   Link the portfolio from Step 2.
2. **App settings → Basic**: name, icon (I will give you a 1024×1024 D mark), category Business, contact email,
   Privacy URL `https://www.dealinsec.com/privacy`, Terms URL `https://www.dealinsec.com/terms`,
   data deletion URL `https://www.dealinsec.com/privacy#erasure`, app domain `www.dealinsec.com`. Save.
3. Copy the **App ID** and the **App Secret** into the server's settings file (I will give you the exact command,
   which restarts the app). The secret must be this app's secret.

### Step 5. Webhook (10 minutes)

1. App dashboard → **WhatsApp → Configuration → Webhook → Edit**.
2. Callback URL: `https://www.dealinsec.com/api/webhooks/whatsapp`. Verify token: the one I give you.
   Click **Verify and save**.
3. Subscribe to: messages, account_update, account_alerts, smb_message_echoes, history, smb_app_state_sync,
   message_template_status_update, phone_number_quality_update, phone_number_name_update,
   business_capability_update.

### Step 6. Facebook Login for Business (20 minutes)

1. **Facebook Login for Business → Settings**: turn on Client OAuth login, Web OAuth login, Enforce HTTPS,
   Login with the JavaScript SDK. Allowed domain: `https://www.dealinsec.com`. Redirect URI:
   `https://www.dealinsec.com/`. Save.
2. **Configurations → Create configuration**:
   - Login variation: **WhatsApp Embedded Signup**.
   - Token type: **System-user access token**, expiration **Never**.
   - Products: **Cloud API** only.
   - Assets: **WhatsApp accounts** only.
   - Permissions: `whatsapp_business_management` and `whatsapp_business_messaging` only.
3. Copy the **Configuration ID** into the server settings (I will give you the command).

### Step 7. Test it yourself (30 minutes, after I build the button)

- Use a **spare number** that is not on WhatsApp yet, not your main business number. Connecting a number in the
  WhatsApp Business app turns off broadcast lists and logs out WhatsApp Web.
- In the popup, create a **separate test business** (Meta requires the customer's business to be different from
  DealInSec's own).
- Then, if you agree, a second spare number that uses the WhatsApp Business app, to test coexistence on +91.

### Step 8. Meta's review (after Step 3 passes; about a day per round)

1. App dashboard → **Use cases → WhatsApp → Customize → Tech Provider onboarding → App Review**.
2. Ask for **Advanced access** to `whatsapp_business_messaging`, `whatsapp_business_management` and `public_profile`.
3. One screen recording per permission (I will write the descriptions and tell you what to record, using the spare
   number from Step 7).
4. Click **Submit**. If rejected, fix only the reason given and resubmit.

### Step 9. Publish and pilot

1. **Publish** the app (Live mode).
2. Meta allows **10 new customer numbers per 7 days** until verification and review are done, then 200.
3. Start with a few paying workspaces you choose.

**Order and time:** registration document → business verification → review → publish. About 2 to 6 weeks; each
rejection adds a round.

---

## What a customer will see

1. **Before connecting (today, no change):** on a lead, **Open in WhatsApp** opens their own WhatsApp with the text
   filled in. No setup. Same rule: only people who agreed to hear from them.
2. **Settings → Integrations → WhatsApp → Connect WhatsApp.** A short "before you start": a Facebook login, the
   business number (able to get an SMS, or the WhatsApp Business app on that phone), a website or business page,
   choose **Indian Rupee** if asked, and **don't share chat history** if asked.
3. **Meta's popup** (Meta's screens): sign in, pick or create the business, enter the number, enter the SMS code or
   confirm inside the WhatsApp Business app, Finish.
4. **Back in DealInSec, a few seconds of "Finishing setup",** then **Connected**, with a checklist:
   add a card in WhatsApp Manager (Meta bills per message), create a first message template.
5. **Sending:** as today. Free text within 24 hours of the lead's last message, otherwise an approved template.
   Replies and read ticks show on the lead. STOP opts them out for good.

**What customers pay Meta (not DealInSec):** each number gets 1,000 free replies a month; after that, replies and
template messages are charged by Meta to their card, only when delivered, plus GST. Exact rupee rates come from Meta's
rate card, which could not be read; DealInSec will not show prices it cannot confirm.

---

## What I will build (about 6 to 8 working days, in pieces that each go live on their own)

1. **Groundwork (1 day, no visible change):** newer Meta API version, clear messages for "add a payment method",
   the webhook able to take larger messages, the setting names.
2. **The Connect button, server side (2–3 days):** take Meta's one-time code, get the customer's own token, check the
   number on the server (never trust the browser), ask Meta to send that number's events to DealInSec, register a
   new number, the coexistence sync Meta requires within 24 hours (DealInSec keeps nothing about non-leads).
3. **The Connect button, page side (1–2 days):** the checklist, the popup, "Finishing setup", clear failure messages.
4. **Events (2 days):** disconnections, restrictions and quality warnings from Meta; automatic pause on low quality;
   messages sent from the phone shown on the lead's thread.
5. **Safeguards before launch:** accept WhatsApp's rules at Connect, a per-workspace off switch for you.
6. **Retire the paste-the-IDs form** (kept hidden for support).

The reviewers found about 30 corrections to the first draft (for example: coexistence signups arrive without a phone
number ID; a number that already has a two-step PIN; two workspaces sharing one WhatsApp account; a restricted account
must not be "fixed" by reconnecting). All of them go into the build.

## Decisions for you

1. **Go ahead with the Tech Provider route?** Recommended: yes, if WhatsApp replies and follow-ups matter enough to
   your customers to justify a business registration and 2 to 6 weeks of Meta's process. Every WhatsApp provider
   (Gupshup, Twilio, 360dialog) also requires this, and 360dialog's €49 per number a month does not fit a ₹199 plan.
2. **Do you have GST or Udyam registration?** If not: Udyam first (free, same day).
3. **Who can connect first?** Recommended: Pro workspaces only, a few at a time.
4. **The 3 existing pasted connections:** are they your own tests? If yes, I disconnect them.
