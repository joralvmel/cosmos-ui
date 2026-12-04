# Date picker design

## Purpose and approved scope

Date Picker lets a user choose or type one Gregorian calendar date through an editable field and an
anchored Cosmos calendar. The public value is a date-only `YYYY-MM-DD` string; it is not a timestamp
and is never converted through UTC.

Implement one shared contract for Lit web, React, Angular and React Native. Use the stable Cosmos
Text Field, Popover and Calendar patterns; the native presentation remains Cosmos-themed and
anchored. Add the internal `@joralvmel/cosmos-i18n` dependency to Elements and Native for shared
Date Picker messages. Provide English and Spanish messages with English fallback; do not add an
external dependency.

Calendar selection commits an enabled date immediately. Typed input commits on blur or Enter. It
displays one month at a time and inherits Calendar's previous/next navigation and direct month/year
selection. When no date is selected, Calendar may show today's month and mark today without
selecting it.

## Public API and ownership

| API | Type / default | Contract |
| --- | --- | --- |
| `label` | required `string` | Accessible name for the date field. |
| `labelHidden` | `boolean`, `false` | Visually hides the label while retaining its accessible name. |
| `value` | `YYYY-MM-DD \| undefined` | Controlled selected date; a bound value, including explicitly `undefined`, waits for its owner to accept a proposal. |
| `defaultValue` | `YYYY-MM-DD \| undefined` | Initial autonomous selected date; later changes do not reset it. |
| `min`, `max` | `YYYY-MM-DD \| undefined` | Inclusive earliest/latest selectable dates. |
| `locale` | `string \| undefined` | BCP 47 display locale; defaults to the environment locale and controls date labels and week start. |
| `dateFormat` | `locale \| dd-MM-yyyy \| MM-dd-yyyy \| yyyy-MM-dd`, `locale` | Finite field display and manual-entry format. `locale` uses numeric Gregorian order/digits from `locale`; canonical values remain `YYYY-MM-DD`. Arbitrary patterns are intentionally excluded. |
| `variant` | `outlined \| filled`, `outlined` | Matches Text Field's visual treatment. |
| `size` | `sm \| md \| lg`, `md` | Matches Text Field's semantic sizes. Native touch targets remain at least 44 points. |
| `helperText` | `string \| undefined` | Supporting text associated with the field. |
| `errorText` | `string \| undefined` | Consumer-localized error; a nonempty trimmed value implies invalid state. |
| `invalid` | `boolean`, `false` | External invalid state when visible error text is supplied elsewhere. |
| `required` | `boolean`, `false` | Exposes required semantics and participates in web custom-element form validity. |
| `disabled` | `boolean`, `false` | Disables the field, trigger and calendar interaction. |
| `readOnly` | `boolean`, `false` | Prevents text editing and date selection while remaining focusable and form-submittable on web. |
| `name` | `string \| undefined` | Web-only form field name; React Native has no HTML form association. |

`change` proposes `{ value: string | undefined }`, with `cosm-change`, React `onChange`, Angular
`valueChange`, and native `onValueChange`. Valid typed and calendar dates always propose a
`YYYY-MM-DD` string; committing a cleared field proposes `undefined`. Invalid/incomplete text stays
visible, marks the field invalid, and emits no event. A controlled web form reset may propose
`undefined` to clear an absent `defaultValue`. Autonomous calendar selection commits immediately;
typed input commits on blur or Enter. Controlled changes wait for the owner to supply the accepted
value. Web form reset restores `defaultValue` for autonomous use and proposes it for controlled use.
Angular provides `ControlValueAccessor`. Native has no HTML form submission or browser validation.

Popover visibility is internal; there is no public `open` state. The calendar trigger's accessible
name and Date Picker-owned status messages come from Cosmos i18n using the effective locale;
consumers do not supply trigger content or labels. Calendar date/month formatting, week start and
previous/next navigation labels continue to use locale-aware `Intl` behavior.

## Anatomy and customization

| Visual part | Contract part | Purpose |
| --- | --- | --- |
| Root | `base` | Field, trigger and popup relationship. |
| Label | `label` | Visible or visually hidden accessible field label. |
| Editable value | `input` | Formatted display and manual-entry field. |
| Calendar action | `trigger` | Built-in localized action that opens the calendar. |
| Popup surface | `popup` | Non-modal surface anchored to the field. |
| Calendar | `calendar` | Existing Cosmos Calendar with its date grid and navigation. |
| Supporting text | `helper-text` | Optional descriptive text. |
| Error text | `error-text` | Optional invalid-state description. |

Theme tokens are the default customization mechanism. Web exposes documented CSS parts and
`--cosm-date-picker-*` properties; React Native exposes relevant style props for the label,
supporting/error text and field. Calendar styling follows the existing Calendar's hooks and theme.
No arbitrary color, dimension, layout or tone props are added. No custom trigger or day-content
slots are provided.

The field follows Text Field's outlined/filled treatments and `sm`/`md`/`lg` heights. Label and
supporting/error text remain outside the control height. Native controls preserve a 44-point
minimum touch target at every size. Use theme tokens only, including in light/dark modes and all
built-in themes.

Interaction states follow the [Text Field reference](../conventions/interaction-states.md). The
`--cosm-date-picker-*` hooks are forwarded to Text Field only when set, so the default rest, hover,
focus, invalid and filled states are Text Field's own. Hover over the whole box (including the
calendar action) and focus anywhere inside it, or an open calendar, show the Text Field hover and
focus treatment; invalid keeps the danger border on hover. The disabled host uses
`opacity: 0.58` once. The calendar action uses the Text Field inline action style (muted icon,
`primary-text` on hover, inset focus ring) and is vertically centered on the control. Native
mirrors the focus ring color, focused surface and disabled opacity.

