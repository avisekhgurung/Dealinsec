/**
 * UPI Payment Link Generator — /tools/upi-payment-link-generator
 *
 * For the "upi payment link generate / create / with amount / free / format / html code" searches (Google India
 * autocomplete, 26 Nov 2026). The visitor types their UPI ID, name, an amount (optional) and a note, and gets:
 * the upi:// link, a QR code (shown and downloadable as PNG), a WhatsApp message and an HTML button.
 *
 * Honest by design:
 *  - Everything runs in the browser. Nothing is sent to DealInSec or stored, and DealInSec never touches the money.
 *  - A upi:// link opens a UPI app only on a phone with one installed, and WhatsApp doesn't always make it tappable;
 *    some apps also refuse or warn on links to a personal UPI ID. The page says so and always offers the QR and the
 *    plain UPI ID as well.
 *  - The link is built exactly like the one-link pay step (shared/deal-link.ts upiPayUri): `pa` keeps a literal "@"
 *    (some apps reject %40), the free-text fields are encoded. server/tools/upi-payment-link.test.ts runs CORE_JS.
 *
 * The QR code comes from the qrcode package (MIT), bundled once into client/public/vendor/qrcode-1.5.4.min.js
 * (`esbuild node_modules/qrcode/lib/browser.js --bundle --minify --format=iife --global-name=QRCode`), self-hosted.
 */
import { renderToolPage, esc, SITE_ORIGIN } from "./layout";

const PATH = "/tools/upi-payment-link-generator";
const TITLE = "UPI Payment Link Generator with Amount and QR Code (Free) | DealInSec";
const DESC =
  "Make a UPI payment link and QR code with your UPI ID and amount, free and without sign-up. Works with GPay, PhonePe, Paytm and BHIM. Copy it, share it on WhatsApp or add a Pay button to your site.";
const SIGNUP = "/auth?mode=signup&ref=tool_upi_link&intent=get_paid";
export const QR_LIB = "/vendor/qrcode-1.5.4.min.js";

/**
 * The link builder. Plain ES5, run by the browser and by the test.
 *   upiCheckId(s)   -> the cleaned UPI ID, or null when it isn't one
 *   upiLink(o)      -> { ok:true, uri } | { ok:false, error:"id"|"amount"|"name" }
 *     o = { id, name, amount (rupees, string or number, may be empty), note }
 */
export const CORE_JS = `
  function upiCheckId(s) {
    s = String(s || '').trim().toLowerCase();
    return /^[a-z0-9][a-z0-9._-]{1,99}@[a-z][a-z0-9]{1,63}$/.test(s) && s.length <= 100 ? s : null;
  }
  function upiAmount(a) {
    a = String(a == null ? '' : a).replace(/[,\\s\\u20b9]/g, '');
    if (a === '') return { ok: true, value: null };
    if (!/^\\d{1,7}(\\.\\d{1,2})?$/.test(a)) return { ok: false };
    var n = Math.round(parseFloat(a) * 100) / 100;
    return n > 0 ? { ok: true, value: n } : { ok: false };
  }
  function upiLink(o) {
    var id = upiCheckId(o.id);
    if (!id) return { ok: false, error: 'id' };
    var amt = upiAmount(o.amount);
    if (!amt.ok) return { ok: false, error: 'amount' };
    var name = String(o.name || '').replace(/[\\u0000-\\u001f]/g, '').trim().slice(0, 50);
    var note = String(o.note || '').replace(/[\\u0000-\\u001f]/g, '').trim().slice(0, 60);
    var uri = 'upi://pay?pa=' + id + '&pn=' + encodeURIComponent(name || id);
    if (amt.value !== null) uri += '&am=' + amt.value.toFixed(2);
    uri += '&cu=INR';
    if (note) uri += '&tn=' + encodeURIComponent(note);
    return { ok: true, uri: uri, id: id, name: name || id, amount: amt.value, note: note };
  }
  function upiRupees(n) {
    try { return '\\u20b9' + n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
    catch (e) { return '\\u20b9' + n; }
  }
  function upiMessage(r) {
    var what = r.note ? ' for ' + r.note : '';
    var amount = r.amount !== null ? ' ' + upiRupees(r.amount) : '';
    return 'Hi, please pay' + amount + what + ' by UPI.\\n\\nUPI ID: ' + r.id + '\\nName: ' + r.name +
      '\\n\\nYou can also scan the QR code I am sending. Thank you!';
  }
`;

