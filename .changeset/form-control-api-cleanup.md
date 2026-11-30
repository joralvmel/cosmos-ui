---
'@joralvmel/cosmos-core': minor
'@joralvmel/cosmos-elements': minor
'@joralvmel/cosmos-react': minor
'@joralvmel/cosmos-angular': minor
'@joralvmel/cosmos-native': minor
'@joralvmel/cosmos-mcp': patch
---

Align the form-control APIs on one vocabulary: Text Field, Textarea, Checkbox, Radio Group, Switch, Select and Listbox use `helperText`, `errorText` and `labelHidden`, a nonempty trimmed `errorText` marks the control invalid, sizes are `sm`, `md` or `lg`, and Text Field no longer exposes focus-scoped icon colors.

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
