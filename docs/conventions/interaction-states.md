# Interaction states

New and modified components reuse the states of the existing Cosmos components instead of
inventing their own. Before proposing a visual spec, open the closest existing component in the
docs and copy its behavior. Differences need an approved reason in `docs/design/<name>.md`.

## Reference components

| Kind of component | Reference to match | Examples |
| --- | --- | --- |
| Field with a trigger or editable box | Text Field (`.control`) | Select, Combobox, Multi Select, Date Picker, Textarea |
| Option in a list or menu | Listbox / Select options | Menu items, Combobox options, tree items |
| Binary control | Checkbox | Switch, Radio Group |
| Action | Button / Icon Button | Pagination controls, toolbar actions, chips with a remove action |

## Field states (Text Field)

| State | Rule (tokens, never literal colors) |
| --- | --- |
| Rest | `1px` border `--cosm-border-strong`; background `--cosm-bg` (`filled`: `--cosm-neutral-2`); radius `--cosm-radius-md` |
| Hover | Only with `@media (hover: hover)`, not disabled, not invalid: border `--cosm-primary` |
| Focus | `:focus-within` on the box: border and `inset 0 0 0 1px` ring `--cosm-focus-ring`; background `--cosm-primary-subtle`; the inner input has no extra outline |
| Invalid | Border `--cosm-danger`; hover keeps the danger border |
| Disabled | Whole host `opacity: 0.58`; no hover; not focusable |
| Read-only | Rest appearance, focusable, no hover change of value affordances |
| Transition | `border-color var(--cosm-duration-fast) var(--cosm-easing-standard)`; none under `prefers-reduced-motion` |
| Forced colors | Focus uses `Highlight` border and `2px` outline |

The whole box is the hit area and shows the state, including its icons, chips and actions.
A component-specific custom property (`--cosm-<name>-border`, `--cosm-<name>-focus`) overrides the
token, as in Text Field.

## Actions and options

- Action hover and active (`:active`) states come from Button/Icon Button; do not restyle them.
- Options use the Listbox selected colors and focus indicator. Checkbox-style selection uses the
  Cosmos Checkbox, not a hand-drawn box.
- Inline actions inside a field (clear, reveal, remove chip) use the Text Field `.action` style:
  muted icon at rest, `--cosm-primary-text` on hover, visible `:focus-visible` ring.

## Layout and icons

- Fields keep a stable width: content (selected values, chips, long labels) truncates or wraps
  inside the box; it never resizes the control. Width comes from the container or `inline-size`.
- Icons are vertically centered with the text line (`align-items: center`), sized with the icon
  size tokens and placed with the Text Field gap (`--cosm-space-sm`). Trailing icons sit at the
  same inline end as the Select chevron.

## Visual verification

Before the local commit, open the docs page (or the shared smoke harness with `SMOKE_SCREENSHOTS`)
and look at screenshots of rest, hover, focus, invalid and disabled in light and dark and two
themes, at a narrow and a wide width. Check icon alignment, stable width with long values and
that states match the reference component. Report the screenshots or the exact checks run.
