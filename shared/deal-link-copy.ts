/**
 * The words of the one-link homepage, in ONE place: the page itself (client/src/components/landing/
 * deal-link-landing.tsx), the crawlable copy and structured data the server puts in "/" (server/deal-link-seo.ts)
 * and the page's title and description all read from here, so what Google reads is what a visitor sees.
 *
 * Every line must stay true (shared/deal-link.ts): the client pays the freelancer directly and DealInSec never
 * holds that money; the signature is electronic acceptance with an audit record, not Aadhaar eSign; templates are
 * general wording, not legal advice; the price is link credits (shared/link-credits.ts): 5 free links, then ₹19 a
 * link, no monthly plan and no cut of the client's money.
 */

/** The day the homepage became the one-link page: sitemap lastmod for "/" and the "current since" in llms.txt. */
import { LINK_CREDIT_PRICE_INR, LINK_FIVE_PACK, LINK_FREE_CREDITS } from "./link-credits";

export const DEAL_LINK_SINCE = "2026-11-26";

/** Under the 65-character title limit (server/seo-title.ts), so search results show it whole (SEO audit, 29 Nov 2026). */
export const DEAL_LINK_TITLE = "DealInSec: Quote, Sign & Get Your Advance in One Link";
export const DEAL_LINK_DESCRIPTION =
  "Send your client one link. They accept your quote, sign and pay the advance by UPI to you. First 5 links free. For freelancers and small businesses in India.";
export const DEAL_LINK_H1 = "Get the advance before you start work.";
/** Who it is for, on the homepage badge and in the footer: anyone in India who does work for a client. */
export const DEAL_LINK_AUDIENCE = "For freelancers and small businesses in India";
/** Named jobs, so a visitor sees their own work; the last item keeps it open to everyone. */
export const DEAL_LINK_MADE_FOR: readonly string[] = ["photographers", "designers", "website makers", "interior designers", "event planners", "tutors", "anyone who does work for a client"];
export const DEAL_LINK_LEAD =
  "Send your client one link. They accept your quote, sign, and pay the advance by UPI. All from their phone.";

export const DEAL_LINK_STEPS: readonly { title: string; text: string }[] = [
  { title: "Make your quote", text: "Choose the work, add client name, price and advance. Simple ready terms are filled in for you. Takes 2 minutes." },
  { title: "Send it on WhatsApp", text: "One tap opens WhatsApp with the link ready. Your client needs no app and no login." },
  { title: "Get signed and paid", text: "Client accepts, signs by typing their name and pays the advance to your UPI. You check your bank and tap Advance received. The invoice is made for you." },
];

export const DEAL_LINK_FAQ: readonly { q: string; a: string }[] = [
  { q: "Does DealInSec take my money or a cut?", a: "No. Your client pays you directly, to your UPI ID or your own PayPal, Wise, Stripe or Razorpay link. DealInSec never touches the money and takes no cut." },
  { q: "How do I know the client paid?", a: "DealInSec can't see payments. When your client taps \"I have paid\", you get an email. Check your bank or UPI app, then tap Advance received." },
  { q: "Is the signature valid?", a: "Your client signs online. DealInSec saves their name, email, time and IP address as proof. It is not Aadhaar eSign. For big projects, ask a lawyer." },
  { q: "Does my client need an app or login?", a: "No. They just open the link on their phone or laptop." },
  { q: "Can I change the terms?", a: "Yes. The ready terms are simple and you can edit everything before sending. They are not legal advice." },
  // Not tax advice (28 Nov 2026 audit: "No." alone read as "you don't need GST", and AI assistants repeat this FAQ).
  { q: "Do I need GST to use DealInSec?", a: "Not to use DealInSec. If you have a GST number, add it in Settings and it is printed on your invoices. Whether you need GST registration depends on your income and work. Ask a CA." },
  { q: "How much does it cost?", a: `Your first ${LINK_FREE_CREDITS} links are free, no card needed. After that, ₹${LINK_CREDIT_PRICE_INR} a link, or ₹${LINK_FIVE_PACK.priceRupees} for ${LINK_FIVE_PACK.units}. 1 credit = 1 new deal link. Editing, re-sending, signing, payment, invoices and reminders are free. No monthly plan, and credits never expire.` },
  { q: "My client is outside India. Will it work?", a: "Yes. Quote in their currency and add your PayPal, Wise or Stripe link in Settings. They will see it instead of UPI." },
];

/** The sign-up box, header link and footer line every public page shares (tools, blog, guides, comparisons). */
export const PUBLIC_CTA = {
  title: "Get the advance before you start work.",
  text: `Send your client one link. They accept your quote, sign and pay the advance by UPI. Money comes straight to you. Your first ${LINK_FREE_CREDITS} links are free, no card needed.`,
  button: "Start free →",
};
export const PUBLIC_FOOTER_LINE = "DealInSec: quote, sign and advance in one link. For freelancers and small businesses in India.";
