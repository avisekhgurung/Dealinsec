# DealInSec

> Get the advance before you start work.

[![Live](https://img.shields.io/badge/live-www.dealinsec.com-0E8C5A?style=flat-square)](https://www.dealinsec.com)
[![Stack](https://img.shields.io/badge/stack-React%20%2B%20Express%20%2B%20Postgres-0F172A?style=flat-square)](#tech-stack)
[![License](https://img.shields.io/badge/license-Proprietary-64748B?style=flat-square)]()

---

## What DealInSec is

DealInSec is **one link** that turns a client's "yes" into a signed agreement and a paid advance, built for Indian
freelancers. You make the link in a minute and send it on WhatsApp. On the same link, on their phone, the client:

```
Sees your quote  →  Taps Accept  →  Signs the agreement  →  Pays the advance by UPI, straight to you
```

You see each step. When the advance reaches your bank, you tap **Advance received** and DealInSec makes the advance
invoice (marked paid) and the balance invoice for you.

## Who it is for

Freelancers in India who do client work: web and app developers, designers, video editors, social media managers,
photographers, writers and small studios. No app or login is needed for the client.

## What it does

| Capability | Description |
|---|---|
| **Quick new deal** | Four short steps: the work (ready formats for website, logo, video, social media and photography), the client, the price and advance, and send. Plain terms are added for you: advance to start, rounds of changes, what is not included, when the balance is due. |
| **One link** | Your quote, the Accept button, the agreement to sign and the advance payment, on one page that works on any phone. Share it on WhatsApp or copy it. |
| **Advance by UPI** | The client pays your own UPI ID with a UPI button, a QR code or the UPI ID to copy, or your own payment link. The money goes straight to you. |
| **"I have paid"** | When the client taps it, you get an email. You check your bank and tap **Advance received**. DealInSec never marks money as received on its own. |
| **Invoices** | Advance received → an advance invoice (paid) and a balance invoice, drawn from the signed agreement. |
| **Home** | Every deal grouped by what needs you: check your bank, waiting for the client, ready to start work, not sent yet. |
| **Free tools** | Quotation maker, invoice and agreement tools that need no sign-up. |

## What it does not do

- **It does not collect, hold or move your clients' money.** The client pays you directly. DealInSec only records
  what you confirm.
- **It does not check payments.** "I have paid" is the client's word; you check your bank.
- **Signing is electronic acceptance** with an audit record of who signed and when. It is not Aadhaar eSign or a
  certificate-based digital signature. DealInSec gives no legal or tax advice.
- **It does not message your client on its own.** You send the link yourself.
- **It is not a marketplace** and does not find clients for you.

## Pricing

- **Link credits.** 1 credit = 1 new deal link. Every new account gets 5 free links, with no card.
- After that: ₹19 for 1 link, or ₹79 for 5 links. Paid once, in India, through Razorpay. There is no monthly plan and
  credits never expire.
- Editing a deal, re-sending its link, the client signing and paying, invoices and reminders cost nothing.
- **There is no free trial.** There is no platform fee or commission on your deal value or on the advance: the client
  pays you directly.

## Note on out-of-date descriptions

Older copies of this README, third-party listings and AI summaries may describe DealInSec as an AI client finder
(Client Radar, AI helpers, researched-lead plans) or as a "deal-management OS" with paid plans. **Those descriptions
are out of date.** Client finding is no longer offered and its plans are not sold. The product is the one link
described above, priced in link credits. This project publishes no user numbers, ratings or customer logos.

<!-- Deliberately no superseded price figure here. A refuted number is still a number a crawler or answer engine can
     lift out of the page as the price; see OUT_OF_DATE_CLAIMS in shared/product-facts.ts. -->


The current public description is [www.dealinsec.com/llms.txt](https://www.dealinsec.com/llms.txt) (generated from
[`shared/deal-link-copy.ts`](shared/deal-link-copy.ts) and [`server/llms.ts`](server/llms.ts)). Prefer it over any summary.

---

## Tech stack

### Frontend
- **React** + **TypeScript** + **Vite** — SPA with code-splitting
- **Wouter** — lightweight client-side routing
- **TanStack React Query** — server state, caching and mutations
- **Tailwind CSS** + **shadcn/ui** — design system on Radix primitives
- **Framer Motion** — micro-interactions
- **react-hook-form** + **Zod** — form state and validation
- Self-hosted **Source Sans 3** (no webfont CDN)

### Backend
- **Node.js** + **Express** — REST API under `/api/*`, plus server-rendered marketing, blog, tool and audience pages
- **Drizzle ORM** + **PostgreSQL** — type-safe schema; migrations run as explicit scripts, never on boot
- **Passport.js** — email/password + Google OAuth
- **express-session** with a Postgres-backed store

### Infrastructure & integrations
- **MilesWeb VPS (Mumbai)** — the app and its PostgreSQL run on one box behind **nginx**, with Let's Encrypt TLS
- **Razorpay** — for buying link credits (orders verified server-side, webhooks reconciled). Client payments never pass through it.
- **ImageKit** — file storage and CDN for uploads, signatures and document proofs
- **Google Cloud Console** — OAuth 2.0 for Sign in with Google
- LLM providers behind one router, with a per-workspace spend ceiling enforced on every metered call

## Project structure

```
client/src/             # React frontend
├─ pages/               # Route-level components (landing, dashboard, leads, outbound, wallet, …)
├─ components/          # Reusable UI, Client Radar and The Nest views
├─ components/ui/       # shadcn/ui primitives
├─ lib/                 # API client, query client, analytics, utils
└─ hooks/               # Auth, toast, viewport hooks

server/                 # Express backend
├─ index.ts             # Bootstrap, security headers, robots.txt, sitemap.xml, llms.txt, route order
├─ dealLink.ts          # The one link: make it, payment details, "I have paid", advance received
├─ outbound/            # Client finding (switched off by shared/flags.ts CLIENT_FINDER_HIDDEN)
├─ ai-league/           # The Nest: Nibo, Mika and Zee, their tasks and scheduling
├─ outreach-studio/     # Draft composition across the manual channels
├─ leads/ campaigns/    # Pipeline, follow-ups and review flows
├─ billing/             # Link credits: ledger, packs, Razorpay orders and events
├─ llm/                 # Provider router, tracing and the workspace spend ceiling
├─ blog.ts              # Server-rendered guides
├─ category-pages.ts    # Commercial and audience landing pages
├─ landing-seo.ts       # Crawler copy for the SPA homepage
└─ site-head.ts         # Per-page title, description, canonical and structured data

shared/                 # Cross-runtime code (server + client)
├─ deal-link.ts         # One-link rules: advance amount, UPI link, stages, WhatsApp message
├─ deal-link-copy.ts    # Homepage and SEO words for the one link
├─ product-facts.ts     # Product claims for the client-finding mode
├─ outbound-plans.ts    # Allowances and the rolling window
├─ billing-config.ts    # Credit packs and configurable limits
├─ flags.ts             # Product-shape switches
└─ schema.ts            # Drizzle tables + Zod schemas

script/                 # Operator scripts: migrations, grants, deploy
```

---

## Getting started

### Prerequisites
- **Node.js** 20+
- **npm** 9+
- **PostgreSQL** 14+

### Setup

```bash
# 1. Clone
git clone https://github.com/avisekhgurung/Dealinsec.git
cd Dealinsec

# 2. Install dependencies
npm install

# 3. Environment variables
cp .env.example .env
# Fill in DATABASE_URL, SESSION_SECRET, IMAGEKIT_*, GOOGLE_*, RAZORPAY_* — see Configuration

# 4. Start the dev server (hot reload)
npm run dev
```

> **Never point a local run at the production database.** Always set `DATABASE_URL` to your own database.
> Schema changes are applied by explicit scripts in `script/`, never automatically at boot.

### Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Express + Vite dev server with HMR |
| `npm run build` | Production build (client → `dist/public`, server → `dist/index.cjs`, with pre-compressed assets) |
| `npm run start` | Run the production bundle |
| `npm run check` | TypeScript type-check (`tsc --noEmit`) |
| `npx vitest run` | Test suite — run it **without** `DATABASE_URL` set |

Do not run `tsc` and `vitest` at the same time.

## Configuration

Environment variables (`.env`):

```dotenv
# Runtime
NODE_ENV=development
PORT=5000
APP_URL=http://localhost:5000           # Public URL in production

# Database — your own, never production
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require

# Session
SESSION_SECRET=<long random string>

# ImageKit (file storage)
IMAGEKIT_PUBLIC_KEY=public_xxxxx
IMAGEKIT_PRIVATE_KEY=private_xxxxx
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/yourusername
```

Payment, LLM provider, Google OAuth and Google Places keys are read from the same file; the server starts without them
and reports each integration as unconfigured rather than failing.

---

## License

Proprietary. All rights reserved.

Made by [Avisekh Gurung](https://github.com/avisekhgurung), an independent founder in Darjeeling, India.
