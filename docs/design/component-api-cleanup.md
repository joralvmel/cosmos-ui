# Component API cleanup proposal

Status: pilot (`button`, `icon-button`, `icon`, `badge`), form-control phase (`text-field`,
`textarea`, `checkbox`, `radio-group`, `switch`, `select`, `listbox`), data controls (`calendar`,
`pagination`) and overlays (`popover`, `dialog`) approved and implemented. This matrix is a review
aid for the API cleanup; rows marked *Proposed* do not approve removals.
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
| Form controls | `helpText`, `error`, `errorText`, `hideLabel`, `labelHidden` | **Done (form controls).** `helpText` → `helperText` (Text Field, Textarea, Checkbox, Radio Group, Switch, Select), `error` → `errorText` (Text Field, Textarea) and `hideLabel` → `labelHidden` (Checkbox, Switch) on every platform; HTML attributes are `helper-text`, `error-text` and `label-hidden`. Helper-text and error-text styling hooks were aligned afterwards (see the row below). No props were added; Switch still has no `errorText`/`required`/`readOnly` and Listbox no helper/error/invalid/required. | One vocabulary across fields. | Breaking renames with migration notes. |
| Form controls | Message styling hooks `help`, `help-text`, `error`, `helpStyle`, `helpTextStyle`, `errorStyle` | **Done (form controls).** Web CSS parts `help` (Text Field, Textarea, Select) and `help-text` (Checkbox, Radio Group, Switch) are now `helper-text`; React Native `helpStyle` (Text Field, Textarea) and `helpTextStyle` (Checkbox, Radio Group, Switch) are now `helperTextStyle`. The web CSS part `error` (Text Field, Textarea, Select) is now `error-text`, matching Checkbox and Radio Group; React Native `errorStyle` (Text Field, Textarea) is now `errorTextStyle`, matching Checkbox and Radio Group. Native Select has no helper-text or error-text style prop. | Styling hooks follow the `helperText` and `errorText` prop names. | Breaking: replace `::part(help)` and `::part(help-text)` with `::part(helper-text)` and `::part(error)` with `::part(error-text)`; replace `helpStyle` and `helpTextStyle` with `helperTextStyle` and `errorStyle` with `errorTextStyle`. |
| Form controls | `invalid` and error text | **Done (form controls).** `invalid` stays for external state; a nonempty trimmed `errorText` also makes Text Field, Textarea, Checkbox, Radio Group and Select invalid; whitespace-only error text is neither rendered nor treated as an error on any platform. | Allows external error messages and concise visible errors. | Behavior clarification; drop redundant `invalid` next to `errorText`. |
| Form controls | Numeric `size` unions | **Done (form controls).** Text Field, Checkbox, Radio Group, Switch (web, React, Angular) and Listbox accept only `sm`, `md`, `lg`; numeric sizes throw. Use the existing custom properties (`--cosm-checkbox-size`, `--cosm-radio-group-control-size`, `--cosm-switch-*`, `--cosm-listbox-option-height`) for other web dimensions. Textarea and Select were already semantic. | Arbitrary dimensions duplicate CSS sizing. | Breaking for numeric sizes. |
| `text-field` | `iconFocusScope` and focus-specific icon colors | **Done (form controls).** Removed `iconFocusScope`, `--cosm-text-field-start-icon-focus-color`, `--cosm-text-field-end-icon-focus-color` and native `appearance.startIconFocusColor` / `endIconFocusColor`; `--cosm-text-field-start-icon-color`, `--cosm-text-field-end-icon-color` and native `startIconColor` / `endIconColor` remain. | Exposes internal focus regions with little consumer value. | Breaking for these overrides. |
| `text-field` | `startIcon`, `endIcon`, `prefix`, `suffix` | Review with slots; keep text affixes if native parity requires props. | Separate decorative content from field state. | Decide per platform. |
| `text-field` | `clearable`, `passwordReveal` and action labels | **Kept (form controls).** | The component owns these actions and their state. | None. |
| `popover` | `gap`, `flip`, `shift` | **Done (overlays).** Removed on every platform. The distance is the theme `space-sm` token (8 by default, measured to the arrow tip when shown); placement always flips to the opposite side when that reduces overflow, then shifts within the viewport or native safe area. React Native Select keeps its `space-xs` listbox distance (matching the web Select popup) through a private, unexported composition context, not a public prop. | Positioning algorithm and spacing knobs, not consumer decisions. | Breaking: remove `gap`, `flip` and `shift`; style spacing with theme tokens. |
| `popover` | `initialFocus`, `restoreFocus` | **Done (overlays).** Removed on every platform; the former defaults are now fixed: opening never moves focus, and trigger, Escape, close-button, action or Android Back closure returns focus to the trigger when it was inside the panel (never after outside presses or unsolicited owner closes). No platform-specific need was found. | Focus policy should follow the pattern. | Breaking: remove both; move focus into your own content after opening if needed. |
| `popover` | `open`/`defaultOpen`, `triggerMode`, `closable`/`closeLabel`, `arrow`, `side`/`align`, `closeOnEscape`, `closeOnOutsidePress` | **Kept (overlays).** | Consumer decisions about ownership, activation, content, placement and documented non-dismissible cases. | None. |
| `dialog` | `movable` and the movement labels (`moveControlsLabel`, `moveUpLabel`, `moveDownLabel`, `moveLeftLabel`, `moveRightLabel`, `moveCenterLabel`) | **Done (overlays).** Removed with dragging, movement controls and the `move-*` parts on every platform; the dialog is always centered. | Rare behavior with large API, keyboard and localization cost. | Breaking for movable dialogs. |
| `dialog` | `maxWidth`, `fullWidth` | **Done (overlays).** Removed on every platform. Width uses semantic `size` (`sm` 400, `md` 640, `lg` 960), `--cosm-dialog-max-width` and `::part(base)` on the web, and the surface `style` on React Native (a numeric `maxWidth` there is still clamped to the viewport). | Avoid overlapping sizing controls. | Breaking: replace `maxWidth` with `--cosm-dialog-max-width` (web) or `style.maxWidth` (native); replace `fullWidth` with `::part(base) { width: 100% }` (web) or `style.width: '100%'` (native). |
| `dialog` | `presentation`, `size`, `responsiveFullscreen` | **Kept (overlays).** | Semantic layout choices. | None. |
| `dialog` | `closeLabel`, `closeOnEscape`, `closeOnAndroidBack`, `closeOnBackdropPress`, `initialFocusTarget`, `returnFocusTarget` | **Kept (overlays)** for this phase. | Localized built-in action, documented non-dismissible cases and focus-sensitive content. | None. |
| `pagination` | Six label props, `direction`, `presentation`, `showFirstLast`, `variant`, `size` | **Kept (data controls).** No public API removals: localized labels are needed because Pagination owns its built-in actions; `presentation` (numbered or compact) is an explicit layout decision (automatic compact mode is excluded); `direction` stays because consumers must state RTL explicitly where locale alone does not determine layout on every platform. `showFirstLast`, `variant` and `size` remain semantic choices. | Necessary consumer decisions. | None. |
| `calendar` | Current API | **Kept (data controls).** No changes. | The API already follows the shared vocabulary. | None. |

## Decisions

- Breaking changes are accepted in `0.x` when each one has a migration note (approved).
- Pilot group approved and implemented.
- Form-control phase approved and implemented: shared vocabulary, `errorText`-derived invalid state,
  semantic sizes and removal of Text Field focus-scope styling. No props were added.
- Data-control phase approved: Pagination keeps localized labels, `presentation` and `direction`
  as necessary consumer decisions; Calendar keeps its API. No public API removals.
- Overlay phase approved and implemented: Popover removes `gap`, `flip`, `shift`, `initialFocus`
  and `restoreFocus` (fixed `space-sm` distance, automatic flip and shift, former focus defaults);
  Dialog removes movement with its seven labels and `maxWidth`/`fullWidth` (use `size`,
  `--cosm-dialog-max-width` or the native surface style). Dialog keeps `presentation`, `size`,
  `responsiveFullscreen`, close labels/policies and focus targets for this phase.
- `icon-button` keeps explicit `mode`.
- Badge keeps `startIcon` as an `IconDefinition` and its custom properties in the pilot.
