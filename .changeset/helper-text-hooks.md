---
'@joralvmel/cosmos-core': minor
'@joralvmel/cosmos-elements': minor
'@joralvmel/cosmos-native': minor
---

Rename the helper-text and error-text styling hooks to match the `helperText` and `errorText` props in Text Field, Textarea, Checkbox, Radio Group, Switch and Select.

**Migration**

| Platform | Components | Before | After |
| --- | --- | --- | --- |
| Web CSS parts (HTML, React, Angular) | Text Field, Textarea, Select | `::part(help)` | `::part(helper-text)` |
| Web CSS parts (HTML, React, Angular) | Checkbox, Radio Group, Switch | `::part(help-text)` | `::part(helper-text)` |
| Web CSS parts (HTML, React, Angular) | Text Field, Textarea, Select | `::part(error)` | `::part(error-text)` |
| React Native style props | Text Field, Textarea | `helpStyle` | `helperTextStyle` |
| React Native style props | Checkbox, Radio Group, Switch | `helpTextStyle` | `helperTextStyle` |
| React Native style props | Text Field, Textarea | `errorStyle` | `errorTextStyle` |

The contracts' `parts` now list `helper-text` and `error-text` instead of `help`, `help-text` and `error`. Checkbox and Radio Group already used `error-text` / `errorTextStyle` and are unchanged for errors. React Native Select has no helper-text or error-text style prop. The `helperText` and `errorText` props and their `helper-text` / `error-text` attributes are unchanged.
