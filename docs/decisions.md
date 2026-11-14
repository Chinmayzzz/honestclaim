# Decisions

| Date | Decision | Why |
|---|---|---|
| 10 Nov 2026 | Name: **HonestClaim** | No existing company or product found under this name. Fits the rule that we say so when a deduction is valid. |
| 10 Nov 2026 | Dropped "FairClaim" | "fairClaims by Policygaido" is a near-identical Indian product (Product Hunt, Nov 2026). |
| 10 Nov 2026 | Price: ₹299 | Flat fee for the full report and grievance letter. The recoverable amount is shown free. |
| 10 Nov 2026 | English only | Keep the MVP small. Revisit Hindi after the kill-criteria window. |
| 10 Nov 2026 | Documents deleted after 29 days | Enough time to audit, deliver and answer follow-ups, while keeping as little health data as possible. |
| 10 Nov 2026 | No custom domain yet | Launch on a free `*.netlify.app` subdomain. Buy `honestclaim.in` if traction or Razorpay requires it. |
| 10 Nov 2026 | Static HTML/CSS/JS, not Next.js | One landing page and one form need no framework. It's faster to ship and easier to change. |
| 11 Nov 2026 | Design: calm palette, auditor's green and highlighter marigold; Newsreader and Mukta | Based on trend research. Details in [design.md](design.md). |
| 11 Nov 2026 | Motion in plain CSS, no animation library | Scroll-linked CSS animation now works in all major browsers. Keeps the page fast. |
| 11 Nov 2026 | Logo: Highlighted H | Chosen from four concepts. Distinctive as an app icon and ties to the audit's highlighter. |
| 11 Nov 2026 | Only the nav bar says "Check my claim"; the hero button is "See how it works" | Avoid two identical buttons on one screen. The nav button is sticky, so it is always visible. |
| 11 Nov 2026 | Light and dark themes, defaulting to the device setting, with a switch in the nav bar | Many visitors use dark mode at night; a saved choice beats forcing one look. |
| 13 Nov 2026 | Redesign: "the marked-up bill" (navy, highlighter yellow, Bricolage Grotesque), chosen from five 3D hero directions | Shows the service at a glance; the bill running off the screen invites scrolling. |
| 13 Nov 2026 | Cursor glow and 3D sections across the whole page; flip cards for "What we check" | Owner's request for an interactive, modern feel. |
| 13 Nov 2026 | Laptop-first for now; phones get a simplified single-column layout | Full phone and tablet design comes next. |
| 14 Nov 2026 | Phone and tablet layouts in the same page | One link for every device; the layout adapts by screen width. |
| 14 Nov 2026 | Free estimate within 12 hours; full report in 24 to 48 hours | Owner's commitment, to be shown on the site and legal pages. |
| 14 Nov 2026 | Keep gentle motion on phones set to "reduce motion" | Owner's phone (likely battery saver) hid all animation. Large effects (parallax, tilt) still switch off for those visitors. |

## Open items

- Founder name and contact email on the site
- WhatsApp number and a typical reply time to show on the page
- Footer disclaimer on the landing page is a draft until the lawyer consult
- `site/upload.html` is a placeholder until the upload form is built
- Lawyer consult on third-party representation before the Ombudsman
- Disclaimer wording and health-data consent text
- Trademark search (IP India, classes 36 and 45)
