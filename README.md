# HonestClaim

An honest second look at your health insurance claim settlement.

HonestClaim helps Indian health insurance policyholders whose claim was short-paid or rejected. They upload the settlement letter, the final hospital bill and the policy document. We audit every deduction, show the recoverable amount free, and charge a flat ₹299 for the full report and a ready-to-file grievance letter.

> **Stage:** concierge MVP. Audits are done by hand with AI help, and results are sent on WhatsApp. There is no login, dashboard or automated pipeline yet.

## Principles

- The policyholder files any complaint in their own name. We don't represent them.
- We never promise an outcome.
- If a deduction is valid, we say so.
- Uploaded documents are stored privately in India and deleted automatically after **29 days**.

## Tech stack

| Layer | Choice |
|---|---|
| Site | Static HTML, CSS and vanilla JS, mobile-first |
| Hosting | Cloudflare Pages (free), custom domain honestclaim.in |
| Server code | Supabase Edge Functions (`case`: uploads and daily cleanup; `admin`: owner dashboard) |
| Database and storage | Supabase, Mumbai region (`ap-south-1`) |
| Payments | Razorpay payment links |
| Contact | WhatsApp click-to-chat |

## Project structure

```
honestclaim/
├── site/                  # Everything Cloudflare Pages publishes (incl. _headers, robots.txt, sitemap.xml)
│   ├── index.html         # Landing page
│   ├── upload.html        # Placeholder until the upload form is built
│   ├── css/styles.css     # Mobile-first styles and design tokens
│   ├── js/main.js         # Small enhancements only, no framework
│   └── assets/            # Images, icons, favicon
├── supabase/migrations/   # SQL for tables, storage policies, retention
├── docs/                  # Decisions, roadmap, copy drafts
└── .env.example           # Environment variables (never commit real values)
```

## Running locally

No build step is needed. Open `site/index.html` in a browser, or serve the folder:

```bash
npx serve site
```

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

## Deployment

Live at **https://honestclaim.in**. Cloudflare Pages deploys automatically from the `main` branch and publishes the `site/` folder (no build step). Security and cache headers are in `site/_headers`. Batch changes into one push: each push is one build.

The admin and upload pages are kept out of search results (`site/_headers`, `robots.txt`).

## Docs

- [Roadmap](docs/roadmap.md): the step-by-step build plan
- [Decisions](docs/decisions.md): what we decided and why
- [Design](docs/design.md): colours, type, motion and the research behind them

## Status

Private repository. All rights reserved.

## Audit kit

The manual audit process lives in [`docs/audit-kit/`](docs/audit-kit/0-workflow.md): rules with sources, a deduction playbook, the IRDAI non-payable lists, templates and a calculator (`docs/audit-kit/tools/audit_calc.py`).

## Case dashboard

`site/admin.html` is the owner's private case dashboard. Sign-in is by email link, and access is checked on the server by the `admin` Edge Function against `private.settings.admin_emails`.
