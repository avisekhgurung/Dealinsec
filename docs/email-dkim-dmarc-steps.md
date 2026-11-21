# DKIM and DMARC for dealinsec.com

Written 12 Nov 2026. Checked against the current Google Workspace, Cloudflare and Resend help pages.
Not committed: this is a working note.

**What this fixes.** Mail from your own `@dealinsec.com` mailbox is not signed with your domain today, and the
domain has no DMARC record. Both make it more likely that your mail lands in spam. Account emails from the app
(password reset, receipts) already have the right records and need no change.

**Time.** About 20 minutes of clicking, spread over 3 days because of waiting.

**What you need.** A sign-in to `admin.google.com` as a super administrator, and your Cloudflare sign-in.

**Do not touch these four records in Cloudflare.** They are correct and the app's emails depend on them:

| Type | Name | Starts with |
|---|---|---|
| TXT | `resend._domainkey` | `p=MIGf…` |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` |
| MX | `send` | `feedback-smtp.ap-northeast-1.amazonses.com` |
| TXT | `dealinsec.com` (the root, shown as `@`) | `v=spf1 include:_spf.google.com ~all` |

---

## Day 1, part A: make the key in Google

1. Open `admin.google.com`.
2. Go to **Menu → Apps → Google Workspace → Gmail**.
3. Click **Authenticate email**.
4. In **Selected domain**, choose `dealinsec.com`.
5. If the page already shows a record, a key was made before: copy that one and skip to step 9.
   Do **not** click Generate New Record in that case.
6. Click **Generate New Record**.
7. Choose key length **2048**. Leave **Prefix selector** as `google`.
8. Click **Generate**.
9. Copy the **TXT record value**. It starts with `v=DKIM1; k=rsa; p=` and is about 400 characters long.
10. Leave this tab open. Do **not** click Start authentication yet.

## Day 1, part B: add the key in Cloudflare

1. In Cloudflare, select `dealinsec.com`, then **DNS → Records**.
2. Click **Add record**.
3. **Type:** `TXT`
4. **Name:** `google._domainkey`
   (Google's page shows the full name with your domain on the end. In Cloudflare the short name means the same.)
5. **Content:** paste the whole value from step 9 as one single line.
6. **TTL:** Auto. Click **Save**.

There is no orange-cloud switch on a TXT record, so there is nothing to turn off.

## Day 1, part C: switch signing on

1. Wait 10 minutes.
2. Back on Google's **Authenticate email** page, click **Start authentication**.
3. The status should change to **Authenticating email with DKIM**.
4. A line saying "You must update the DNS records for this domain" can stay on the page for up to 48 hours.
   Ignore it. If the status itself does not change, wait an hour and click Start authentication again.

**Check it worked.** From your `@dealinsec.com` mailbox, send an email to a personal Gmail address (not to
yourself). Open it in Gmail on a computer, click the three dots, then **Show original**. The table at the top
should say **SPF: PASS** and **DKIM: PASS** with `dealinsec.com` as the domain.

Tell me when this is done and I will confirm the record from outside.

---

## Day 3: add DMARC, in "watch only" mode

Google says to wait 48 hours after DKIM before adding DMARC.

The simplest way lets Cloudflare read the reports for you:

1. In Cloudflare, select `dealinsec.com`, then **Email → DMARC Management**.
2. Click **Enable DMARC Management**.
3. Cloudflare says it found no DMARC record and offers to add one. Click **Add**.
4. Open **DNS → Records** and look at the new TXT record named `_dmarc`.
   It must contain `p=none`. If it says anything else, tell me before going further.

`p=none` changes nothing about delivery. It only asks other mail providers to send daily reports, which
Cloudflare turns into a chart. The first report can take 24 hours.

**Check it worked.** Repeat the Show original test. The table should now also say **DMARC: PASS**.
Then ask the app for a password reset on an account that uses a Gmail address, open that email, and check
its Show original says SPF: PASS, DKIM: PASS, DMARC: PASS as well.

---

## After that: tighten in stages

Each stage is an **edit of the same `_dmarc` record**. Never add a second one.
Keep whatever `rua=…` part Cloudflare put on the end.

| Stage | Change `p=none` to | Stay for | Before moving on |
|---|---|---|---|
| 1 | (leave as `p=none`) | at least 1 week; 2 is safer | Every source in the report that is yours passes. |
| 2a | `p=quarantine; pct=10` | 1 to 2 weeks | Nobody says a reset or receipt email went to spam. |
| 2b | `p=quarantine; pct=100` | 2 weeks | Same. |
| 3 | `p=reject` | for good | No new sending tool was added since stage 1. |

**How to read the report in stage 1.** Google and Amazon SES (that is Resend) should pass. For any source that
fails, decide whether it is yours before moving on. It may be a forgotten tool, a "Send mail as" set up in a
personal Gmail account, or someone's forwarding. Only sources you have ruled out are fakes.

**If mail starts going to spam after a change:** edit the `_dmarc` record back to `p=none` and save.
It takes effect within minutes.

**Good to know.** Once the policy is quarantine or reject it also covers every subdomain. Nothing sends from a
subdomain today, so no action is needed, but tell me before adding any tool that sends as `something.dealinsec.com`.

---

## Mistakes that break mail, and how each is avoided

1. **A second SPF record on the root.** Never add another record starting `v=spf1`.
2. **A second `_dmarc` record.** Always edit the one that exists.
3. **Going to reject too early.** Follow the stages in order.
4. **Editing or deleting `resend._domainkey`.** Leave it alone; the new record is `google._domainkey`.
5. **Clicking Generate New Record again later.** That makes a new key and the published one stops matching.
6. **The key pasted cut short or with line breaks.** Paste it as one line.
7. **Adding `aspf=s` or `adkim=s` to the DMARC record.** That would stop the app's emails from passing.

## Two things worth checking separately

- **Does `support@dealinsec.com` receive mail?** The app's account emails are sent from that address. If it is not
  a real mailbox or alias in Google Workspace, a customer who replies to a password-reset email gets a bounce.
- **Do you send from a personal Gmail "as" a dealinsec.com address?** If so, tell me. That mail will show up as
  a failing source in the report and needs a small fix before stage 2.

## Checks I will run from outside when you say it is done

```
dig +short TXT google._domainkey.dealinsec.com     # the key, in two quoted pieces
dig +short TXT _dmarc.dealinsec.com                # exactly one line, starting v=DMARC1; p=none
dig +short TXT dealinsec.com | grep -c "v=spf1"    # 1
```