## Accessibility and platform behavior

- Require an accessible field label and give the built-in calendar trigger localized messages
  from Cosmos i18n. Calendar navigation labels use locale-aware `Intl` behavior.
- Keep the anchored Popover non-modal: do not claim dialog or modal semantics, trap focus, or move
  focus into the calendar merely because it opened. Expose the trigger's expanded state.
- On web, use the existing Calendar grid's managed focus and keyboard map: arrows move by day/week,
  Home/End move to the localized week's start/end, PageUp/PageDown move by month,
  Shift+PageUp/Shift+PageDown move by year, and Enter/Space selects an enabled date. Escape and
  outside press request Popover closure. Return focus only according to Popover's established
  focus-restoration rules.
- Use full localized date names and communicate selected, today, disabled and invalid states
  without relying on color. Keep focus-visible and boundary contrast in light/dark themes and
  forced-colors mode. Respect reduced motion; no animation is required.
- React and Angular forward the web behavior and event contract. Angular form integration uses
  `ControlValueAccessor`.
- React Native uses the same Cosmos calendar and anchored Popover with native touch interaction,
  44-point targets and accessible labels/states. Android Back follows Popover behavior. Do not
  claim web-only ARIA grid keyboard behavior on Android/iOS.
- Web associates `name`/`value` with the form and supports required validity, disabled fieldsets
  and reset. Native does not emulate HTML form submission or browser-localized validation.

## Acceptance scenarios

- With `defaultValue`, selecting an enabled date commits it and emits the correct event detail on
  each platform; with controlled `value`, selection proposes a value and waits for owner update.
- Initial display uses the selected date's month, or the current month with today marked but not
  selected. Month/year navigation changes the view without changing the selected value.
- Inclusive `min`/`max` bounds prevent out-of-range dates from being selected by pointer, keyboard
  or touch. Invalid dates and reversed bounds are rejected explicitly.
- Locale controls displayed date, month/day labels, week start and direction; built-in action names
  are localized. Keyboard and focus behavior match Calendar and Popover on web/wrappers.
- `required`, `disabled`, `readOnly`, `invalid`, `helperText` and `errorText` retain their documented
  semantics; web form name, reset, disabled fieldset and submission are covered.
- `outlined`/`filled` and `sm`/`md`/`lg` render with theme tokens in light/dark modes; focus,
  disabled, invalid, selected and today remain discernible.
- React and Angular wrapper inputs, events and forms work in real framework mounts. React Native
  supports touch selection and Android Back in the demo; demo controls exercise values, bounds,
  locale, variants and sizes.
- Every explicit `dateFormat` round-trips valid dates; locale parsing accepts its numeric order and
  digits, rejects impossible and incomplete dates without rollover, and bounds reject typed
  out-of-range values. Typed commits occur on blur or Enter; clearing emits `{ value: undefined }`.

## Runtime evidence

- **React browser integration — passed:** the built `DatePicker` wrapper was mounted in Chromium
  150 in the docs app's integrated browser. With `defaultValue="2024-05-15"` and
  `dateFormat="dd-MM-yyyy"`, entering `16-05-2024` and blurring updated the canonical value to
  `2024-05-16`; an `onChange`-triggered rerender retained `16-05-2024`.
- **Angular browser integration — passed:** the built `CosmDatePickerComponent` was mounted in a
  browser-compiled Angular host with `ReactiveFormsModule` (not TestBed). Entering
  `16-05-2024` and blurring updated the `FormControl` and element to canonical `2024-05-16`.
- The React/Angular browser run used built package artifacts and an in-memory browser host; it was
  not a checked-in Playwright test. It reported no interaction-time component errors.
- **React Native Web — passed:** the Expo Web Date Picker demo was exercised in a browser for typed
  Enter commit, invalid input retention, and calendar selection.
- **Android/iOS device interaction and manual screen-reader testing — not verified (optional).**
  These checks do not block stable status under the repository readiness policy.

## Exclusions and deferred scope

Custom trigger/day slots, arbitrary unavailable-date callbacks beyond `min`/`max`, ranges,
time/time zones, non-Gregorian calendars, multi-month views, presets, week numbers, Apply/Cancel
confirmation, a public open state, modal/sheet presentation, OS-specific date pickers, arbitrary
date-format patterns and third-party runtime dependencies are excluded from this component.

## Research references

- [WAI-ARIA APG Date Picker Dialog Example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/):
  illustrative keyboard, focus and announcement guidance; not a normative production-ready spec.
- [WAI-ARIA APG Grid Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): composite-grid
  keyboard and managed-focus guidance.
- [HTML date input](https://html.spec.whatwg.org/multipage/input.html#date-state-(type=date)):
  normalized date-only values and browser-owned presentation.
- [React Aria DatePicker](https://react-aria.adobe.com/DatePicker) (Apache-2.0; its
  `@internationalized/date` dependency is Apache-2.0): localization and accessible behavior
  reference; not adopted as a dependency.
- [Zag Date Picker](https://zagjs.com/components/date-picker) (MIT; uses
  `@internationalized/date`, Apache-2.0): headless API and feature-scope reference; not adopted as a
  dependency.
- [Web Awesome Date Picker](https://webawesome.com/docs/components/date-picker/) (Web Awesome Core
  MIT; this feature is Pro): inline calendar comparison; not adopted.
- [React Native community datetime picker](https://github.com/react-native-datetimepicker/datetimepicker)
  (MIT): OS picker comparison; not adopted because the approved design uses the Cosmos calendar and
  avoids a native-module dependency.

No source implementation, assets or documentation were copied. No external dependency or license
notice is added. The approved internal i18n dependency is used for shared English/Spanish messages
with English fallback.