export const FAQ: { q: string; a: string }[] = [
  {
    q: "How do I create a UPI payment link with an amount?",
    a: "Type your UPI ID, your name, the amount and a short note in the generator above. It makes a link in the standard UPI format, for example upi://pay?pa=yourname@okaxis&pn=Your%20Name&am=5000.00&cu=INR. When your client taps it on a phone, their UPI app opens with your UPI ID and the amount filled in. The QR code holds the same link.",
  },
  {
    q: "Is this UPI payment link generator free?",
    a: "Yes. There is no sign-up and no fee. The link and QR code are made in your browser; nothing you type is sent to DealInSec or stored, and the money goes straight from your client's UPI app to your bank account.",
  },
  {
    q: "Why doesn't the UPI link open when I send it on WhatsApp?",
    a: "WhatsApp makes web links (https://) tappable, but often not upi:// links, and a UPI link only opens on a phone that has a UPI app. Some UPI apps also refuse or warn on payment links to a personal UPI ID. So send the QR code as an image too, and write your UPI ID in the message, which the generator does for you.",
  },
  {
    q: "Which apps can pay a UPI payment link or QR code?",
    a: "Any UPI app: Google Pay, PhonePe, Paytm, BHIM, Amazon Pay and banking apps. The UPI ID can be from any bank or app; the payer doesn't need the same app as you.",
  },
  {
    q: "Is it safe to share my UPI ID and a payment link?",
    a: "Yes. A UPI ID only lets people send you money. Nobody can take money from your account with it. Never share your UPI PIN or an OTP, and never enter your PIN to receive money: if someone asks you to, it is a scam.",
  },
  {
    q: "Is there a limit on how much a client can pay by UPI?",
    a: "Yes. Banks set limits on UPI payments, commonly ₹1 lakh for a regular payment, and some set lower ones for new users or new payees. For a larger amount, the client can pay in parts or by bank transfer (NEFT, RTGS or IMPS). Check with your bank for your exact limit.",
  },
  {
    q: "How do I know the client has actually paid?",
    a: "Check your bank account or your UPI app's history. A screenshot or a message saying \"paid\" is not proof: payment apps can be faked, so wait until the money shows in your account before you start the work.",
  },
];

function faqHtml(): string {
  return FAQ.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n");
}

function jsonLd(): object[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "UPI Payment Link Generator",
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      url: SITE_ORIGIN + PATH,
      description: DESC,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: "How to create a UPI payment link",
      step: [
        { "@type": "HowToStep", name: "Enter your UPI ID", text: "Type the UPI ID money should go to, such as yourname@okaxis." },
        { "@type": "HowToStep", name: "Add your name and the amount", text: "Add the name the client will see and, if you like, the amount and a short note." },
        { "@type": "HowToStep", name: "Share it", text: "Copy the link, download the QR code or send the ready WhatsApp message to your client." },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Free Tools", item: SITE_ORIGIN + "/tools" },
        { "@type": "ListItem", position: 2, name: "UPI Payment Link Generator", item: SITE_ORIGIN + PATH },
      ],
    },
  ];
}

