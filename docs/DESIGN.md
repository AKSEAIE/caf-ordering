# Design rules

The look comes from the cafeterias themselves: a dark signboard with large white
lettering, a saffron panel under it, and a plain price list. Every page follows
these rules. The colours and sizes live in `src/app/globals.css`; Tailwind's
default palette, shadows and radii are switched off, so nothing else is available.

## Colour: each one has a job

| Token | Job |
| --- | --- |
| `ink` | Text and the main button |
| `ink-soft` | Secondary text |
| `line`, `wash` | Dividers and quiet backgrounds |
| `alert` | Red, and nothing else is: new-order alerts, errors, destructive actions |
| `awning` | "Look here": the category strip, waiting states, card payments, the panel under the sign on the customer's home screen, the initials of an open cafeteria |
| `go` | Accept, delivered, saved |

No gradients, no tinted decoration, no colour that carries no meaning.
Text contrast is at least 4.5:1 (checked in `src/app/design.test.ts`).

## Type

IBM Plex Sans for Latin, Arabic, Urdu and Devanagari, and Noto Sans for Malayalam.
Regular weight only, never bold: importance comes from size, and `ink-soft` for
what matters less. Six sizes only: `sm base lg xl 2xl 3xl`. Scripts with
tall letters get more line height automatically. Sentence case everywhere.

## Layout

- Lists are rows with dividers, not cards. A box is only for something that
  is one object: an order ticket, a printed poster.
- Group with space first, a divider second, a background last.
- No shadows. One corner radius (`rounded`).
- Text starts at the reading edge. Centre only a poster.
- Rarely used controls stay folded until asked for.

## Controls

- One main button per view. Everything tappable is at least 44px high, 56px at the counter.
- Labels sit above fields. Help text only for what people can't guess.
- Risky actions take two taps, and only turn red on the second.
- Badges mark exceptions only: "Closed", "Sold out", "Card machine". Normal states are plain text.

## Icons and words

- Icons come from `src/components/ui/icon.tsx`: one stroke, one size grid. No emoji.
- Buttons say what happens. No slogans, no arrows or dots as decoration.
