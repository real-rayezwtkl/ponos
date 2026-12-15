# Ponos design system — "Amethyst & Silver"

Adapted from the rules in Felix Luebken's *Creating Beautiful Frontend Apps: A
Guide to Consistent Aesthetics*: derive everything from a small palette, build
tonal scales, keep vivid colour rare, design mobile-first.

All tokens live at the top of `frontend/src/index.css`. **Never hard-code a
hex value in a component — use a token or a component class.**

## Colour roles

| Role | Tokens | Rule |
|---|---|---|
| Panels (2) | `surface`, `raised` | Cards/sheets sit on `surface`; inputs, hovers and nested areas use `raised` |
| Background | `bg` + `--bg-from`/`--bg-to` | A gradient between the lightest and darkest background shade, plus two faint glows |
| Text (3 levels) | `fg` → `text` → `muted` | `fg` is for titles (brightest in dark mode), `text` for body, `muted` for hints/meta |
| Borders | `border` | 1px silver hairlines instead of shadows for structure |
| Vivid (3) | `accent`, `success`, `danger` | Amethyst = primary action/focus · Mint = done/break/good · Coral = urgent/error |

**Use vivid colours sparingly** — only on the few things that should stand out
(primary button, active tab, completed check, urgent priority, timer ring).
Everything else stays in silver.

## Tonal scales

- `--silver-50 … --silver-950` — 11-step cool neutral scale; every surface,
  border and text colour is picked from it.
- `--accent-100 … --accent-900` — 9-step scale derived with `color-mix()` from
  the user's chosen accent, so a custom accent automatically gets a matching
  scale. Tailwind classes: `bg-accent-200`, `text-accent-700`, …
- Use `text-accent-ink` (not `text-accent`) for accent-coloured **text** — it
  shifts lighter in dark mode to keep contrast.

## Components (don't restyle ad hoc)

`.btn` + `.btn-primary | .btn-ghost | .btn-quiet` (+ `.btn-sm`) · `.field` ·
`.card` · `.tab` (`data-active="true"`) · `.eyebrow` · `.silver-text`

## Type, spacing, icons

- Three type roles: display (Bricolage Grotesque) for headings, body (Hanken
  Grotesk), mono (JetBrains Mono) for times, counts and data.
- Spacing on the 4 / 8 / 16 / 32 / 64 scale; radii are `--radius-ponos` (8px)
  and `--radius-card` (14px).
- Icons: Lucide only, 1.75 stroke, 18px in navigation.

## Layout

Mobile-first: every page is a single column that unwraps to multiple columns
at `md`/`lg` (`md:grid-cols-…`). Navigation is a bottom bar on phones and a
sidebar from `md` up.

## Adding a screen — checklist

1. Page title is an `<h2>` (display font, `fg`); subtitle is `text-muted`.
2. Containers are `.card`; inputs `.field`; buttons `.btn …`.
3. At most one `.btn-primary` per view region.
4. Check it in light **and** dark, and at 360px wide.
