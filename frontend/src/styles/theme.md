# Light and dark theme

A customer picks the theme in the account menu ("Tampilan" → "Tema"):
- **Terang** (light, the default).
- **Gelap** (dark).
- **Perangkat** follows the device, and changes when the device does.

`src/app/usePreferenceEffects.js` puts the result on `<html data-theme="…">` before the page is painted.

## How it works

Every colour of the app is a token in `index.css` (`--color-ink`, `--color-panel`, …). Tailwind classes use those tokens (`text-ink`, `bg-panel`). The dark theme gives the same names other values (`:root[data-theme="dark"]`), so a page needs nothing of its own for dark mode.

The BIONS accents stay the same in both themes:
- the mint of the action buttons;
- the simulation lime;
- the brand teal and orange;
- the deep teal of the staff sidebar.

The pale surfaces (`*-soft`, `surface-*`, `pillar-*`) become dark tints of the same colour. Text and line colours become lighter.

## Rules for a new page

- Use the colour classes only. Never use a hex or rgb value, `bg-white` or `text-black`.
- Text on a bright fill (`bg-action`, `bg-sim`) is `text-on-bright`. It stays dark in both themes.
- Text on the deep teal (`bg-teal-deep`, `bg-nav-active`) is `text-on-deep`. It stays white.
- The dim layer behind a dialog is `bg-scrim/50`, not `bg-ink/50`. Ink turns light in the dark theme.
- For the rare rule a token cannot express, there is the `dark:` variant.

`tokens.test.js` checks the text and border contrast of both themes. Add a pair there when a page puts text on a colour in a new way.

## Not done yet

The dark values were chosen to keep the BIONS colours and pass WCAG contrast. They are not designed in FigCraft yet, and a designer may want to tune them.
