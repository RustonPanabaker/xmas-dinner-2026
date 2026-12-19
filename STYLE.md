# Style guide: Christmas Dinner 2026

A warm, classic holiday look that stays easy to read on a phone. It should feel like a handwritten
menu card on a dining table, not like a flashy website.

## Principles

1. **Readable first, festive second.** The plan must be scannable at arm's length on a 360 px phone.
2. **Decoration is quiet.** One subtle pine/snowflake motif, no animation, no snowfall effects.
3. **Every person is findable.** Names always appear in the same "person chip" style so relatives can
   spot their own jobs quickly.
4. **Missing info is obvious.** Empty fields show a dashed gold "TBD" chip, never a blank.

## Colour

| Token | Hex | Use | Contrast on cream |
|---|---|---|---|
| `--cream` | `#FBF6EC` | Page background | — |
| `--paper` | `#FFFDF8` | Cards | — |
| `--ink` | `#2B1D14` | Body text | 15.6:1 |
| `--ink-soft` | `#5C4A3D` | Secondary text, labels | 8.1:1 |
| `--red` | `#8B1E2D` | Headings, Christmas Eve accent, primary button | 8.6:1 |
| `--pine` | `#1F4D3A` | Christmas Day accent, links, person chips | 9.3:1 |
| `--gold` | `#B8892B` | Decorative rules, borders, icons only (not text) | 2.9:1 |
| `--gold-text` | `#7A5A12` | Gold-coloured text (TBD chip) | 6.0:1 |
| `--line` | `#E7DCC6` | Dividers, table borders | — |

All text pairs meet WCAG AA (4.5:1). Gold is never used for text at its decorative shade.

## Typography

- **Display:** *Fraunces* (Google Fonts), weights 600/700, for the page title, event names and section headings.
- **Body:** *Inter* (Google Fonts), weights 400/600, for everything else.
- Fallbacks: `Georgia, serif` and `system-ui, sans-serif`.
- Base size 17 px on mobile, line-height 1.55. Headings scale with `clamp()`.

## Layout

- Mobile-first, single column. At ≥ 860 px the two event cards sit side by side.
- Max content width 1100 px; 16 px side padding on phones.
- Cards: `--paper` background, 1 px `--line` border, 14 px radius, a 4 px top border in the event's accent colour.
- Section order: Hero → Event cards → Who's doing what → Notes → Comments.

## Components

- **Person chip:** pine text on a pale pine tint, pill shape. Used for every name.
- **TBD chip:** dashed `--gold` border, `--gold-text` text, uppercase "TBD".
- **Diet tag:** small outlined pill (`GF`, `V`, `DF`, `NF`) after a dish name.
- **Buttons/inputs:** min height 44 px, 2 px focus ring in `--pine`.
- **Addressed comment:** 60 % opacity plus a "✓ addressed" tag.

## Voice

Warm, brief and practical. "Bring by 4:30" rather than "Please ensure arrival prior to…". Use first
names only. No street addresses on the page (the repo is public).
