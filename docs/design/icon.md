# Icon visual specification

## Anatomy and contract

- One inline SVG exposed as the `icon` CSS part.
- The contract has no slots, interactions, events, or public states.
- Public props: `icon`, `size`, `variant`, `color` and `label` (API cleanup pilot; see
  [component API cleanup](component-api-cleanup.md)).
- Decorative rendering uses `aria-hidden`; a nonempty trimmed `label` switches to one image role
  with that accessible name. There is no separate `decorative` flag.

## Ownership and events

| Public state | Ownership / binding behavior |
| --- | --- |
| None | No controlled or autonomous state. |

The icon emits no DOM events; React, Angular and React Native therefore expose no event callbacks.

## Sizes

| Size | Width and height |
| --- | ---: |
| `sm` | 16 px |
| `md` (default) | 20 px |
| `lg` | 24 px |
| Positive finite number | CSS pixels on web; logical units on native |

`--cosm-icon-size` overrides the displayed size. Size-specific fallback hooks are
`--cosm-icon-size-sm`, `--cosm-icon-size-md`, and `--cosm-icon-size-lg`.

## Color and themes

- `color` defaults to `currentColor`. The web icon inherits it from its surrounding context; any
  other supported CSS color is set as the SVG root `color`, which the stroke and `currentColor`
  node fills use. Explicit node fills, including transparent (`none`) nodes, keep their own paint
  in every variant.
- The stroke width is fixed at the standard 2 SVG viewBox units and scales with the icon. Public
  `stroke`, `fill` and `strokeWidth` were removed in the API cleanup pilot.
- Colors are validated on every platform: no URLs, `javascript:`, declarations, backslashes or
  control characters, and the value must be a supported color (`CSS.supports('color')` on the web,
  `processColor` on native).
- React Native resolves `currentColor` to the parent control's icon color (IconButton, TextField,
  etc.) or the active theme's foreground token because native SVG does not inherit CSS
  `currentColor`; the root `color` is that value, so node fills of `currentColor` match it.
- Do not add a tone, hover treatment, or animation to this non-interactive graphic.
- The same semantic foreground is used in light and dark modes and across built-in themes.

## Variants

| Variant | Root fill | Use |
| --- | --- | --- |
| `outline` (default) | `none` | Standard Lucide line icon. |
| `filled` | Same resolved color as the stroke (`currentColor` on web, the resolved paint on native) | Selected or favorite states, for example a filled star or heart. |

- `variant` is reflected on the web host (`<cosm-icon variant="filled">`) and validated on every
  platform; unknown values throw.
- Only the inherited root fill changes. Nodes with an explicit `fill` in the definition (cut-outs
  with `none`, `currentColor` dots) keep it, so icons with holes stay legible when filled.
- The stroke stays on in both variants, so filled shapes keep the same outer silhouette and size.
- The fill is visual only: a toggled favorite keeps a stable label and relies on the control's
  pressed or selected state for accessibility.

## Accessibility

- Decorative icons are hidden from assistive technology and never receive focus.
- Informative icons expose one named image (`role="img"` on the web, `image` on native) when
  `label` is nonempty after trimming; empty or whitespace-only labels keep the icon decorative.
- Icons inside Button, IconButton, Badge, TextField, Calendar, Dialog and other controls stay
  unlabeled and decorative; the control supplies the accessible name.
- Use a separate labeled interactive component when an icon is part of an action.
