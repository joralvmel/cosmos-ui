# Component API cleanup proposal

Status: pilot approved and implemented (`button`, `icon-button`, `icon`, `badge`); later phases remain
proposed. This matrix is a review aid for the API cleanup; rows marked *Proposed* do not approve removals.
Apply the [component API design](../conventions/component-api.md) rules one component group at a time.

## Recommended order

| Phase | Components | Why first |
| --- | --- | --- |
| Pilot | `button`, `icon-button`, `icon`, `badge` | Small APIs with clear simplification opportunities. |
| Form controls | `text-field`, `textarea`, `checkbox`, `radio-group`, `switch`, `select`, `listbox` | Establish one vocabulary for labels, messages, validation and sizes. |
| Data controls | `calendar`, `pagination` | Simplify labels and presentation once shared field rules are settled. |
| Overlays | `popover`, `dialog` | Highest behavioral and accessibility risk; review policies carefully. |

## Matrix

| Component | Current API | Proposal | Reason | Migration |
| --- | --- | --- | --- | --- |
| `button` | `currentPage` | **Done (pilot).** Removed from Button on every platform; Pagination marks its current page through a private channel (`aria-current="page"` on web and React Native Web, selected state on native). | Pagination-specific semantics leak into a general action. | Breaking for direct users (unreleased); Pagination keeps its behavior. |
| `button` | `fullWidth` | **Kept (pilot).** | Common layout intent with stable meaning. | None. |
| `icon-button` | `mode`, `pressed`, `defaultPressed` | **Kept (pilot):** explicit `mode` stays; no API change. | Explicit mode avoids ambiguous state. | None. |
| `icon` | `stroke`, `fill`, `strokeWidth` | **Done (pilot).** Removed; one public `color` (default `currentColor`, validated on every platform) paints the stroke and `currentColor` node fills; explicit node fills are preserved; stroke width is fixed at 2. A semantic `variant` (`outline` default, `filled`) replaces the intended uses of `fill`: `filled` fills shapes with the same `color`. | Raw paint and SVG geometry are low-level styling knobs; filled favorites (star, heart) still need a supported appearance. | Breaking: replace `stroke` with `color`; remove `strokeWidth`; replace `fill="currentColor"` (or a fill in the icon color) with `variant="filled"` and drop `fill="none"`. |
| `icon` | `label`, `decorative` | **Done (pilot).** `decorative` removed; a nonempty trimmed `label` makes the icon an informative image, otherwise it is hidden. | One prop expresses the accessible intent. | Breaking: remove `decorative`; blank labels no longer throw. |
| `badge` | `startIcon` | **Kept (pilot)** as an `IconDefinition` for React Native parity; no slot conversion. | A web-only slot would break native parity. | None. |
| `badge` | 11 custom properties | **Kept (pilot)**; revisit in a later phase. | Typography belongs mostly to shared tokens. | None yet. |
| Form controls | `helpText`, `error`, `errorText`, `hideLabel`, `labelHidden` | Use `helperText`, `errorText` and `labelHidden` everywhere. | One vocabulary across fields. | Breaking renames with migration notes. |
| Form controls | `invalid` and error text | Keep `invalid`; nonempty `errorText` also makes the control invalid. | Allows external error messages and concise visible errors. | Behavior clarification. |
| Form controls | Numeric `size` unions | Replace with `sm`, `md`, `lg` unless a component has a demonstrated sizing need. | Arbitrary dimensions duplicate CSS sizing. | Breaking for numeric sizes. |
| `text-field` | `iconFocusScope` and focus-specific icon colors | Remove; keep normal icon color custom properties. | Exposes internal focus regions with little consumer value. | Breaking for these overrides. |
| `text-field` | `startIcon`, `endIcon`, `prefix`, `suffix` | Review with slots; keep text affixes if native parity requires props. | Separate decorative content from field state. | Decide per platform. |
| `text-field` | `clearable`, `passwordReveal` and action labels | Keep; built-in actions need localized labels. | The component owns these actions and their state. | None. |
| `popover` | `gap`, `arrow`, `flip`, `shift`, `closeOnEscape`, `closeOnOutsidePress`, `initialFocus`, `restoreFocus` | Keep placement (`side`, `align`), trigger and close action; make positioning and focus policy defaults. Review each removal with accessibility tests. | Too many implementation and policy knobs. | Breaking where removed. |
| `dialog` | `movable` and six movement labels | Remove from the core Dialog API, or defer to a separate feature after demand is shown. | Rare behavior with large API, keyboard and localization cost. | Breaking for movable dialogs. |
| `dialog` | `maxWidth`, `fullWidth`, `responsiveFullscreen`, `presentation`, `size` | Keep semantic `size` and presentation; replace width knobs with custom properties. | Avoid overlapping sizing controls. | Breaking where removed. |
| `dialog` | `closeOnEscape`, `closeOnAndroidBack`, `closeOnBackdropPress`, focus targets | Keep pattern defaults; retain overrides only for documented non-dismissible or focus-sensitive cases. | Policy flags should be rare and justified. | Decide after scenario review. |
| `pagination` | Six label props, `direction`, `presentation`, `showFirstLast`, `variant`, `size` | Keep localized labels and one presentation option; remove direction if locale is sufficient; review visual props. | Reduce duplicated label and visual choices. | Breaking where removed. |

## Decisions

- Breaking changes are accepted in `0.x` when each one has a migration note (approved).
- Pilot group approved and implemented; form controls and overlays still need their own approval.
- `icon-button` keeps explicit `mode`.
- Badge keeps `startIcon` as an `IconDefinition` and its custom properties in the pilot.
