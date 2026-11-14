# Design

Current design (13 Nov 2026): **"the marked-up bill"**. It replaced the earlier green "calm" design.

## Idea

A hospital bill being marked up by an auditor: highlighter on the lines worth challenging, a green tick on the valid cuts, and pen notes in the margin. The hero shows exactly that on an example bill.

## Colour

| Name | Light | Dark | Use |
|---|---|---|---|
| Background | `#EEF1F7` | `#0A1226` | Page, with a dot grid |
| Ink | `#0E1B3D` | `#EEF1F7` | Text |
| Soft | `#4B5672` | `#A9B4CF` | Secondary text |
| Highlighter | `#FFE14D` | same | Marks, cursor glow, dark-theme buttons |
| Pen | `#2447F9` | same | Handwritten notes, focus ring |
| OK | `#128A5A` | `#4FD39A` | Valid ticks |
| Paper | `#FFFFFF` | same | Documents stay white in both themes |

The dark values appear twice in `styles.css` (device setting and the switch) and must stay identical.

## Type

- **Bricolage Grotesque** for everything, 800 weight for headings.
- **Caveat** only for the handwritten notes on the bill.

## Logo

Highlighted H: white H on a navy tile with a yellow highlighter crossbar (`i-logo` symbol and `site/assets/favicon.svg`).

## Interaction and 3D

| Where | What |
|---|---|
| Whole page | A highlighter glow follows the cursor in the background |
| Hero | The bill lies in perspective and floats gently. Its highlights, notes and ticks appear together as the page loads. It lifts toward you on hover |
| How it works | Four cards on a curve. They pop up in turn as the section scrolls in, and the hovered card comes well forward |
| What we check | Flip cards: "The insurer says" / "We check". Hover on laptop, tap or key press elsewhere |
| Honest band | Cards lean toward the cursor |
| Pricing | The receipt stays still, with a yellow edge and highlighted prices |
| Privacy | 29 day-pages stand up as you scroll |
| Start | The three documents sit in a 3D stack. Clicking the stack turns the top document over and under; clicking a document's name on the left brings it to the top |

### Moving health elements (every screen size)

- **Floating props:** capsules, a pill strip, stethoscope, thermometer, syringe, bandage, a green medical plus and a heart, all items that appear on hospital bills. Two or three per section, in the page margins on laptops and peeking in from the edges on phones. They bob gently and shift with the scroll.
- **Heartbeat dividers:** an ECG line between sections with a green pulse running along it. They replace hard section borders.
- **Deduction ticker:** a yellow strip under the hero with deduction types (medicines, consumables, room rent cut, ICU charges and more), each with an icon, moving past. It pauses on hover.
- **Blended sections:** the dark "Honest" band and the footer fade in from the page instead of starting with a hard edge. On phones and tablets, blocks fade up as they arrive.

### Phone text

Phones show a shorter version of the copy: `.m-hide` text is left out and `.m-only` text replaces it. Step and vow descriptions, the privacy details and long intros are dropped; headings, prices, ticks, the FAQ and the legal footer stay.

Motion runs on every device, including phones set to "reduce motion" or "remove animations" (many phones switch this on with battery saver). For those visitors it is toned down: slower ticker, smaller bobbing, no hero float, and no scroll parallax or cursor tilt. The ticker pauses on hover or tap. Without JavaScript the page shows the finished state.

## Layout and devices

One page and one link for every device. The layout adapts to the screen width:

| Screen | Width | What changes |
|---|---|---|
| Phone | under 44rem (704px) | Single column. The hero bill sits under the text, sized to the screen, with a gentler tilt; tap it to straighten it. How it works and What we check each become a row of cards you swipe, with dots showing your place; the side step cards turn away in 3D. The 29-day strip and the document stack stay open once revealed. Smaller document stack under the list. Under 384px the logo mark hides so the bar fits |
| Tablet | 44rem to 60rem | Single column with a large hero bill. Steps two by two. Flip cards two across. Medium document stack |
| Laptop | 60rem and up | The full design: bill beside the text, steps on a 3D curve, three flip cards across, large stack |

On touch screens the yellow glow follows the finger. The glow is a fixed layer (`body::before`), which also works on iPhones.

## Rules for copy

- Plain words. No outcome promises. Say when the insurer is right.
- The price appears only in the Pricing section.
- Only the nav bar says "Check my claim".
- Example figures are always labelled.
