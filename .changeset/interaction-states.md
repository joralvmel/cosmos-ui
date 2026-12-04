---
'@joralvmel/cosmos-elements': patch
'@joralvmel/cosmos-native': patch
---

Align the interaction states of existing components with the shared reference components. Select,
Combobox, Date Picker and Textarea use the Text Field hover, focus, invalid and disabled
treatment (host opacity, also under disabled fieldsets) and keep their custom property overrides;
Date Picker now follows the filled variant and its calendar action uses the Text Field inline action
style. Text Field inline actions are muted at rest with an inset focus ring, and the control keeps
the size height. Listbox, Menu and Combobox options share the Listbox hover, selected and focus
colors. Switch and Radio Group follow the Checkbox hover and disabled treatment, and Radio Group
respects reduced motion. Native fields use the focus ring color, focused surface and disabled
opacity of the web, Native Checkbox and Radio Group use the Checkbox disabled opacity, and Native
Menu items use the subtle primary pressed surface. No public API changes.
