# Design

The landing page should feel calm, formal and kind to someone who has just come out of a hospital stay and a short-paid claim.

## Idea

The page is built around one image: a settlement letter being audited. An auditor's green tick marks what is valid, and a highlighter marks what is worth challenging. The hero shows exactly that on an example claim, so a visitor understands the service before reading a paragraph.

## What the research said (November 2026)

- **Calm design** is the current direction for finance and health sites: neutral tones with accent highlights, generous spacing, one clear action per screen.
- **Motion should explain, not decorate.** Keep to one main animation, respect "reduce motion", avoid autoplay video and scroll-jacking.
- **Show real money early.** Prices and example figures belong at the top of the page.
- **Scroll-linked CSS animation** is in all major browsers' latest versions, but older iPhones (before iOS 26) lack it, so the scroll effects use a small script instead (see Motion).
- **Mobile first.** Most visitors arrive on a phone.

## Logo

**Highlighted H** (chosen 11 Nov 2026): a white H on a green rounded tile, with a marigold highlighter stroke as its crossbar. The highlighter is the same mark the audit uses for "worth challenging".

- Source: the `i-logo` symbol in `site/index.html`, and `site/assets/favicon.svg`
- Colours: tile `#1F7A5C`, letter `#FCFDFC`, highlighter `#F2C14E`
- Always shown with the wordmark "HonestClaim" in Newsreader, except as the browser-tab icon

## Colour

| Name | Value | Use |
|---|---|---|
| Mist | `#EEF3F1` | Page background |
| Paper | `#FCFDFC` | Documents, light bands |
| Ink | `#14323A` | Text, dark band, footer |
| Slate | `#4A6169` | Secondary text |
| Auditor green | `#1F7A5C` (deep `#175E47`) | Buttons, "valid" |
| Marigold | `#F2C14E` (wash `#FBEBC0`) | Highlighter, "worth challenging" |

Every text and background pair meets WCAG AA contrast. Verdicts never rely on colour alone: each has an icon and a word.

### Dark theme

The site follows the device's light or dark setting by default. The round switch on the right of the nav bar overrides it, and the choice is remembered on that device (saved in the browser as `hc-theme`). Visitors who have not chosen keep following the device, even if it changes while the page is open.

| Name | Dark value |
|---|---|
| Mist (background) | `#0F2329` |
| Paper | `#132B33` |
| Ink (text) | `#E6EFEC` |
| Slate | `#A7BCB8` |
| Green / deep | `#5CC79D` / `#7FD3AE` |
| Green wash | `#173D33` |
| Marigold wash | `#4D3D12` |
| Line | `#2A4850` |

All dark text pairs measure 5.8:1 or higher. The dark values appear twice in `styles.css` (for the device setting and for the switch) and must be kept identical.

The switch is an "eclipse": a shadow slides across the sun to leave a crescent moon, the rays fold away and two marigold stars appear. Page colours ease over in 0.35s. Under "reduce motion" it changes instantly.

## Type

- **Newsreader** (serif) for headings. It reads like a formal letter.
- **Mukta** (sans, by Ek Type, Mumbai) for body text and all figures. It is highly legible on Indian phones and includes the ₹ sign.
- Body text is 18px with a 1.6 line height.

## Motion

| Where | What | Trigger |
|---|---|---|
| Hero | The example settlement is read line by line; verdicts appear; the recoverable amount counts up | Once, when the slip is on screen. "Play again" replays it |
| How it works | The rail fills and step numbers light up | Scroll position |
| Privacy | The 29-day strip fills | Scroll position |
| Questions | Answers slide open and closed | Tap |

Scroll effects and the FAQ slide run from `js/main.js` using plain scroll events and the Web Animations API, so they work on every current phone browser (iOS 13+). With "reduce motion" switched on, or without JavaScript, the page shows the finished state and nothing moves.

## Breakpoints

- Base: 360px phones (checked down to 320px)
- `44rem`: tablet (two-column ledger and pricing)
- `60rem`: desktop (two-column hero and sections, navigation links)

## Rules for copy

- Plain words. No outcome promises. Say when the insurer is right.
- The hero example is always labelled as an example.
- One name per action: "Check my claim" leads to "Upload documents".
