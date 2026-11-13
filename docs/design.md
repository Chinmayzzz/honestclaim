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

With "reduce motion" on, or without JavaScript, the page shows the finished state and nothing moves. The cursor glow, tilt and scroll effects are in `js/main.js`.

## Layout

Laptop-first. Below `60rem` the page falls back to a single column with the 3D effects simplified. A proper phone and tablet design is still to do.

## Rules for copy

- Plain words. No outcome promises. Say when the insurer is right.
- The price appears only in the Pricing section.
- Only the nav bar says "Check my claim".
- Example figures are always labelled.
