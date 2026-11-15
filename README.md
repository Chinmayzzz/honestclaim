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
| Hosting | Netlify (free `*.netlify.app` subdomain for now) |
| Server code | Netlify Functions (signed upload URLs, scheduled cleanup) |
| Database and storage | Supabase, Mumbai region (`ap-south-1`) |
| Payments | Razorpay payment links |
| Contact | WhatsApp click-to-chat |

## Project structure

```
honestclaim/
├── site/                  # Everything Netlify publishes
│   ├── index.html         # Landing page
│   ├── upload.html        # Placeholder until the upload form is built
│   ├── css/styles.css     # Mobile-first styles and design tokens
│   ├── js/main.js         # Small enhancements only, no framework
│   └── assets/            # Images, icons, favicon
├── netlify/functions/     # Serverless functions (upload URLs, cleanup)
├── supabase/migrations/   # SQL for tables, storage policies, retention
├── docs/                  # Decisions, roadmap, copy drafts
├── netlify.toml           # Build and headers config
└── .env.example           # Environment variables (never commit real values)
```

## Running locally

No build step is needed. Open `site/index.html` in a browser, or serve the folder:

```bash
npx serve site
```

Once Netlify Functions are added, use the Netlify CLI so they run locally as well:

```bash
npx netlify dev
```

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Set the same values in the Netlify dashboard under **Site configuration → Environment variables**. Never commit `.env`.

## Deployment

Live at **https://honestclaim.netlify.app**. Netlify deploys automatically from the `main` branch and publishes the `site/` folder. Every pull request gets a preview URL.

Until launch, `netlify.toml` sends `X-Robots-Tag: noindex` so search engines don't list the site. Remove that line at launch.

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
