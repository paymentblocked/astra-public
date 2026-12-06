# Astra

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Status: work in progress](https://img.shields.io/badge/status-work%20in%20progress-orange)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ecf8e?logo=supabase&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Checkout%20%2B%20Billing-635bff?logo=stripe&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![pnpm 10](https://img.shields.io/badge/pnpm-10-f69220?logo=pnpm&logoColor=white)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)

## Abstract

Astra is an open-source, self-hostable link-in-bio storefront for creators. A creator signs up, picks a username, and gets a public page at `/your-username` where they can list digital downloads, email signup forms, and links to everything else they make. Buyers pay through Stripe Checkout and receive an email with a link to a private download page. The creator gets a dashboard with visits, sales, customers, and store design settings.

It is one Next.js application backed by Supabase (Postgres, auth, file storage), Stripe (creator subscriptions and buyer checkout), and Resend (transactional email). You run it on your own accounts.

I built Astra as a side project to learn how a product like this fits together: subscriptions, checkout, file delivery, analytics. It is not finished and it has known bugs and security gaps. Read [What to expect](#what-to-expect) before you run it with real customers or real money.

## Contents

- [Getting started](#getting-started)
- [Navigating the app](#navigating-the-app)
- [Testing](#testing)
- [Deploying](#deploying)
- [What to expect](#what-to-expect)
- [Core features](#core-features)
- [Troubleshooting and FAQ](#troubleshooting-and-faq)
- [Folder structure](#folder-structure)
- [Common endpoints](#common-endpoints)
- [Example use cases](#example-use-cases)
- [Design cases](#design-cases)
- [Contributing](#contributing)
- [Security](#security)
- [Acknowledgements](#acknowledgements)
- [Citation](#citation)
- [License](#license)

## Getting started

### Tech stack

| Layer | Tool |
| --- | --- |
| Framework | Next.js 16 (App Router, server actions), React 19, TypeScript 5 |
| Database, auth, storage | Supabase (Postgres with row level security, Supabase Auth, Supabase Storage) |
| Payments | Stripe (Subscriptions and SetupIntents for creators, embedded Checkout for buyers, Connect onboarding) |
| Email | Resend, React Email |
| UI | Tailwind CSS 4, shadcn/ui on Radix UI, Lucide icons, Recharts, dnd-kit |
| Forms and validation | React Hook Form, Zod |
| Tests | Playwright |
| Package manager | pnpm |

### Prerequisites

- Node.js 20.9 or newer (Next.js 16 requires it)
- [pnpm](https://pnpm.io/installation) 10
- A [Supabase](https://supabase.com) project
- A [Stripe](https://stripe.com) account in test mode, and the [Stripe CLI](https://docs.stripe.com/stripe-cli) for forwarding webhooks to your machine
- A [Resend](https://resend.com) API key if you want emails to send
- Optional: the [Supabase CLI](https://supabase.com/docs/guides/cli) for applying migrations from the terminal

Stripe and Resend are optional for a first look. Without a Stripe key the app runs in a demo mode, described below.

### 1. Clone and install

```bash
git clone https://github.com/paymentblocked/astra.git
cd astra
pnpm install
```

### 2. Set environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`. The three Supabase values are required. Without the URL and the service role key the build fails; without the anon key it builds, but every page returns a 500.

| Variable | Required | What it is for |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key, used in the browser and on the server |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Service role key, server only. It bypasses row level security, so keep it secret |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public URL of the site. Used for page metadata, the sitemap, and Stripe billing and Connect return URLs |
| `NEXT_PUBLIC_APP_URL` | Yes | Same value as the site URL. Used for storefront links, checkout return URLs, email links, and OAuth callbacks |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | With Stripe | Stripe publishable key |
| `STRIPE_SECRET_KEY` | With Stripe | Stripe secret key. Leave blank for demo mode |
| `STRIPE_WEBHOOK_SECRET` | With Stripe | Signing secret for `/api/webhooks/stripe` |
| `STRIPE_MONTHLY_PRICE_ID` | With Stripe | Price ID of the monthly creator plan |
| `STRIPE_ANNUAL_PRICE_ID` | With Stripe | Price ID of the annual creator plan |
| `RESEND_API_KEY` | No | Without it, no email is sent. The server logs one line saying the email was skipped |
| `EMAIL_FROM` | No | Sender address, on a domain you have verified in Resend. Defaults to Resend's test sender |
| `TOKEN_ENCRYPTION_KEY` | With integrations | 32 random bytes in hex, used to encrypt OAuth tokens. Generate with `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No | Google Meet connection |
| `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET` | No | Zoom connection |
| `META_APP_ID`, `META_APP_SECRET` | No | Instagram connection |
| `SUPABASE_PROJECT_ID` | No | Only for `pnpm db:gen-types`. The script reads it from your shell, not from `.env.local` |

**Demo mode.** If `STRIPE_SECRET_KEY` is blank, signup asks for no card (the last step just shows a demo notice) and puts the new account straight into a 14-day trial, and paid checkout returns "Payment processing not configured". It is the quickest way to look around the dashboard. Never deploy that way.

### 3. Set up the database

The schema is 20 numbered SQL files in [supabase/migrations](supabase/migrations). Apply all of them, in order. With the Supabase CLI:

```bash
supabase link --project-ref your-project-id
supabase db push
```

I have not tested the CLI route on a fresh checkout. The repository has no `supabase/config.toml`, so if the CLI asks for one, run `supabase init` first. Without the CLI, open the SQL editor in the Supabase dashboard and run each file from `00001` to `00020` in order.

Things to know:

- The migrations create 17 tables, their row level security policies, and three storage buckets: `avatars` and `covers` (public) and `product-files` (private). Do not create the buckets by hand first, or migration `00003` will fail on a duplicate key.
- The migrations are not written to be re-run. Apply them once to a fresh project.
- `src/types/database.ts` is a placeholder. The app runs without generated types. To generate them anyway, with the Supabase CLI installed and logged in: `export SUPABASE_PROJECT_ID=your-project-id && pnpm db:gen-types`.

### 4. Configure Supabase Auth

Creator signup needs no setup, because accounts are created with the email already confirmed. Password reset does:

1. In **Authentication > Email Templates**, change the reset-password link to use a token hash, because `/auth/confirm` only accepts `token_hash` and `type`:

   ```
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
   ```

2. In **Authentication > URL Configuration**, check that the Site URL is `http://localhost:3000`, and change it to your production URL when you deploy. The template above builds the reset link from it.

Auth emails come from Supabase's mailer, not from Resend. The built-in mailer only delivers to members of your Supabase project's team and allows a couple of emails an hour, so set up custom SMTP in Supabase (Resend's SMTP works) before anyone else needs a password reset.

### 5. Configure Stripe

1. Create one product with two recurring prices, monthly and annual. Copy both price IDs into `.env.local`.
2. The amounts shown in the app ($19 a month, $190 a year) are display placeholders. They live in `PLANS` in [src/lib/stripe/config.ts](src/lib/stripe/config.ts) and on the [pricing page](src/app/(marketing)/pricing/page.tsx). Change both to match the prices you created. `TRIAL_DAYS` in the same file sets the trial length that is shown and sent to Stripe.
3. Forward webhooks to your local server and copy the `whsec_...` secret it prints into `STRIPE_WEBHOOK_SECRET`:

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

4. Enable Connect on the account if you want the "Connect Stripe" setup step to work.

Keep `stripe listen` running while you test purchases. The download page only appears after the webhook marks the purchase as completed.

### 6. Run it

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and sign up. Use Stripe's [test cards](https://docs.stripe.com/testing) to get through checkout.

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Build for production |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm exec tsc --noEmit` | Type-check |
| `pnpm test:e2e` | Run the Playwright tests |
| `pnpm test:e2e:ui` | Run Playwright in UI mode |
| `pnpm db:gen-types` | Regenerate `src/types/database.ts` from your Supabase schema |

## Navigating the app

A quick tour, in the order a new creator meets it.

**Public pages**

- `/` is the landing page and `/pricing` shows the two creator plans.
- `/terms` and `/privacy` are placeholders. Replace them with your own documents before you host Astra for other people.
- `/login`, `/forgot-password`, and `/reset-password` handle sign-in.

**Signing up**

`/signup` is a three-step wizard: account details, plan, then payment. In demo mode the third step asks for no card. When it finishes you land on `/dashboard`.

**The dashboard**

| Page | What you do there |
| --- | --- |
| `/dashboard` | A four-step setup guide (photo, social links, Stripe, first product). Once done it becomes a home screen with visits, revenue, and leads |
| `/dashboard/my-store` | Three tabs. **Store**: add, reorder, publish, and delete products. **Unlisted links**: tokenized links to single products. **Design**: template, colors, and font |
| `/dashboard/products/new` | Pick a product type: download, email signup, link, or webinar |
| `/dashboard/income` | Revenue totals and the order list, with CSV export of the orders on screen. The chart and the Withdraw button are placeholders |
| `/dashboard/analytics` | Visits, traffic sources, and views by product over 7, 14, or 30 days, or all time |
| `/dashboard/customers` | Buyers and contacts you add by hand, with CSV export of the rows on screen. Email subscribers are not listed here |
| `/dashboard/auto-replies` | Connect Instagram and save keyword rules |
| `/dashboard/settings` | Profile, integrations, billing, payments, notifications, security |
| `/dashboard/settings/data` | Not linked from any menu. Exports all email subscribers or all completed sales as CSV |

**What a buyer sees**

- `/your-username` is the storefront.
- `/your-username/product-slug` is a product page with either an email form or embedded Stripe Checkout.
- `/purchase/<token>` is the private page a buyer lands on after paying, and the purchase email links to it. Someone who claims a free download through a product page lands there too. Email signup forms on the storefront confirm in place instead.

## Testing

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

Notes:

- The tests need a working `.env.local`, because Playwright runs `pnpm run build && pnpm run start` before the tests.
- If something is already listening on port 3000, Playwright uses it instead of building. Stop your dev server first if you want a clean run.
- There are two specs in [tests/e2e](tests/e2e), one for auth and one for public pages. Each test runs twice, in desktop Chrome and in a Pixel 5 viewport, for 24 runs in total.
- The tests cover public pages and form validation only. They pass with placeholder Supabase values and do not sign in, create products, or check out.

There are no unit tests. `pnpm exec tsc --noEmit` passes. `pnpm lint` reports 31 existing errors.

## Deploying

Astra runs on [Vercel](https://vercel.com) with no `vercel.json`. Any host that runs Next.js 16 should work, with one caveat: the city and country shown in login history come from Vercel's request headers.

1. Add every variable from `.env.local` to the host. Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_URL` to your production URL.
2. In Stripe, create a webhook endpoint at `https://your-domain/api/webhooks/stripe` subscribed to these events, and put its signing secret in `STRIPE_WEBHOOK_SECRET`:
   - `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.trial_will_end`
   - `invoice.paid`, `invoice.payment_failed`
   - `checkout.session.completed`
3. In Supabase, set the Site URL (**Authentication > URL Configuration**) to `https://your-domain`. The password reset email builds its link from it, so if it still says `http://localhost:3000`, reset links in production will point at localhost. Set up custom SMTP there as well.
4. Set `EMAIL_FROM` to an address on a domain you have verified in Resend.
5. For any OAuth integration you enable, register `https://your-domain/api/oauth/<provider>/callback` as the redirect URI, where the provider is `google`, `zoom`, or `instagram`.
6. `next.config.ts` only allows images from `*.supabase.co` storage. If your Supabase project lives on another host, add it there.

Please read the next section before you put a deployment in front of real users.

## What to expect

Astra is a learning project that grew. Parts of it work well and parts are half-built. This is the honest list.

### What works

- Signup, login, password reset, and the subscription state machine (trial, active, past due, canceled)
- The storefront, with five templates, colors, fonts, drag-to-reorder, and social links
- Link products. Clicks are recorded, but no dashboard screen shows them yet
- Email signup products: the visitor's name and email are saved and a confirmation email is sent
- Embedded Stripe Checkout for paid products, purchase records, and the purchase confirmation email
- The dashboard: visits, traffic sources, product views, revenue totals, orders, and customers
- Connecting Google Meet, Zoom, and Instagram accounts, with tokens encrypted at rest

### What is unfinished

- **File delivery for downloads.** The product form uploads the file, but the row that should record it is rejected by the database because `file_path` is never sent, so the buyer's download page shows "No files attached to this product." The "Link" delivery option is saved but never shown to the buyer either. A side effect: a download you unpublish, or a duplicate of one, cannot be published again, because publishing requires an attached file. This is the most important bug to fix.
- **Payouts.** Buyer payments land in the platform's Stripe account. Nothing transfers money to the creator, and the withdraw button is a placeholder. Anyone running this with live keys is holding creators' money.
- **Webinars.** A webinar product can be created and bought, but no meeting is created and the buyer gets no join link.
- **Instagram keyword replies.** You can connect an account and save keywords. There is no webhook that receives messages and nothing sends a reply.
- **Account deletion.** It marks the account as deleted, hides the storefront, and signs the user out. It does not cancel the Stripe subscription or erase data, and the user can sign back in.
- **Canceled subscriptions.** Canceled creators are redirected to `/dashboard/reactivate`, which does not exist.
- **Email signup extras.** Custom form fields are shown but not saved, and a file attached to an email signup product is never delivered.
- **Notification emails.** The notification switches in settings are saved, but no email is sent to creators.
- **Subscriber list.** Email signups are counted as leads but are not listed anywhere in the dashboard. The only way to get them out is the CSV export at `/dashboard/settings/data`, which no menu links to.
- **Unlisted links.** A link only opens a published product, and published products are always listed on the public page, so it cannot yet share a hidden product. Its view counter never increases.
- **Smaller gaps.** Discount prices are stored but not charged. There is no way to sign out a single device, only "Sign out everywhere". The chart on the income page is a flat placeholder and its "View breakdown" button does nothing. A deleted product cannot be restored from the UI. Google Meet and Zoom connection results are lost in a redirect, so no success or error message shows. The older `/onboarding` flow and `/dashboard/select-plan` are leftovers that the current signup never reaches.
- **Rate limiting.** The only limiter is in memory and covers login. It does little on serverless hosting.
- **Legal pages.** `/terms` and `/privacy` are placeholders.
- **Tests and lint.** `pnpm lint` reports existing errors, and the Playwright tests only cover public pages.

### Security gaps

Do not put real customer data in this until these are fixed.

- **Row level security is too open.** In the migrations as written, anyone with the public anon key can read every creator's profile row (including email, phone, and Stripe IDs), every purchase and email subscriber (including the access tokens that open their purchase pages), and every unlisted link token. A signed-in creator can also edit billing fields on their own row, including `subscription_status`.
- **Paid files can be reached without paying.** The email signup action does not check that a product is free, so it will issue a download token for a paid product.
- **Download links are not tied to the purchase.** The download action checks that the access token is valid, then signs whatever file ID it is given, so any valid token can fetch any product's file.
- **Product descriptions are rendered as raw HTML** without sanitizing, on the same origin as the dashboard.
- **Several unauthenticated server actions** use the service role key with no rate limit or CAPTCHA, including signup and email signup.
- **Login history stores the Supabase access token** in plain text.
- **Stripe webhook failures are not retried.** The event is recorded before it is handled and the route always answers 200.

## Core features

- **Storefront.** One public page per creator with a profile header, social links, and a product list. Five templates (Horizon, Linen, Blush, Midnight, Vivid) with accent color, card color, and font choices.
- **Products.** Four types share one table: downloads, email signups, links, and webinars (`digital_product`, `collect_emails`, `url_media`, and `webinar` in the database). Each has a cover image and a draft or published state. Downloads also have a separate card title and a rich-text product page. Products can be duplicated, soft-deleted, and reordered by dragging.
- **Unlisted links.** A tokenized URL that opens a single product on its own page, with an optional label.
- **Checkout.** Embedded Stripe Checkout on the product page. The buyer does not need an account; a private token in the URL grants access to the purchase page, with a limit of five downloads per file for paid purchases.
- **Creator billing.** Monthly and annual plans with a 14-day trial, plan switching, card updates, invoice history, cancel at period end, and a warning in billing settings when payment fails.
- **Dashboard.** Store visits by traffic source, product views, revenue, leads, orders, and a customer list with lifetime value. Orders and customers export to CSV one page at a time (the 20 orders or 25 customers on screen).
- **Email.** A purchase confirmation and an email-signup confirmation, written as React Email templates and sent through Resend.
- **Integrations.** OAuth connections for Google Meet, Zoom, and Instagram. Tokens are encrypted with AES-256-GCM before they are stored.
- **Account.** Profile and username editing, login history, and sign-out everywhere. Usernames that would collide with a route, such as `pricing` or `terms`, are reserved.

## Troubleshooting and FAQ

**The build fails with `supabaseUrl is required.` or `supabaseKey is required.`**
`NEXT_PUBLIC_SUPABASE_URL` is missing in the first case, `SUPABASE_SERVICE_ROLE_KEY` in the second. A service-role client is created when the server modules load, so both are needed at build time too.

**Every page returns a 500 and the server log says a URL and key are required to create a Supabase client.**
`NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing.

**Signup says "Demo mode: Stripe is not configured, so no card is needed."**
`STRIPE_SECRET_KEY` is blank. Add your Stripe keys to turn on real billing.

**Checkout says "Payment processing not configured".**
Same cause. Paid checkout needs Stripe keys.

**Signup fails with "Failed to set up billing".**
The price IDs are wrong or belong to a different Stripe account or mode than your secret key.

**I paid with a test card and `/purchase/<token>` is a 404.**
The webhook did not arrive. Check that `stripe listen` is running and that `STRIPE_WEBHOOK_SECRET` matches the secret it printed.

**The webhook returns 400 "Invalid signature".**
`STRIPE_WEBHOOK_SECRET` is wrong, or `STRIPE_SECRET_KEY` is blank.

**The purchase page says "No files attached to this product."**
That is the file delivery bug listed under [What is unfinished](#what-is-unfinished).

**An upload fails with "File upload failed. Please try again.", "Image upload failed. Please try again.", or "Failed to upload avatar".**
The browser console will show "Product file upload failed", "Cover image upload failed", or "Avatar upload failed". The storage buckets or their policies are missing. Check that migration `00003` ran.

**Migration `00003` fails with a duplicate key on `storage.buckets`.**
A bucket with one of those names already exists. Delete it and run the migration again.

**Images do not load and Next.js complains about an unconfigured host.**
Add your storage host to `images.remotePatterns` in `next.config.ts`.

**The password reset link lands on `/login?error=expired_link`, or no reset email arrives.**
Do step 4 of the setup: the token-hash email template, the Site URL, and custom SMTP for addresses outside your Supabase team.

**"Too many login attempts."**
Five failed attempts in fifteen minutes for one email address. The counter is in memory, so restarting the server clears it.

**The login form says "Email or Username" but a username does not work.**
Only email sign-in is implemented.

**Connecting Instagram shows an error, or connecting Google Meet or Zoom drops me back on Settings with nothing connected.**
Check two things. The provider's client ID and secret and `NEXT_PUBLIC_APP_URL` must be set (the route's error code is `oauth_not_configured`). `TOKEN_ENCRYPTION_KEY` must be set and be 64 hex characters (the error code is `unknown_error`). For Google Meet and Zoom the error code is lost in a redirect, so look at the server log.

**No emails arrive.**
Without `RESEND_API_KEY` nothing is sent; the server logs that the email was skipped. With a key, `EMAIL_FROM` must be on a domain you have verified in Resend; the default test sender only delivers to your own Resend account address.

**The build warns that the "middleware" file convention is deprecated.**
Next.js 16 prefers the name `proxy`. The warning is harmless.

**Can I use this in production?**
Not as it stands. Fix file delivery, tighten the row level security policies, and decide how creators get paid first.

**Can I change the plan prices?**
Yes. The real amounts are whatever your Stripe prices charge. Update the display values in `src/lib/stripe/config.ts` and the places listed in the Stripe setup step so the app shows the same numbers.

**Are there platform fees?**
There is no fee logic in the code. There is also no payout logic, so today all buyer payments stay in the platform's Stripe account.

## Folder structure

The main folders, not every file.

```
.
├── .env.example             template for .env.local
├── next.config.ts           image host allow-list
├── playwright.config.ts     end-to-end test setup
├── components.json          shadcn/ui configuration
├── public/                  logo and app icons
├── src/
│   ├── middleware.ts        session refresh, route gating, security headers
│   ├── app/
│   │   ├── (marketing)/     landing page, pricing, terms, privacy
│   │   ├── (auth)/          login, forgot password, reset password
│   │   ├── (signup)/        signup wizard
│   │   ├── (onboarding)/    older first-run flow, no longer linked
│   │   ├── (dashboard)/     the creator dashboard
│   │   ├── (storefront)/    public store, product pages, purchase page
│   │   ├── api/             checkout, downloads, exports, OAuth, Stripe webhook
│   │   ├── auth/confirm/    email-link verification
│   │   └── layout.tsx, globals.css, manifest.ts, robots.ts, sitemap.ts
│   ├── components/          UI grouped by feature
│   │   ├── ui/              shadcn/ui primitives
│   │   ├── marketing/       landing page sections
│   │   ├── my-store/        store editor, previews, templates
│   │   ├── products/        product forms and uploads
│   │   ├── storefront/      public store and product pages
│   │   └── analytics, auth, autodm, billing, checklist, checkout, customers,
│   │       dashboard, home, income, integrations, onboarding, purchase,
│   │       settings, signup
│   ├── emails/              React Email templates
│   ├── hooks/               shared React hooks
│   ├── lib/
│   │   ├── actions/         server actions (writes)
│   │   ├── queries/         database reads
│   │   ├── supabase/        browser, server, and service-role clients
│   │   ├── stripe/          Stripe client, plans, status helpers
│   │   ├── integrations/    Google Meet, Zoom, token encryption
│   │   ├── email/           Resend client and send helpers
│   │   ├── validations/     Zod schemas
│   │   └── site-url.ts, reserved-usernames.ts, storage.ts, store-templates.ts, ...
│   └── types/               shared TypeScript types
├── supabase/
│   └── migrations/          00001 to 00020: tables, policies, storage buckets
└── tests/
    └── e2e/                 Playwright specs
```

### Database tables

| Table | Purpose |
| --- | --- |
| `users` | Creator profile, subscription state, store design, setup progress |
| `products` | Every product type in one table, with type-specific fields in a JSONB `metadata` column |
| `product_files` | Files attached to a product |
| `purchases` | Orders, each with a private access token |
| `purchase_downloads` | Download counts per file |
| `email_subscribers` | Leads from email signup products |
| `customers` | Per-creator customer list with lifetime value |
| `social_links` | Links shown in the store header |
| `landing_pages` | Unlisted product links |
| `store_visits`, `page_views`, `link_clicks` | Analytics events. `link_clicks` is written but not read yet |
| `integrations` | Encrypted OAuth tokens |
| `autodm_keywords` | Instagram keyword rules |
| `webinar_meetings` | Meeting details for webinar products (nothing writes to it yet) |
| `login_sessions` | Login history |
| `webhook_events` | Stripe event IDs already processed |

`users.subscription_status` is one of `PENDING`, `ACTIVE_TRIAL`, `ACTIVE_PAID`, `PAST_DUE`, or `CANCELED`. The dashboard is open to the middle three.

## Common endpoints

### Pages

| Path | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page |
| `/pricing` | Public | Creator plans |
| `/terms`, `/privacy` | Public | Placeholder legal pages |
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | Public | Authentication |
| `/dashboard` and everything under it | Signed in, with an active subscription | Creator dashboard |
| `/[username]` | Public | Storefront |
| `/[username]/[slug]` | Public | Product page |
| `/[username]/p/[token]` | Public | Unlisted product link |
| `/purchase/[token]` | Anyone with the token | Receipt and downloads |

### API routes

| Method and path | Auth | What it does |
| --- | --- | --- |
| `POST /api/checkout` | None | Body `{ productId, buyerEmail, buyerName }`. Records a pending purchase and returns `{ clientSecret }` for embedded Stripe Checkout |
| `POST /api/webhooks/stripe` | Stripe signature | Syncs subscription state and completes purchases. Skips the session check |
| `GET /api/download/zip/[purchaseId]?token=` | Access token | Streams all files of a purchase as one ZIP |
| `GET /api/export/sales?productId=` | Signed in | CSV of completed sales. Use `all` for every product |
| `GET /api/export/subscribers?productId=` | Signed in | CSV of email subscribers |
| `GET /api/oauth/google`, `/api/oauth/zoom`, `/api/oauth/instagram` | Signed in | Start an OAuth connection |
| `GET /api/oauth/<provider>/callback` | Signed in | Finish it and store encrypted tokens |
| `GET /auth/confirm?token_hash=&type=` | Public | Verify an email link, then redirect |

### Stripe webhook events

| Event | Effect |
| --- | --- |
| `customer.subscription.created`, `customer.subscription.updated` | Sync status, plan, trial end, and period end to the creator's row |
| `customer.subscription.deleted` | Mark the creator as canceled |
| `checkout.session.completed` | Mark the purchase completed, send the confirmation email, update the customer's lifetime value |
| `customer.subscription.trial_will_end`, `invoice.paid`, `invoice.payment_failed` | Logged only |

Most writes do not go through API routes. They are server actions in [src/lib/actions](src/lib/actions), one file per area: `products.ts`, `checkout.ts`, `billing.ts`, `signup.ts`, `store-settings.ts`, and so on.

## Example use cases

What you can do with Astra as it stands, and where each one runs into something unfinished.

- **A musician with links everywhere.** Add link products for streaming profiles, videos, and a tour page, and share one URL. This works today. Each click is saved to the `link_clicks` table, but no dashboard screen reads it yet.
- **A writer building a mailing list.** Create a free email signup product. Visitors leave a name and email and get a confirmation. The list exports to CSV from `/dashboard/settings/data`, a page that works but is not linked from the sidebar yet.
- **A designer selling a template pack.** Create a download product with a price and publish it. Buyers check out on the product page and get a link to their purchase page by email. Today that page does not offer the file, and the payment stays in the platform's Stripe account, so this one needs the file delivery and payout work listed under [What is unfinished](#what-is-unfinished).
- **A coach sharing one offer.** Create an unlisted link for a published product and send that single-product page to a small group. The product also shows on the public store; hiding it is not built yet.
- **A developer learning the stack.** Read how a subscription product is put together with Next.js server actions, Supabase row level security, and Stripe webhooks, and fix one of the unfinished pieces.
- **A team that wants a starting point.** Fork it, rename it, replace the placeholder legal pages and plan prices, and build your own storefront product on top.

## Design cases

Decisions in the code that are worth knowing about, with the trade-off each one makes.

- **One table for every product type.** `products` has a `type` column and a JSONB `metadata` column for type-specific fields, checked by a Zod schema per type. Adding a type needs no migration beyond the type list, but the database cannot enforce the shape of `metadata`.
- **Buyers have no accounts.** A purchase carries a random access token, and `/purchase/<token>` is the receipt. It keeps checkout to one step. The cost is that the link is the credential, so anyone who has it can download.
- **Webhooks decide what was paid.** The browser never marks a purchase as completed. Only `checkout.session.completed` does, and processed event IDs are stored so that a repeated delivery is ignored.
- **Demo mode instead of mocks.** With no Stripe key the app takes a different, shorter path and labels it on screen. You can explore the dashboard without a Stripe account, and the checks for a missing key are spread through the billing code.
- **Server actions for writes, route handlers for the rest.** Forms call functions in `src/lib/actions`. Route handlers exist where an outside system calls in, a file is streamed, or the browser needs a plain HTTP endpoint: the Stripe webhook, the OAuth start and callback routes, CSV and ZIP downloads, and `POST /api/checkout`, which the embedded Stripe Checkout component fetches for its client secret.
- **Gating in two places.** `src/middleware.ts` refreshes the session, redirects signed-out users on longer paths, and sends creators without an active subscription to a billing page. Any one- or two-segment path counts as a possible storefront and passes the middleware without a session, so pages like `/dashboard/income` are protected by the dashboard layout instead. A new top-level route needs two small edits: add longer public paths to the list in the middleware, and add the route's first segment to `src/lib/reserved-usernames.ts` so no creator can take it as a username.
- **Store design as data.** A template is a set of tokens in `src/lib/store-templates.ts` (colors, font, card style), and the creator's choices are columns on `users`. The dashboard preview and the public page read the same values.
- **Encrypted integration tokens.** OAuth tokens are encrypted with AES-256-GCM using a key that lives only in the environment, so a database leak alone does not expose them.
- **Configuration through the environment.** The site URL, sender address, and every third-party key come from environment variables, so a fork does not need code changes to run on its own domain.

## Contributing

Issues and pull requests are welcome. For anything bigger than a bug fix, open an issue first so we can agree on the approach before you spend time on it.

Good places to start are the items under [What is unfinished](#what-is-unfinished), in roughly that order.

Before you open a pull request:

- Run `pnpm exec tsc --noEmit` and `pnpm build` and make sure both pass.
- Run `pnpm lint`. It has existing errors, so the bar is not adding new ones.
- Do not add copy, images, or code taken from other products.

## Security

If you find a security problem that is not already listed under [Security gaps](#security-gaps), please do not open a public issue. Use GitHub's private vulnerability reporting on this repository (the **Security** tab, then **Report a vulnerability**). If you do not see that button, open an issue that says only that you have a security report, with no details, and I will get in touch.

## Acknowledgements

Astra is built on other people's open-source work:

- [Next.js](https://nextjs.org) and [React](https://react.dev) (MIT)
- [Supabase](https://supabase.com) client libraries (MIT)
- [Stripe](https://stripe.com) SDKs (MIT)
- [shadcn/ui](https://ui.shadcn.com) (MIT, Copyright (c) 2023 shadcn), which generated the primitives in `src/components/ui`, and [Radix UI](https://www.radix-ui.com) (MIT) underneath them
- [Tailwind CSS](https://tailwindcss.com) (MIT), [Lucide](https://lucide.dev) icons (ISC), [Recharts](https://recharts.org) (MIT), [dnd-kit](https://dndkit.com) (MIT)
- [Resend](https://resend.com) and [React Email](https://react.email) (MIT)
- [React Hook Form](https://react-hook-form.com) (MIT) and [Zod](https://zod.dev) (MIT)
- [Playwright](https://playwright.dev) (Apache-2.0)
- Fonts loaded through `next/font/google`: Geist, Geist Mono, Inter, Fraunces, Noto Serif Display, Plus Jakarta Sans, and DM Serif Display (SIL Open Font License 1.1)
- Country flags in the phone field are [Twemoji](https://github.com/twitter/twemoji) (CC-BY 4.0), loaded by `react-international-phone`

Dependencies are installed from npm and keep their own licenses.

### Trademarks

Astra is an independent project. It is not affiliated with, sponsored by, or endorsed by any other creator-storefront or link-in-bio product, and it contains no code from one. Stripe, Supabase, Resend, Vercel, Instagram, Zoom, Google Meet, and the other product names in this repository are trademarks of their owners. They appear only to describe what Astra connects to.

## Citation

If you use Astra in a project, a course, or a write-up, a link back to this repository is appreciated. In BibTeX:

```bibtex
@software{astra,
  author = {Ryan},
  title  = {Astra: an open-source link-in-bio storefront for creators},
  year   = {2026},
  url    = {https://github.com/paymentblocked/astra}
}
```

## License

Astra is released under the [MIT License](LICENSE). You can use, copy, modify, and distribute it, including commercially, as long as the copyright and license notice stay with it. It comes with no warranty.