const BODY = `
<section class="up-hero"><div class="wrap">
  <h1>UPI Payment Link Generator</h1>
  <p class="up-answer">Make a UPI payment link and QR code in seconds. Type your UPI ID, your name and the amount. Your client taps the link or scans the QR in any UPI app (GPay, PhonePe, Paytm, BHIM) and pays you directly. Free, no sign-up, and nothing you type leaves your phone or computer.</p>
</div></section>
<section class="up-calc"><div class="wrap">
  <form class="up-grid" id="up-form" novalidate autocomplete="on">
    <div class="card up-inputs">
      <label for="up-id">Your UPI ID</label>
      <input class="f" id="up-id" name="upi" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="yourname@okaxis" aria-describedby="up-id-err" />
      <p class="up-err" id="up-id-err" role="alert" hidden>Enter a UPI ID like yourname@okaxis.</p>
      <label for="up-name">Your name (shown to the client)</label>
      <input class="f" id="up-name" name="name" maxlength="50" placeholder="Priya Sharma" />
      <label for="up-amt">Amount in ₹ (optional)</label>
      <input class="f" id="up-amt" name="amount" inputmode="decimal" placeholder="5000" aria-describedby="up-amt-err" />
      <p class="up-err" id="up-amt-err" role="alert" hidden>Enter an amount like 5000 or 2499.50.</p>
      <label for="up-note">Note (optional)</label>
      <input class="f" id="up-note" name="note" maxlength="60" placeholder="Advance for logo design" />
      <p class="up-small">Tip: for an advance, write it in the note, like "50% advance for website".</p>
    </div>
    <div class="card up-result" aria-live="polite">
      <div id="up-empty" class="up-empty">Your link and QR code will show here.</div>
      <div id="up-out" hidden>
        <div class="up-qr" id="up-qr" role="img" aria-label="UPI QR code"></div>
        <p class="up-sum" id="up-sum"></p>
        <div class="up-btns">
          <a class="btn" id="up-open" href="#">Open in UPI app</a>
          <button type="button" class="btn ghost" id="up-png">Download QR</button>
        </div>
        <p class="up-label">UPI link</p>
        <div class="up-copy"><code id="up-link"></code><button type="button" class="btn ghost sm" data-copy="up-link">Copy</button></div>
        <p class="up-label">Message for WhatsApp</p>
        <div class="up-copy"><pre id="up-msg"></pre><button type="button" class="btn ghost sm" data-copy="up-msg">Copy</button></div>
        <a class="btn wa" id="up-wa" href="#" target="_blank" rel="noopener">Send on WhatsApp</a>
        <p class="up-label">HTML code for a Pay button on your website</p>
        <div class="up-copy"><code id="up-html"></code><button type="button" class="btn ghost sm" data-copy="up-html">Copy</button></div>
      </div>
    </div>
  </form>
  <p class="up-note">"Open in UPI app" works on a phone with a UPI app. WhatsApp may not make a UPI link tappable, and some apps refuse links to a personal UPI ID, so send the QR code too: it always works.</p>
</div></section>
<section><div class="wrap up-prose">
  <h2>What is a UPI payment link?</h2>
  <p>A UPI payment link is a short web address that starts with <code>upi://pay</code>. It holds your UPI ID, your name and, if you want, the amount. When someone taps it on a phone, their UPI app opens with everything filled in. They only check and enter their PIN. A UPI QR code holds the same link, so scanning it does the same thing.</p>
  <h2>How to create a UPI payment link</h2>
  <ol>
    <li><b>Enter your UPI ID.</b> You can find it in your UPI app under your profile, for example <code>yourname@okaxis</code> or <code>98xxxxxx10@ybl</code>.</li>
    <li><b>Add your name and the amount.</b> The name is what your client sees. Leave the amount empty if the client should type it.</li>
    <li><b>Add a note</b>, such as "Advance for logo design", so you both know what the payment was for.</li>
    <li><b>Share it.</b> Copy the link, download the QR code, or send the ready message on WhatsApp.</li>
  </ol>
  <h2>UPI payment link format</h2>
  <p>Every UPI app reads the same format, set by NPCI. A link for ₹5,000 looks like this:</p>
  <pre class="up-code">upi://pay?pa=yourname@okaxis&amp;pn=Priya%20Sharma&amp;am=5000.00&amp;cu=INR&amp;tn=Advance%20for%20logo</pre>
  <div class="up-table-wrap"><table class="up-table">
    <thead><tr><th>Part</th><th>Means</th><th>Example</th></tr></thead>
    <tbody>
      <tr><td><code>pa</code></td><td>Payee address: your UPI ID</td><td>yourname@okaxis</td></tr>
      <tr><td><code>pn</code></td><td>Payee name, shown to the payer</td><td>Priya%20Sharma</td></tr>
      <tr><td><code>am</code></td><td>Amount in rupees, two decimals (optional)</td><td>5000.00</td></tr>
      <tr><td><code>cu</code></td><td>Currency, always INR</td><td>INR</td></tr>
      <tr><td><code>tn</code></td><td>Transaction note (optional)</td><td>Advance%20for%20logo</td></tr>
    </tbody>
  </table></div>
  <p>Spaces and special characters in the name and note are written as codes, like <code>%20</code> for a space. Keep the <code>@</code> in your UPI ID as it is: some apps don't accept it written as <code>%40</code>.</p>
  <h2>How to send a UPI payment link on WhatsApp</h2>
  <p>WhatsApp turns web links into tappable links, but it often shows a <code>upi://</code> link as plain text. The safest way is to send three things together: the QR code as an image, your UPI ID in the message, and the amount. The "Send on WhatsApp" button above writes that message for you. A client on a computer can scan the QR with their phone.</p>
  <h2>UPI payment link HTML code</h2>
  <p>To put a Pay button on your website, copy the HTML code from the generator. It is a normal link: <code>&lt;a href="upi://pay?pa=…"&gt;Pay by UPI&lt;/a&gt;</code>. It works for visitors on a phone with a UPI app. Show the QR code next to it for visitors on a computer.</p>
  <h2>Get the advance before you start work</h2>
  <p>Most payment fights start when work begins without an advance. Ask for the advance in your quote, and start only when the money is in your bank account, not when you get a screenshot. For the exact words, see <a href="/blog/advance-payment-request-message">how to ask for advance payment</a> and <a href="/blog/50-percent-advance-payment-terms">50% advance payment terms</a>. If a client says the payment is stuck on a holiday, <a href="/blog/bank-holiday-client-payment-neft-upi-cheque">this guide</a> explains what still works.</p>
</div></section>
<section id="faq"><div class="wrap faq">
  <h2>Frequently asked questions</h2>
  ${faqHtml()}
</div></section>
<section><div class="wrap">
  <div class="up-cta">
    <h2>Quote, signature and advance in one link</h2>
    <p>With DealInSec, you send your client one web link on WhatsApp. They see your quote, tap Accept, sign the agreement and pay the advance by UPI, straight to your account. You get told when they say they have paid, and the invoices are made for you. Free, no card needed.</p>
    <a class="btn" href="${SIGNUP}" data-cta>Start free →</a>
  </div>
</div></section>
`;

