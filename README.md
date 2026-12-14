# HonestClaim

**An honest second look at Indian health-insurance claim settlements.** Built with Claude.

HonestClaim (honestclaim.in, Nov–Dec 2026) helped people in India check whether their health-insurance claim had been unfairly cut or rejected. It checked each deduction against IRDAI regulations and the policy wording, and said plainly when a cut was fair.

I designed, built, launched and marketed it solo in about five weeks: idea to live payments in 12 days, then three weeks of iteration and launch marketing. It made its first sales, and I shut it down on 12 Dec 2026 when paid acquisition showed the channel couldn't reach people at the moment they had the problem. All live systems (database, hosting, payment keys) have been deleted; this repository is kept as a record of the work.

> **How it was built:** with Claude as my coding partner. I owned the product decisions, regulatory research and rules, design direction, testing, launch and marketing; Claude wrote and checked much of the code under my direction. Commits authored "Claude" in the history reflect that.

## What it did

| Part | What it did | Price |
|---|---|---|
| Free check | 4 questions about the settlement letter, about a minute, no uploads. Shows each type of cut as *often challengeable*, *depends* or *usually valid*, with the rule in one line | Free |
| Audit kit | The user types figures from the bill, letter and policy; every line is checked and a live "may be recoverable" total updates as they type | ₹99, 30 days |
| Report | Dashboard with charts and a ranked "what to do" list, plus a 4-page printable PDF | Included |
| Grievance letter | Pre-filled letter citing the exact IRDAI clauses, sent by the user in their own name; editable, downloadable, opens as an email draft | Included |
| Guides | 6 plain-English guides to common deductions and how to complain (insurer, Bima Bharosa, Ombudsman) | Free |

**Product principles:** never promise an outcome; say when the insurer is right; the customer files in their own name; no uploads of medical papers; no share of any money recovered.

## Architecture

A static site on a CDN talked to a small serverless backend. Money moved only through Razorpay, and all business logic and data stayed server-side in India.

| Layer | Technology | Why |
|---|---|---|
| Frontend | Static HTML, CSS, vanilla JS on Cloudflare Pages | Fast, cheap, no framework to maintain. PageSpeed 97 performance, 100 SEO on mobile |
| Backend | Supabase Edge Functions (Deno, TypeScript) | Serverless endpoints, secrets kept server-side |
| Database | Supabase Postgres (Mumbai), row-level security, pg_cron | Data stays in India; automatic deletion jobs |
| Payments | Razorpay Standard Checkout and Payment Pages, signed webhooks | UPI, cards and net banking |
| Auth | Supabase magic links for an admin allow-list; random hashed tokens for customers | No passwords stored anywhere |
| Analytics | Own events table with UTM source and per-step events | Funnel visibility without an ad pixel on a health-data product |

## Engineering highlights

- **Rules engine from official sources.** [`supabase/functions/kit/engine.ts`](supabase/functions/kit/engine.ts) is a TypeScript port of my Python audit calculator ([`docs/audit-kit/tools/audit_calc.py`](docs/audit-kit/tools/audit_calc.py)). Every verdict cites the exact clause: IRDAI's Master Circular on Health Insurance (2024), the 2019 non-payable items lists, the 2019 exclusions guidelines, the 2020 proportionate-deduction circular and the 2020 standard definitions.
- **Regression checks on every logic change.** When the free check went from 8 screens to 4, verdicts were compared across all 86,832 answer combinations to prove nothing changed; a later wording rewrite was checked across 53,760 cases. Deployed function code was compared byte for byte with the repository.
- **Payments done safely.** Server-created orders, signature verification with a constant-time compare, a signed webhook as a backup path, and private kit links that are 24-byte random tokens stored only as SHA-256 hashes, valid 30 days.
- **Security audit (30 Nov 2026).** Content-Security-Policy with a build step that fails if an inline script isn't hashed in the policy; HSTS, frame, MIME, referrer and permissions policies; database tables closed to public roles; admin sign-in that can't create accounts; git history reviewed for secrets.
- **Privacy by design.** No medical documents uploaded, no IP addresses stored, consent recorded with version and time, and nightly deletion (unpaid checks after 90 days, paid cases after 12 months, logs after 7 days).
- **Quality checks.** Automated runs at 320, 375, 768, 1280 and 1440 px in light and dark themes across the check, checkout, kit and report flow.

## Repository layout

```
honestclaim/
├── site/                     # The static site Cloudflare Pages published (no build step)
│   ├── index.html            # Landing page
│   ├── check.html            # Free 4-question claim check
│   ├── kit.html              # Paid audit kit, report and grievance letter
│   ├── admin.html            # Owner dashboard (magic-link sign-in)
│   ├── guides/               # 6 plain-English guides (generated by tools/build_guides.py)
│   ├── js/                   # check.js, kit.js, admin.js, main.js (vanilla JS)
│   ├── css/
│   ├── assets/               # Favicon and a sample report for a fictional case
│   └── _headers              # Security headers and Content-Security-Policy
├── supabase/
│   ├── functions/
│   │   ├── case/             # Free check: validation, rate limits, category verdicts
│   │   ├── pay/              # Razorpay orders, signature checks, webhook
│   │   ├── kit/              # Audit kit API and the rules engine (engine.ts)
│   │   └── admin/            # Owner dashboard API
│   └── migrations/           # SQL: tables, row-level security, retention jobs
├── docs/                     # Decision log, design notes and the audit method (see docs/README.md)
├── tools/                    # Python build script and content for the guides
└── .env.example              # Function secrets the code expects (no real values)
```

## Running it locally

The site needs no build: `npx serve site`, then open the local address it prints. The live backend has been deleted, so the free check and kit will not return results until you point the `your-project-ref` URLs in `site/js/` at your own Supabase project, deploy the functions in `supabase/functions/` and set the secrets listed in `.env.example`.

Contact details, account identifiers and payment links in this public copy are placeholders (for example `+91 00000 00000` and `hello@example.com`).

## Results and lessons

Seven channels tested in four weeks (Instagram ads, SEO, X, Quora, Reddit, Product Hunt, LinkedIn), all tracked with my own UTM event logging. By shutdown: 487 tracked events, about 25 checks started, 6 completed, and 2 paying customers. Paid Instagram reach sent 182 visitors and produced one started check, so I stopped at about ₹1,400 of ad spend.

- **Demand timing beats targeting.** A cut claim is an event people search for when it happens; a broad social feed rarely catches them at that moment.
- **Measure before scaling.** Owning the funnel data let me read a channel within days and stop early.
- **Simplify the first step,** and prove the logic unchanged before shipping.
- **Trust is a feature.** Saying when a cut is fair, citing official clauses and refusing uploads were product decisions.
- **Close down responsibly.** Customer data deleted, database and hosting removed, payment keys revoked.

## Note

The legal pages and rules reflect Indian regulations as of late 2026 and are not legal advice. The code is shared for reference; all rights reserved.

Built by [Chinmay Bokolia](https://github.com/Chinmayzzz).
