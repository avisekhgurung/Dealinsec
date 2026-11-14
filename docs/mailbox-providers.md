# Mailboxes people can send from

DealInSec sends an approved message from the person's **own** mailbox, when they press send. There are three kinds.
Each is off until its own settings are present, and a mistake in one kind's settings switches off only that kind.

| Kind | Who it is for | How it connects | What DealInSec can do |
| --- | --- | --- | --- |
| Google | Gmail, Google Workspace | Google's own sign-in page | Send. Nothing else. |
| Outlook | Outlook.com, Hotmail, Live, Microsoft 365 | Microsoft's own sign-in page | Send. Nothing else. |
| Other email | Zoho, GoDaddy, Hostinger, Titan, any own domain | The mail server's name and a password | Hand the server a message. |

One mailbox per person. To switch kinds, disconnect first.

All three ride on the same switch, keys and tables as Gmail (`GMAIL_INTEGRATION_ENABLED`, `MAILBOX_TOKEN_KEYS`,
`script/migrate-mailbox.ts`). **No new migration is needed**: the `provider` column already takes any short name.

## Switching on "Other email" (any mailbox by its server and password)

One setting on the server, then a restart:

```
MAIL_SMTP_ENABLED=true
```

What to know before you do:

- The password is stored encrypted with the same keys as a Gmail token, bound to its own row. It is never logged and
  never sent back to a browser.
- Nothing is saved unless the person's own mail server accepts the sign-in.
- Connections are always encrypted, and the server's certificate must match its name. A mail server with a broken
  certificate is refused, with a sentence that says so. There is no "connect anyway".
- Only ports 465 and 587, only public mail servers, only by name. This is what stops the form being used to reach
  into the server's own private network.
- A password is not limited by the provider the way a Gmail or Outlook permission is. DealInSec uses it only to hand
  over approved messages and never opens the mailbox, and the screens say that this limit is DealInSec's own rule.
- A mail server usually keeps **no copy in Sent** of a message handed over this way. The screens say so.
- Check once that the server can reach the outside on those ports: `nc -zv smtp.gmail.com 465` and
  `nc -zv smtp.zoho.in 587` from the server.

## Switching on Outlook

Outlook needs an app registration that only you can create (it is tied to your Microsoft account).

1. Go to **entra.microsoft.com** → Applications → App registrations → **New registration**.
2. Name: `DealInSec`. Supported account types: **Accounts in any organizational directory and personal Microsoft
   accounts**.
3. Redirect URI: platform **Web**, value `https://www.dealinsec.com/api/integrations/outlook/callback`.
4. After it is created, copy the **Application (client) ID**.
5. Certificates & secrets → **New client secret** → copy its **Value** (shown once). Note its expiry date: when it
   expires, Outlook connections stop working until a new one is set.
6. API permissions → Add a permission → Microsoft Graph → **Delegated** → add `Mail.Send`, `User.Read`,
   `offline_access`, `openid`, `email`. Add nothing that starts with `Mail.Read`: a connection that carries one is
   refused by the code.
7. Put three settings on the server, then restart:

```
MICROSOFT_OAUTH_CLIENT_ID=<the Application (client) ID>
MICROSOFT_OAUTH_CLIENT_SECRET=<the secret's Value>
MICROSOFT_OAUTH_REDIRECT_URI=https://www.dealinsec.com/api/integrations/outlook/callback
```

Personal accounts (outlook.com, hotmail.com) can connect straight away. **Work accounts in other companies** will
see "unverified" and may be blocked by their own administrator until the app's publisher is verified (Microsoft
Partner Center → verify the publisher, then link it on the app's Branding page). That step is free but needs a
verified business identity.

Two things differ from Gmail and are handled in the code, not left for you:

- Microsoft replaces the stored token every time it is used. The new one is saved automatically.
- Microsoft gives an app no way to end one connection from its side. Disconnecting deletes what DealInSec holds and
  tells the person where to remove the permission in their Microsoft account. It never claims it was removed there.

## After switching either on

- The boot log line `gmail_config` lists the kinds offered (`kinds`) and why one that was asked for is off
  (`kindProblems`).
- Update `shared/product-facts.ts`: Outlook is listed under "Not included" and the Gmail entry says it is the only
  kind. Those lines are what the chatbot, `/llms.txt` and the homepage FAQ say, and they are test-guarded, so they
  stay as they are until a kind is really live for every workspace.
- Reply reading stays Gmail-only. Outlook and other mailboxes send; they are never asked to read.

## Trying it on your own computer

`.claude/launch.json` has `dealinsec-local-db-mailboxes`: the local test database with every kind switched on (Google
is the local stand-in, Outlook has a made-up app id so its card shows but its sign-in page will not work).