const PAGE_JS = `
  var $ = function (id) { return document.getElementById(id); };
  var last = null, qrPng = '';
  function show(r) {
    $('up-empty').hidden = !!r;
    $('up-out').hidden = !r;
    if (!r) return;
    $('up-link').textContent = r.uri;
    $('up-open').setAttribute('href', r.uri);
    var msg = upiMessage(r);
    $('up-msg').textContent = msg;
    $('up-wa').setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(msg));
    var label = r.amount !== null ? 'Pay ' + upiRupees(r.amount) + ' by UPI' : 'Pay by UPI';
    $('up-html').textContent = '<a href="' + r.uri.replace(/&/g, '&amp;') + '">' + label + '</a>';
    $('up-sum').textContent = (r.amount !== null ? upiRupees(r.amount) + ' to ' : 'To ') + r.name + ' (' + r.id + ')';
    qrPng = '';
    if (window.QRCode) {
      QRCode.toString(r.uri, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }, function (e, svg) { if (!e) $('up-qr').innerHTML = svg; });
      QRCode.toDataURL(r.uri, { width: 720, margin: 3, errorCorrectionLevel: 'M' }, function (e, url) { if (!e) qrPng = url; });
    } else {
      $('up-qr').textContent = 'The QR code could not load. The link below still works.';
    }
  }
  function run(fromUser) {
    var r = upiLink({ id: $('up-id').value, name: $('up-name').value, amount: $('up-amt').value, note: $('up-note').value });
    var idBad = !r.ok && r.error === 'id' && $('up-id').value.trim() !== '';
    var amtBad = !r.ok && r.error === 'amount';
    $('up-id-err').hidden = !idBad; $('up-id').setAttribute('aria-invalid', idBad ? 'true' : 'false');
    $('up-amt-err').hidden = !amtBad; $('up-amt').setAttribute('aria-invalid', amtBad ? 'true' : 'false');
    last = r.ok ? r : null;
    show(last);
    if (fromUser && last) { try { if (window.gtag) gtag('event', 'tool_use', { tool: 'upi_payment_link' }); } catch (e) {} }
  }
  var t = null, used = false;
  ['up-id', 'up-name', 'up-amt', 'up-note'].forEach(function (id) {
    $(id).addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { run(!used && (used = true)); }, 200); });
  });
  $('up-form').addEventListener('submit', function (e) { e.preventDefault(); run(true); });
  $('up-png').addEventListener('click', function () {
    if (!qrPng || !last) return;
    var a = document.createElement('a'); a.href = qrPng; a.download = 'upi-qr-' + last.id.split('@')[0] + '.png';
    document.body.appendChild(a); a.click(); a.remove();
  });
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = $(b.getAttribute('data-copy')).textContent;
      var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
      else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} ta.remove(); }
    });
  });
`;

