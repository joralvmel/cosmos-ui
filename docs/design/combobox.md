# Combobox design

## Approved scope

Combobox is an editable, single-selection form control over static flat options. Options are
`{ value, label, disabled? }`; labels are text only. It supports locale-aware prefix filtering and
requires explicit user activation (Enter or touch/click) to select. The query and selected value are
separate state.

Included: controlled/uncontrolled `value` and `inputValue` state, a required localized `label`,
`placeholder`, and `noResultsText`, optional `helperText` and `errorText`, the standard
`disabled`/`required`/`invalid`/`name` form semantics, `outlined`/`filled` variants and `sm`/`md`/`lg`
sizes. Web, React, and Angular use the form-associated custom element; native uses TextInput,
Popover, and Listbox without HTML form association. Native touch targets are at least 44pt.
On the web, hover and focus use the same border and focused-fill treatment as TextField, with an
inset focus indicator and a forced-colors outline. The disabled host uses `opacity: 0.58` (also in a
disabled fieldset). Options follow the Listbox colors: hover and active rows use `neutral-2` (or
`--cosm-combobox-option-active-background`), the selected row uses `primary-subtle` with
`primary-text`. Native mirrors the focus ring, the focused `primary-subtle` surface while expanded
and the disabled opacity.

Excluded: free-form values, multi-select, groups, descriptions, icons, option slots/renderers,
remote or asynchronous results, virtualization, inline completion, automatic selection, blur
commit, and arbitrary style or filtering props. Web keeps DOM focus on the input, exposes the
combobox/listbox relationships and active descendant, lets arrow keys move the active option without
committing, commits enabled options on Enter or activation, restores the committed label on Escape
and blur, and leaves Tab navigation to the browser. Text editing keys retain native behavior.
On React Native Web, arrow keys move DOM focus to the first/last enabled matching option, Enter
activates it, Escape restores the committed label and returns focus to TextInput, and Tab exits to the
next focusable control. Native iOS/Android retains touch and platform accessibility navigation
without custom hardware-keyboard navigation.

## API rationale

| API | Consumer need and why existing APIs are insufficient | Accessibility/platform impact |
| --- | --- | --- |
| `items` (`ComboboxItems`) | Consumers provide the finite static option collection; Select's option shape is reused without adding grouping or rendering configuration. | Values are unique and labels nonempty; `disabled` options cannot become active/selected. |
| `value` / `defaultValue` | Consumers choose controlled ownership or an initial autonomous selection; an independent value is needed because query text is not a committed choice. | Only option values or `null` are valid; no arbitrary text submission. |
| `inputValue` / `defaultInputValue` | Consumers may control the editable search text separately from selection; selection props cannot represent an in-progress query. | Every edit is exposed separately; restoring the selected label never silently selects an option. |
| `label`, `placeholder`, `noResultsText` | Required localized accessible naming and consumer-owned empty/unselected messages cannot be inferred from option data or translated by the component. | Label names the input; no-results status is announced; placeholder is not used as the name. |
| `helperText`, `errorText`, `required`, `invalid`, `disabled` | These established form-control APIs cover guidance, validation, and interaction without introducing combobox-only flags. | Descriptions and invalid/required states are associated with the input; errors imply invalid when nonblank. |
| `name` | Web form consumers need a stable submitted field name; it has no HTML form equivalent on native. | Available only on web, React, and Angular; disabled/invalid/required follow native form behavior. |
| `variant`, `size` | Existing Cosmos form-control visual roles are needed for consistency; theme tokens already cover color, radius, and dimensions. | Finite `outlined`/`filled` and `sm`/`md`/`lg` choices work across platforms. |
| `valueChange` / `inputValueChange` | Consumers need independent proposals for committed selection and query editing; one change event would conflate two separately controlled states. | Both are typed minimal details and follow autonomous/controlled ownership conventions. |
| `base`, `label`, `input`, `popup`, `listbox`, `option`, `helper-text`, `error-text` parts | Consumers need targeted styling for the field, editable control, popup and semantic rows; host styling alone cannot reach shadow content. | Parts expose no behavioral or accessibility internals. |
| `--cosm-combobox-*` properties | Consumers need limited theme-compatible control, popup, and option emphasis customization not covered by global tokens. | Values remain optional style hooks; defaults use Cosmos tokens with fallbacks. |

No new dependency is required. The catalog already lists stable Popover, Listbox, and TextField
dependencies. Web behavior stays in Lit; React and Angular remain forwarding adapters. Native uses
the stable Popover and Listbox plus React Native TextInput, preserving touch and platform
accessibility navigation rather than using a native select picker.

## Acceptance scenarios

1. An unselected field shows its localized placeholder; a selected value displays its matching
   option label.
2. Typing updates only query state and filters options by locale-aware prefix; no result displays
   and announces `noResultsText`.
3. Arrow navigation changes the active enabled option without committing. Enter or activating an
   enabled option proposes/commits that value; disabled options are skipped and cannot be selected.
   React Native Web moves DOM focus into the option list for arrow navigation.
4. Escape and blur restore the committed option label/query; Tab exits normally. React Native Web
   returns focus to TextInput on Escape and advances to the next focusable control on Tab. Editing
   keys remain usable in the focused input.
5. Controlled `value` and `inputValue` each wait for their owner; autonomous state updates
   independently and emits the corresponding proposal. Controlled `null` remains controlled.
6. Required/invalid/error/helper semantics are conveyed and a named enabled web control submits its
   selected option value; disabled controls do not submit and invalid required controls fail native
   validation.
7. Outlined and filled variants, all semantic sizes, disabled state, and a narrow layout remain
   usable with visible focus and Cosmos light/dark theme tokens.
8. React and Angular forward the same properties/events/form behavior. Native search, option touch,
   disabled state and localized required/error/help semantics work with at-least-44pt targets.

## Research references

- [WAI-ARIA APG Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
- [WAI-ARIA APG editable list-autocomplete example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/)
- [React Aria ComboBox](https://react-aria.adobe.com/ComboBox)
- [Angular Aria Autocomplete](https://angular.dev/guide/aria/autocomplete)
- [React Native TextInput](https://reactnative.dev/docs/textinput)
- [React Native Accessibility](https://reactnative.dev/docs/accessibility)

## Runtime evidence

- **Passed — repository checks:** `npx biome ci .`; `npx turbo run typecheck test build` (49/49
  tasks); `npm run check-terms` (2,778 files clean). Biome reports an informational configuration
  schema version mismatch (2.6.6 in the config, 2.6.9 CLI).
- **Passed — Web, React, Angular:** `node packages/elements/test/combobox.browser-smoke.mjs`
  verified actual Chromium mounts, labels, keyboard navigation, explicit selection, filtering,
  no-results, Escape restoration, required form validation, submitted values, and no browser
  console errors.
- **Passed — React Native Web:** Expo demo at `/combobox` exposed the Combobox role and accessible
  labels; typing filtered results, selecting updated the displayed value, no-results appeared, and
  ArrowDown/ArrowUp focused enabled options, Enter selected, Escape restored the committed label and
  focus, and Tab exited to the next control.
- **Passed — React Native tests:** shared scenarios, contract drift, platform semantics, touch
  target checks, and Escape/query synchronization tests ran in the native test environment.
- **Not verified (optional) — Android/iOS device interaction and manual screen-reader checks.**
