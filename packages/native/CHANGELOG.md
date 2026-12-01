# @joralvmel/cosmos-native

## 0.4.0

### Minor Changes

- [#43](https://github.com/joralvmel/cosmos-ui/pull/43) [`31b87e7`](https://github.com/joralvmel/cosmos-ui/commit/31b87e7f951762230fae740f6e131bd00af1ea45) Thanks [@joralvmel](https://github.com/joralvmel)! - Add static Badge labels with semantic variants and optional decorative icons across all platforms.

- [#44](https://github.com/joralvmel/cosmos-ui/pull/44) [`966ceff`](https://github.com/joralvmel/cosmos-ui/commit/966ceff143b6a88a48ad08a599c30a24240c267d) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Calendar component (`<cosm-calendar>`) with its contract, React, Angular and React Native implementations.

- [#38](https://github.com/joralvmel/cosmos-ui/pull/38) [`0c07306`](https://github.com/joralvmel/cosmos-ui/commit/0c0730630d54764c706cbd8a9ca9804510a47f4b) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Checkbox component (`<cosm-checkbox>`) with its contract, React, Angular and React Native implementations.

- [#55](https://github.com/joralvmel/cosmos-ui/pull/55) [`2eac00d`](https://github.com/joralvmel/cosmos-ui/commit/2eac00dd240da75ef7f97a49e484ace16b238af9) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Dialog component (`<cosm-dialog>`) with its contract, React, Angular and React Native implementations.

- [#54](https://github.com/joralvmel/cosmos-ui/pull/54) [`b4919e6`](https://github.com/joralvmel/cosmos-ui/commit/b4919e60121eae09823209bfd82174882f4ab1f1) Thanks [@joralvmel](https://github.com/joralvmel)! - Add localized, controlled or autonomous Pagination across web, React, Angular and React Native, with numbered/compact presentations, theme hooks and accessible page controls.

  Expose the native Button composition ref, and preserve larger custom minimum touch targets in native IconButton without changing their defaults.

  Ensure web IconButton re-enables after disabled-attribute reflection triggers the browser's form-disabled callback, so pagination can move away from either boundary.

- [#46](https://github.com/joralvmel/cosmos-ui/pull/46) [`c1eef6e`](https://github.com/joralvmel/cosmos-ui/commit/c1eef6eea81a79daaee0446b15f23e6e51272f4c) Thanks [@joralvmel](https://github.com/joralvmel)! - Add Radio Group (`<cosm-radio-group>`) for Web, React, Angular and React Native with semantic or numeric `size` and a distinct keyboard focus outline.

- [#53](https://github.com/joralvmel/cosmos-ui/pull/53) [`488f3ce`](https://github.com/joralvmel/cosmos-ui/commit/488f3ce29676d8e9f2e5052e21c26dd7b4ae1a17) Thanks [@joralvmel](https://github.com/joralvmel)! - Add Select across Web, React, Angular, and React Native.

- [#39](https://github.com/joralvmel/cosmos-ui/pull/39) [`ae63284`](https://github.com/joralvmel/cosmos-ui/commit/ae6328420324302816bb22ba1e85e295b0dd9892) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Switch component (`<cosm-switch>`) with its contract, React, Angular and React Native implementations, including an external invalid presentation state.

- [#45](https://github.com/joralvmel/cosmos-ui/pull/45) [`421a3fe`](https://github.com/joralvmel/cosmos-ui/commit/421a3fe590f957f4a6534f658afdfe0ba213fae3) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Textarea component (`<cosm-textarea>`) with its contract, React, Angular and React Native implementations.

- [#62](https://github.com/joralvmel/cosmos-ui/pull/62) [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a) Thanks [@joralvmel](https://github.com/joralvmel)! - Simplify the Button and Icon APIs: Icon gets one `color` prop, a semantic `variant` (`outline` or `filled`) and becomes informative only with a nonempty `label`, and Button no longer exposes Pagination's current-page semantics.

  Migration:

  - Icon: remove `decorative`. An icon is decorative unless it has a nonempty trimmed `label`; keep `label` only on icons that convey meaning (`<Icon icon={house} label="Home" />`). Empty or whitespace-only labels no longer throw; they leave the icon decorative.
  - Icon: replace `stroke` with `color` (default `currentColor`). `color` paints the outline and nodes whose fill is `currentColor`; it accepts a platform-supported color and rejects URLs, `javascript:`, declarations, backslashes and control characters. On native, `currentColor` follows the parent control or `theme.colors.fg`.
  - Icon: new `variant` prop, `outline` (default, current look) or `filled`, reflected as the `variant` attribute on `<cosm-icon>` and available as an Angular input. `filled` fills the icon shapes with the same resolved `color` as the outline, for example a favorite star or heart (`<Icon icon={heart} variant="filled" />`); explicit node fills in the definition, such as `none` cut-outs, still win.
  - Icon: remove `fill` and `strokeWidth` (`fill`/`stroke-width` attributes on `<cosm-icon>`). Replace `fill="currentColor"` (or a fill matching the icon color) with `variant="filled"`, and drop `fill="none"`, which is the default `outline`. A fill color different from the outline is no longer supported. Icons always use the standard outline width of 2.
  - Button: remove `currentPage` (`current-page` in HTML, `[currentPage]` in Angular). Use Pagination, which keeps `aria-current="page"` on the web and selected state on native for its current page.
  - MCP: the bundled component data reflects the new Button and Icon contracts, including the Icon `variant`.

- [#44](https://github.com/joralvmel/cosmos-ui/pull/44) [`966ceff`](https://github.com/joralvmel/cosmos-ui/commit/966ceff143b6a88a48ad08a599c30a24240c267d) Thanks [@joralvmel](https://github.com/joralvmel)! - Add direct month and year selection to Calendar while preserving the selected date.

- [#62](https://github.com/joralvmel/cosmos-ui/pull/62) [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a) Thanks [@joralvmel](https://github.com/joralvmel)! - Align the form-control APIs on one vocabulary: Text Field, Textarea, Checkbox, Radio Group, Switch, Select and Listbox use `helperText`, `errorText` and `labelHidden`, a nonempty trimmed `errorText` marks the control invalid, sizes are `sm`, `md` or `lg`, and Text Field no longer exposes focus-scoped icon colors.

  Migration:

  - Text Field, Textarea, Checkbox, Radio Group, Switch and Select: rename `helpText` to `helperText` (`help-text` → `helper-text` in HTML, `[helpText]` → `[helperText]` in Angular). CSS part names (`help`, `help-text`) and native style props (`helpStyle`, `helpTextStyle`) are unchanged.
  - Text Field and Textarea: rename `error` to `errorText` (`error` → `error-text` in HTML, `[error]` → `[errorText]` in Angular). A nonempty trimmed `errorText` now marks the field invalid (`aria-invalid` and the invalid border) without `invalid`; whitespace-only text is neither shown nor treated as an error. Keep `invalid` only when the visible error is shown elsewhere; `invalid` next to `errorText` is now redundant.
  - Checkbox and Switch: rename `hideLabel` to `labelHidden` (`hide-label` → `label-hidden` in HTML, `[hideLabel]` → `[labelHidden]` in Angular).
  - Checkbox, Radio Group and Select now ignore whitespace-only `errorText`, exactly like Text Field and Textarea: it is not displayed, not announced and does not mark the control invalid (previously it rendered and set `aria-invalid`). A nonempty trimmed `errorText` still marks the control invalid, so you can drop a redundant `invalid` next to it; `invalid` remains independent for errors shown elsewhere.
  - Text Field, Checkbox, Radio Group, Listbox and Switch (web, React and Angular): `size` accepts only `sm`, `md` or `lg`; numeric sizes (for example `size={56}` or `size="28"`) now throw. On the web, use the existing custom properties for other dimensions: `--cosm-checkbox-size`, `--cosm-radio-group-control-size`, `--cosm-switch-width` / `--cosm-switch-height` / `--cosm-switch-thumb-size` and `--cosm-listbox-option-height`. React Native Switch still has no `size`.
  - Text Field: remove `iconFocusScope` (`icon-focus-scope` in HTML) and the `--cosm-text-field-start-icon-focus-color` / `--cosm-text-field-end-icon-focus-color` custom properties; on React Native, remove `appearance.startIconFocusColor` and `appearance.endIconFocusColor`. Icons keep their normal color while the field is focused. `--cosm-text-field-start-icon-color`, `--cosm-text-field-end-icon-color` and native `startIconColor` / `endIconColor` remain, as do `clearable`, `passwordReveal` and their labels.
  - Core: `getTextFieldState` takes `errorText` instead of `error`, and `validateSize` / `validateListboxSize` accept only `sm`, `md` or `lg`.
  - No props were added: Switch still has no `errorText`, `required` or `readOnly`, and Listbox has no helper, error, invalid or required props.
  - MCP: the bundled component data reflects the new form-control contracts.

- [#62](https://github.com/joralvmel/cosmos-ui/pull/62) [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a) Thanks [@joralvmel](https://github.com/joralvmel)! - Simplify the overlay APIs: Popover no longer exposes positioning and focus-policy knobs, and Dialog drops movement and numeric/full-width sizing. Pagination and Calendar were reviewed and keep their APIs unchanged.

  Migration:

  - Popover: remove `gap` (`gap` in HTML, `[gap]` in Angular). The trigger-to-panel distance is now the theme `space-sm` token (8 CSS pixels or native logical units by default), still measured to the arrow tip when `arrow` is set; `gap="0"` and custom distances are no longer available.
  - Popover: remove `flip` and `shift`. Placement always moves to the opposite side when that reduces viewport/safe-area overflow (ties keep the requested side) and then shifts within the available bounds, which was the previous default. `flip={false}` / `shift={false}` no longer disable collision handling.
  - Popover: remove `initialFocus` (`initial-focus`) and `restoreFocus` (`restore-focus`). Opening never moves focus (the previous default); if your content needs focus, move it yourself after the panel opens (on React Native, request accessibility focus on your own content). Closing by the trigger, Escape, the close button, `requestClose()` or Android Back always returns focus to the trigger when focus was inside the panel; `restoreFocus={false}` can no longer suppress this. Outside presses and unsolicited owner closes still never move focus.
  - Popover keeps `open`, `defaultOpen`, `triggerMode`, `closable`, `closeLabel`, `arrow`, `side`, `align`, `closeOnEscape` and `closeOnOutsidePress`.
  - Core: `PopoverScenario.fixture` gains `focusStart` and the `'panel'` focus expectation was removed from the shared Popover scenarios.
  - Dialog: remove `movable` and its labels `moveControlsLabel`, `moveUpLabel`, `moveDownLabel`, `moveLeftLabel`, `moveRightLabel` and `moveCenterLabel` (`movable`, `move-controls-label`, `move-up-label`, `move-down-label`, `move-left-label`, `move-right-label`, `move-center-label` in HTML). Dialogs are always centered; header dragging, the movement controls and the `move-trigger`, `move-controls`, `move-up`, `move-down`, `move-left`, `move-right` and `move-center` CSS parts are gone. The core `dialogMovementScenarios` export and `DialogMovementScenario` type were removed, and `dialogLayoutScenarios` no longer covers `maxWidth`/`fullWidth` inputs.
  - Dialog: remove `maxWidth` (`max-width`) and `fullWidth` (`full-width`). Use `size` (`sm` 400, `md` 640, `lg` 960) for the standard maximum width. On the web, replace a custom `maxWidth` with the `--cosm-dialog-max-width` custom property (for example `cosm-dialog { --cosm-dialog-max-width: 720px; }`) and `fullWidth` with `cosm-dialog::part(base) { width: 100%; }`. On React Native, use the surface `style`: `style={{ maxWidth: 720 }}` (still clamped to the viewport) or `style={{ width: '100%' }}`.
  - Dialog keeps `presentation`, `size`, `responsiveFullscreen`, `closeLabel`, `closeOnEscape`, `closeOnAndroidBack`, `closeOnBackdropPress`, `initialFocusTarget` and `returnFocusTarget`.
  - MCP: the bundled component data reflects the new Popover and Dialog contracts.

### Patch Changes

- [#41](https://github.com/joralvmel/cosmos-ui/pull/41) [`af38e99`](https://github.com/joralvmel/cosmos-ui/commit/af38e9986cce568faae9dc8e21d115cf8da92d46) Thanks [@joralvmel](https://github.com/joralvmel)! - Highlight Checkbox and Text Field borders on pointer hover and tint focused Text Field surfaces with the active theme while preserving disabled, invalid and customized styling.

- [#54](https://github.com/joralvmel/cosmos-ui/pull/54) [`b4919e6`](https://github.com/joralvmel/cosmos-ui/commit/b4919e60121eae09823209bfd82174882f4ab1f1) Thanks [@joralvmel](https://github.com/joralvmel)! - Keep Pagination controls stationary with constant page slots and equally sized ellipses, and align Nebula's corner radii with the other built-in themes across web and native outputs.

- [#42](https://github.com/joralvmel/cosmos-ui/pull/42) [`4962b3e`](https://github.com/joralvmel/cosmos-ui/commit/4962b3e7c11d93f0bbfbe11b48360c493df1d484) Thanks [@joralvmel](https://github.com/joralvmel)! - Add four themes and include them in the framework AI references.

- [#62](https://github.com/joralvmel/cosmos-ui/pull/62) [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a) Thanks [@joralvmel](https://github.com/joralvmel)! - Publish all Cosmos packages with one shared version so compatible package sets are easier to install.
- Updated dependencies [[`31b87e7`](https://github.com/joralvmel/cosmos-ui/commit/31b87e7f951762230fae740f6e131bd00af1ea45), [`966ceff`](https://github.com/joralvmel/cosmos-ui/commit/966ceff143b6a88a48ad08a599c30a24240c267d), [`0c07306`](https://github.com/joralvmel/cosmos-ui/commit/0c0730630d54764c706cbd8a9ca9804510a47f4b), [`2eac00d`](https://github.com/joralvmel/cosmos-ui/commit/2eac00dd240da75ef7f97a49e484ace16b238af9), [`b4919e6`](https://github.com/joralvmel/cosmos-ui/commit/b4919e60121eae09823209bfd82174882f4ab1f1), [`c1eef6e`](https://github.com/joralvmel/cosmos-ui/commit/c1eef6eea81a79daaee0446b15f23e6e51272f4c), [`488f3ce`](https://github.com/joralvmel/cosmos-ui/commit/488f3ce29676d8e9f2e5052e21c26dd7b4ae1a17), [`ae63284`](https://github.com/joralvmel/cosmos-ui/commit/ae6328420324302816bb22ba1e85e295b0dd9892), [`421a3fe`](https://github.com/joralvmel/cosmos-ui/commit/421a3fe590f957f4a6534f658afdfe0ba213fae3), [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a), [`966ceff`](https://github.com/joralvmel/cosmos-ui/commit/966ceff143b6a88a48ad08a599c30a24240c267d), [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a), [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a), [`b4919e6`](https://github.com/joralvmel/cosmos-ui/commit/b4919e60121eae09823209bfd82174882f4ab1f1), [`4962b3e`](https://github.com/joralvmel/cosmos-ui/commit/4962b3e7c11d93f0bbfbe11b48360c493df1d484), [`0423f17`](https://github.com/joralvmel/cosmos-ui/commit/0423f17e507c7428215f502b3174c4acab9e543a)]:
  - @joralvmel/cosmos-core@0.4.0
  - @joralvmel/cosmos-tokens@0.4.0
  - @joralvmel/cosmos-icons@0.4.0

## 0.3.0

### Minor Changes

- [#28](https://github.com/joralvmel/cosmos-ui/pull/28) [`9da9229`](https://github.com/joralvmel/cosmos-ui/commit/9da9229078d91c98fca01b5b68a2f5fb01275530) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Icon Button component (`<cosm-icon-button>`) with centered icon content and React, Angular and React Native implementations.

- [#33](https://github.com/joralvmel/cosmos-ui/pull/33) [`8f6a5c5`](https://github.com/joralvmel/cosmos-ui/commit/8f6a5c51af2605fd90c3c63a2530943cc075f949) Thanks [@joralvmel](https://github.com/joralvmel)! - Add accessible single- and multiple-selection Listbox across web, React, Angular and React Native
  with grouped options, descriptions and icons, controlled or autonomous state, keyboard navigation
  and typeahead, and customizable variants and row sizing.

- [#32](https://github.com/joralvmel/cosmos-ui/pull/32) [`1c7b97d`](https://github.com/joralvmel/cosmos-ui/commit/1c7b97de1075f66dba3c26c31d3ce93ad4d59e95) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Popover component (`<cosm-popover>`) with its contract, React, Angular and React Native implementations.

- [#24](https://github.com/joralvmel/cosmos-ui/pull/24) [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Text Field component (`<cosm-text-field>`) with browser-native form behavior and React, Angular and React Native implementations.

  Require React DOM 19 as a peer of the React package to synchronize controlled value proposals
  without losing rapid keystrokes. Report iOS validation and manual screen-reader runs as optional
  and unverified by default; keep separately deferred IME coverage disclosed.

- [#32](https://github.com/joralvmel/cosmos-ui/pull/32) [`1c7b97d`](https://github.com/joralvmel/cosmos-ui/commit/1c7b97de1075f66dba3c26c31d3ce93ad4d59e95) Thanks [@joralvmel](https://github.com/joralvmel)! - Add optional Popover close buttons, accessible hover activation, configurable spacing and a decorative arrow, with IconButton-based examples; use an 8-unit default gap on every platform.

- [#24](https://github.com/joralvmel/cosmos-ui/pull/24) [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3) Thanks [@joralvmel](https://github.com/joralvmel)! - Add independent optional normal and focus colors for text-field start/end icons, with configurable input-only or whole-control focus scope across platforms.

### Patch Changes

- [#24](https://github.com/joralvmel/cosmos-ui/pull/24) [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3) Thanks [@joralvmel](https://github.com/joralvmel)! - Harden text-field password concealment, forced-colors focus, search clearing and long-content layout without adding public properties.

- [#24](https://github.com/joralvmel/cosmos-ui/pull/24) [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3) Thanks [@joralvmel](https://github.com/joralvmel)! - Prevent passive icon artwork from receiving browser focus and preserve editable text-field space when long affixes and actions compete on narrow screens.

- [#24](https://github.com/joralvmel/cosmos-ui/pull/24) [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3) Thanks [@joralvmel](https://github.com/joralvmel)! - Remove the duplicate inner browser focus outline from React Native Web text fields while preserving a themed inward focus indicator and forced-colors visibility.

- [#29](https://github.com/joralvmel/cosmos-ui/pull/29) [`1a056bc`](https://github.com/joralvmel/cosmos-ui/commit/1a056bc5e92f5586182f8049d518a3a3ab2eb43c) Thanks [@dependabot](https://github.com/apps/dependabot)! - Update the tested Angular patch release and native SVG runtime dependency without changing public APIs or peer compatibility.
- Updated dependencies [[`9da9229`](https://github.com/joralvmel/cosmos-ui/commit/9da9229078d91c98fca01b5b68a2f5fb01275530), [`8f6a5c5`](https://github.com/joralvmel/cosmos-ui/commit/8f6a5c51af2605fd90c3c63a2530943cc075f949), [`1c7b97d`](https://github.com/joralvmel/cosmos-ui/commit/1c7b97de1075f66dba3c26c31d3ce93ad4d59e95), [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3), [`1c7b97d`](https://github.com/joralvmel/cosmos-ui/commit/1c7b97de1075f66dba3c26c31d3ce93ad4d59e95), [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3), [`dffa344`](https://github.com/joralvmel/cosmos-ui/commit/dffa344aac0d30018c3cdb19afc8e4dc822734a3)]:
  - @joralvmel/cosmos-core@0.3.0

## 0.2.0

### Minor Changes

- [#15](https://github.com/joralvmel/cosmos-ui/pull/15) [`206945f`](https://github.com/joralvmel/cosmos-ui/commit/206945fcd14e121c3d41479719df88f2040c9aae) Thanks [@joralvmel](https://github.com/joralvmel)! - Add the Icon component with accessible semantics, customizable sizing and paints, and tree-shakeable Lucide definitions with searchable metadata. React Native snippets express Cosmos color tokens as `useTheme()` colors.

### Patch Changes

- Updated dependencies [[`206945f`](https://github.com/joralvmel/cosmos-ui/commit/206945fcd14e121c3d41479719df88f2040c9aae)]:
  - @joralvmel/cosmos-core@0.2.0
  - @joralvmel/cosmos-icons@0.2.0

## 0.1.0

### Minor Changes

- [`65cffa2`](https://github.com/joralvmel/cosmos-ui/commit/65cffa2c0969f8b620fd74d2abf55c6d1670fb62) Thanks [@joralvmel](https://github.com/joralvmel)! - Initial release: theme engine with the `cosmos` and `nebula` themes, Tailwind CSS v4 theme, component contracts and catalog, and the Button component on every platform (`cosm-button`, React `Button`, Angular `CosmButtonComponent`, React Native `Button`).

### Patch Changes

- [#1](https://github.com/joralvmel/cosmos-ui/pull/1) [`a674057`](https://github.com/joralvmel/cosmos-ui/commit/a67405767415809c7741226d2e615f322029149f) Thanks [@dependabot](https://github.com/apps/dependabot)! - Align development dependencies with React 19.3.1 while preserving React 19 consumer compatibility.
- Updated dependencies [[`65cffa2`](https://github.com/joralvmel/cosmos-ui/commit/65cffa2c0969f8b620fd74d2abf55c6d1670fb62)]:
  - @joralvmel/cosmos-tokens@0.1.0
  - @joralvmel/cosmos-core@0.1.0