const STYLE = `<style>
  .up-hero{padding:34px 0 8px}
  .up-hero h1{margin:0 0 10px}
  .up-answer{max-width:780px;font-size:17px;line-height:1.6;margin:0}
  .up-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:18px;align-items:start}
  @media (max-width:820px){.up-grid{grid-template-columns:minmax(0,1fr)}}
  .up-inputs label{display:block;font-weight:600;margin:12px 0 6px}
  .up-inputs label:first-child{margin-top:0}
  .up-inputs .f{width:100%;box-sizing:border-box}
  .up-err{color:#b42318;font-size:13.5px;margin:6px 0 0}
  .up-small{font-size:13px;color:var(--muted);margin:12px 0 0}
  .up-empty{color:var(--muted);text-align:center;padding:48px 12px}
  .up-qr{width:220px;max-width:100%;margin:0 auto;background:#fff;border-radius:12px;padding:6px}
  .up-qr svg{display:block;width:100%;height:auto}
  .up-sum{text-align:center;font-weight:700;margin:10px 0 12px;word-break:break-word}
  .up-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:8px}
  .up-label{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:16px 0 6px}
  .up-copy{display:flex;gap:8px;align-items:flex-start;background:var(--bg);border:1px solid var(--card-line);border-radius:10px;padding:8px 10px}
  .up-copy code,.up-copy pre{flex:1;min-width:0;margin:0;font-size:13px;white-space:pre-wrap;word-break:break-all;font-family:ui-monospace,Menlo,Consolas,monospace}
  .btn.sm{padding:4px 10px;font-size:13px}
  .btn.wa{display:block;text-align:center;margin-top:12px;background:#25D366;border-color:#25D366;color:#fff}
  .up-note{font-size:13px;color:var(--muted);margin:12px 0 0;max-width:780px}
  .up-prose{max-width:780px}
  .up-prose h2{margin-top:30px}
  .up-prose ol{padding-left:22px;line-height:1.7}
  .up-code{background:var(--bg);border:1px solid var(--card-line);border-radius:10px;padding:12px;font-size:13px;white-space:pre-wrap;word-break:break-all}
  .up-table-wrap{overflow-x:auto}
  .up-table{width:100%;border-collapse:collapse;font-size:14.5px;background:var(--card);border:1px solid var(--card-line)}
  .up-table th,.up-table td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--card-line);vertical-align:top}
  .up-table th{font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);background:var(--bg)}
  .faq details{border-bottom:1px solid var(--card-line);padding:12px 0}
  .faq summary{font-weight:600;cursor:pointer}
  .up-cta{background:var(--accent-bg,#ecfdf5);border:1px solid var(--accent-line,#bbf7d0);border-radius:16px;padding:22px}
  .up-cta h2{margin-top:0}
</style>`;

export function upiPaymentLinkPage(): string {
  return renderToolPage({
    title: TITLE,
    description: DESC,
    canonicalPath: PATH,
    jsonLd: jsonLd(),
    headExtra: STYLE,
    bodyHtml: BODY,
    hideCtaBand: true,
    bodyEndScripts: `<script src="${QR_LIB}" defer></script><script>window.addEventListener('DOMContentLoaded',function(){` + CORE_JS + PAGE_JS + "});</script>",
  });
}

export const upiPaymentLinkMeta = {
  slug: "upi-payment-link-generator",
  path: PATH,
  title: "UPI Payment Link Generator",
  blurb: "Type your UPI ID and amount and get a UPI payment link, a QR code, a WhatsApp message and a Pay button for your site. Free, nothing stored.",
};
