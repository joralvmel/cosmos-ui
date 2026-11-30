# Component API cleanup proposal

Status: proposed. This matrix is a review aid for the API cleanup; it does not approve removals.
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
| `button` | `currentPage` | Remove from Button; render current-page semantics inside Pagination. | Pagination-specific semantics leak into a general action. | Breaking for direct users; Pagination keeps its behavior. |
| `button` | `fullWidth` | Keep for now. | Common layout intent with stable meaning. | None. |
| `icon-button` | `mode`, `pressed`, `defaultPressed` | Decide: keep explicit `mode` or derive toggle from `pressed`/`defaultPressed`. | Explicit mode avoids ambiguous state; derived mode is shorter. | Breaking only if `mode` is removed. |
| `icon` | `stroke`, `fill`, `strokeWidth` | Remove from the public API; use icon definitions, `currentColor` and a custom property where needed. | Raw paint and SVG geometry are low-level styling knobs. | Breaking; document CSS alternatives. |
| `icon` | `label`, `decorative` | Make an icon meaningful when `label` is nonempty and remove `decorative`. | One prop expresses the accessible intent. | Breaking for decorative icons with labels. |
| `badge` | `startIcon` | Replace with a `start` slot on web and an equivalent native child/prop mapping. | Composition is more flexible than a structured icon prop. | Breaking; requires native mapping decision. |
| `badge` | 11 custom properties | Keep color, border, radius and spacing roles; review typography overrides. | Typography belongs mostly to shared tokens. | Potentially breaking CSS changes. |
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

## Approval questions

- Breaking changes are accepted in `0.x` when each one has a migration note.
- Approve the pilot group before changing form controls or overlays.
- Decide whether `icon-button` keeps explicit `mode`.
- Decide whether badge icons become slots on web and how native composes them.
