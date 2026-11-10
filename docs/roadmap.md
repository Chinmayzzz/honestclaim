# Roadmap

Live site: https://honestclaim.netlify.app (deploys automatically from `main`; hidden from search engines until launch).

Each step ends with something that works. The site is built mobile-first throughout, because most visitors will arrive from WhatsApp on a phone.

## 1. Repo and skeleton ✅
README, folder structure, Netlify config, env template, decisions log.

## 2. Landing page copy ✅
Write the words before the design. Sections:
1. **Hero:** the problem in one line, the promise ("see what's recoverable, free"), one button.
2. **How it works:** upload → we audit → free estimate on WhatsApp → ₹299 for the full report and letter.
3. **What we check:** non-payable items, room-rent proportionate deductions, co-pay, sub-limits, PPN/reasonable-and-customary cuts, rejection grounds.
4. **Honest by design:** we tell you when the insurer is right; you file in your own name; no outcome promises.
5. **Pricing:** free estimate; ₹299 full report and grievance letter.
6. **Privacy:** stored in India, private, deleted after 29 days.
7. **FAQ.**
8. **Footer:** disclaimer, privacy, terms, refund policy, WhatsApp.

## 3. Design system and layout ✅
See [design.md](design.md).
- Design tokens in CSS custom properties: colours, type scale, spacing, radius.
- Mobile layout first (360 px), then breakpoints at 44rem (tablet) and 60rem (desktop).
- Fluid type with `clamp()`, tap targets of at least 44 px, and AA colour contrast.

## 4. Build the landing page ✅ (first version, awaiting review)
- Semantic HTML, one CSS file, almost no JS.
- Test after every section on a narrow viewport, then wider ones.
- Lighthouse target: 95+ on performance and accessibility, on mobile.

## 5. Legal pages
Privacy policy, terms of use, refund policy, disclaimer. Razorpay checks for these during activation.

## 6. Upload form
- Fields: name, WhatsApp number, insurer, claim type (short-paid or rejected), three files.
- A consent checkbox for processing health data, which must be ticked before submitting.
- Client-side checks: file type (PDF, JPG, PNG) and size limit.

## 7. Supabase backend (Mumbai)
- A private storage bucket, with no public read.
- A `cases` table: insurer, deduction types, amount recoverable, paid, outcome, created_at, delete_after.
- A Netlify Function issues signed upload URLs, so the service key never reaches the browser.

## 8. Auto-deletion after 29 days
A daily scheduled job deletes files and clears personal fields where `delete_after < now()`. The anonymised case stats are kept.

## 9. Payments and WhatsApp
- Razorpay payment link for ₹299.
- A WhatsApp click-to-chat button with a pre-filled message.
- The thank-you page after upload explains what happens next.

## 10. Launch checks
- Real-device test on Android Chrome and iPhone Safari.
- An end-to-end test: upload, then confirm the file lands in Supabase and gets deleted on schedule.
- Deploy to Netlify and share the link.
