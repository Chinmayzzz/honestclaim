# HonestClaim: decisions log

Last updated: 15 Nov 2026

## Owner and contact (for legal pages, upload form, WhatsApp button)
- **Founder:** Chinmay Bokolia
- **Contact email:** fuzzikicreations@gmail.com
- **WhatsApp:** +91 74280 78267
- **Free estimate:** reply within 12 hours
- **Full report:** delivered in 24 to 48 hours
- **Not shown on the website (owner's choice, 15 Nov 2026):** the owner's name and the business address. The site names a "grievance officer" by role, reachable on WhatsApp and email.

## Decided
- **Name:** HonestClaim. Searches found no company or product with this name. Nearest names are US-based and in different markets (Honest Care: prescription-drug denial appeals; Honest Policy: auto/home insurance comparison).
- **Rejected name:** FairClaim. "fairClaims by Policygaido" is a near-identical Indian product (AI for rejected or short-paid claims, free grievance letters) launched on Product Hunt in Nov 2026. FairClaims Inc. (US, 2014) also exists.
- **Price:** ₹299 for the full report and grievance letter. Shown only in the Pricing section; elsewhere the page says "the full report".
- **Language:** English only for now.
- **Document retention:** 29 days, then automatic deletion. Unfinished uploads are deleted after 7 days. Contact details and the case summary are deleted after 12 months. The home page says files are "kept safe"; the privacy policy names Supabase in Mumbai.
- **Domain:** not buying yet. Live on the free subdomain https://honestclaim.netlify.app.
- **Code:** private GitHub repo `Chinmayzzz/honestclaim`. Static HTML, CSS and vanilla JS (no Next.js). Roadmap, decisions and design notes live in the repo's `docs/` folder.
- **Hosting:** Netlify project "honestclaim", public, deploying automatically from `main`. Hidden from search engines (`X-Robots-Tag: noindex` in `netlify.toml`) until launch.
- **Backend (14 Nov 2026):** Supabase project `honestclaim` (ref `ostelutjsqabugyabqtf`, Mumbai, free tier). Private bucket `claim-documents` (10 MB per file; PDF and photos). `cases` table locked to the server. Edge Function `case` creates cases, hands out one-time upload links and runs the daily deletion at 03:00 IST. Limits: 3 uploads per WhatsApp number per day, 300 per day overall.
- **Upload form (14 Nov 2026):** name, WhatsApp, insurer, short-paid or rejected, the three documents (up to 10 files each), a consent box with a plain-language data notice, and an "18+ and policyholder or have permission" box. Success screen shows the case reference (HC-XXXXXX) and a prefilled WhatsApp button.
- **Legal pages (14 Nov 2026):** privacy policy, terms of service, refunds and delivery (full refund if the report isn't delivered in 48 hours or can't be prepared; refunds in 5 to 7 working days), contact (grievance officer named by role only). Linked from every footer. Drafts until the lawyer consult.
- **Design (13 Nov 2026):** "the marked-up bill". Navy ink, highlighter yellow, pen-blue notes, Bricolage Grotesque. Chosen from five 3D hero directions.
- **Interaction:** highlighter glow follows the cursor or finger; 3D in every section; moving health-themed props, ECG dividers and a deductions ticker. Motion stays on but is toned down under "reduce motion".
- **Devices:** one link for phone, tablet and laptop; layout adapts by screen width. Approved 14 Nov 2026.
- **Themes:** light and dark. Defaults to the device setting; the nav switch overrides it and is remembered per device.
- **Logo:** "Highlighted H": white H on a navy tile with a yellow highlighter crossbar.
- **Calls to action:** the nav "Check my claim" and the start section's "Upload documents" go to the upload form; the hero button says "See how it works".

## Status (14 Nov 2026)
- Live and tested end to end: a real upload from the live site reached private storage, and the automatic deletion removed it.
- Next: Razorpay ₹299 payment link, then launch checks.

## Pending
- Check whether Razorpay or the Consumer Protection (E-Commerce) Rules require the grievance officer's name or the address on the site. If so, decide with the owner what to show.
- Owner: Razorpay sign-up and KYC.
- Lawyer consult on the disclaimer, terms and consent wording.
- Remove the noindex header at launch.
- Domain purchase (honestclaim.in preferred) and IP India trademark search in classes 36 and 45.

## Competitors to watch
- fairClaims by Policygaido: free AI analysis and grievance letters. Our edge: a hand-checked audit that also tells you when a deduction is valid.
