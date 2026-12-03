# @joralvmel/cosmos-angular

Angular standalone components for the Cosmos Web Components. Inputs map to element properties; outputs re-emit the original CustomEvent; form controls provide ControlValueAccessors.

<!-- generated:start (npm run llms, do not edit this block by hand) -->

## Setup: Angular (standalone)

```bash
npm install @joralvmel/cosmos-angular @joralvmel/cosmos-tokens
```

**Load the tokens** (`angular.json`)

```json
"styles": ["node_modules/@joralvmel/cosmos-tokens/dist/tokens.css", "src/styles.css"]
```

**Choose theme and mode** (`src/index.html`)

```html
<html data-theme="cosmos" data-mode="system">
```

**Import components** (`src/app/app.component.ts`)

```ts
import { Component } from '@angular/core';
import { CosmButtonComponent } from '@joralvmel/cosmos-angular';

@Component({
  selector: 'app-root',
  imports: [CosmButtonComponent],
  template: `<cosm-button (press)="save($event.detail.source)">Save</cosm-button>`,
})
export class AppComponent {
  save(source: string) {}
}
```

- Components are standalone; import them individually or spread `COSMOS_COMPONENTS`.
- Outputs re-emit the original CustomEvent: use `$event.detail`. Form controls provide ControlValueAccessors.

Guide: https://joralvmel.github.io/cosmos-ui/guides/angular/

## Components

Every component of this package (status of planned ones: https://joralvmel.github.io/cosmos-ui/components/status/).

### `CosmButtonComponent` (`<cosm-button>`)

Triggers an action or submits a form.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | 'solid' \| 'soft' \| 'outline' \| 'ghost' | `solid` | Visual emphasis, from highest (solid) to lowest (ghost). |
| `tone` | 'primary' \| 'neutral' \| 'danger' | `primary` | Color role. Use danger for destructive actions. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Control height and padding. |
| `disabled` | boolean | `false` | Prevents interaction and removes the button from the tab order. |
| `loading` | boolean | `false` | Shows a spinner, sets aria-busy and ignores presses while keeping focus. |
| `fullWidth` | boolean | `false` | Stretches the button to the width of its container. |
| `type` | 'button' \| 'submit' \| 'reset' | `button` | Form behavior of the button. |
| `label` | string | — | Accessible name when the visible content is not descriptive (icon-only buttons). |

Events: `(press)` → `ButtonPressDetail`.

```ts
import { Component } from '@angular/core';
import { CosmButtonComponent } from '@joralvmel/cosmos-angular';
import type { ButtonPressDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmButtonComponent],
  template: `<cosm-button (press)="onPress($event.detail)">Button</cosm-button>`,
})
export class ExampleComponent {
  onPress(detail: ButtonPressDetail) {
    console.log(detail);
  }
}
```
### `CosmIconComponent` (`<cosm-icon>`)

Renders a structured SVG icon. Icons are decorative and hidden from assistive technology unless a nonempty label makes them informative.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | IconDefinition | Required | Structured icon definition, commonly imported from @joralvmel/cosmos-icons. |
| `size` | 'sm' \| 'md' \| 'lg' \| number | `md` | Semantic size (16, 20 or 24) or a positive finite number in pixels / native units. |
| `variant` | 'outline' \| 'filled' | `outline` | Appearance. outline draws only the stroke; filled also fills the shapes with the icon color (for example a favorite star or heart). Explicit node fills in the definition always win. |
| `color` | string | `currentColor` | Icon color (stroke, currentColor fills and the filled variant). currentColor inherits the surrounding text color on web and the parent control or theme foreground on native; otherwise a supported color without URLs. |
| `label` | string | — | Accessible name. A nonempty label makes the icon an informative image; without one the icon is decorative and hidden from assistive technology. |

Events: none.

```ts
import { Component } from '@angular/core';
import { CosmIconComponent } from '@joralvmel/cosmos-angular';
import { house } from '@joralvmel/cosmos-icons/house';

@Component({
  selector: 'app-example',
  imports: [CosmIconComponent],
  template: `<cosm-icon [icon]="house"></cosm-icon>`,
})
export class ExampleComponent {
  readonly house = house;
}
```
### `CosmTextFieldComponent` (`<cosm-text-field>`)

Accepts a single line of text with an accessible label, optional helper and error text, and native form validation on the web.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Accessible name for the editable control. It is rendered above the control unless visually hidden. |
| `labelHidden` | boolean | `false` | Visually hides the label while keeping it available to assistive technology. |
| `value` | string | — | Current text. When bound, edits are proposals and the component waits for the owner to supply the accepted value. |
| `defaultValue` | string | `` | Initial value for autonomous use. Web form reset restores this value; it does not control subsequent edits. |
| `type` | 'text' \| 'email' \| 'password' \| 'tel' \| 'url' \| 'search' | `text` | Single-line input type. Native maps it to supported keyboard, autofill and secure-entry behavior. |
| `variant` | 'outlined' \| 'filled' | `outlined` | Visual treatment of the editable control. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Small, medium or large editable control. |
| `placeholder` | string | — | Short input hint; it never replaces the accessible label. |
| `helperText` | string | — | Optional supporting text associated with the editable control. |
| `errorText` | string | — | Optional consumer-localized error text associated with the editable control; a nonempty trimmed value also exposes invalid state. |
| `invalid` | boolean | `false` | External invalid state when the visible error is supplied elsewhere, independent of browser constraints or consumer business validation. |
| `required` | boolean | `false` | Exposes required semantics. On web, participates in native HTML constraint validation. |
| `disabled` | boolean | `false` | Disables editing and interaction. On web, follows disabled fieldsets and excludes the value from form submission. |
| `readOnly` | boolean | `false` | Prevents editing while remaining focusable and form-submittable on web; distinct from disabled. |
| `minLength` | number | — | Minimum number of characters. Web uses native HTML validity; native business validation remains the consumer’s responsibility. |
| `maxLength` | number | — | Maximum number of characters. Web uses native HTML validity and native applies supported input limits. |
| `pattern` | string | — | Web-only HTML pattern constraint. Native does not emulate HTML regular-expression validation. |
| `name` | string | — | Form field name on web. React Native has no HTML form association or name-based submission. |
| `autoComplete` | string | — | Consumer-provided completion/autofill hint, mapped to attributes supported by each platform. |
| `inputMode` | 'none' \| 'text' \| 'decimal' \| 'numeric' \| 'tel' \| 'search' \| 'email' \| 'url' | — | Input or keyboard hint (none, text, decimal, numeric, tel, search, email or url); it does not add numeric or multiline field behavior. |
| `startIcon` | IconDefinition | — | Optional structured decorative icon before the editable text. |
| `endIcon` | IconDefinition | — | Optional structured decorative icon after the editable text. |
| `prefix` | string | — | Optional non-interactive text decoration before the editable text. |
| `suffix` | string | — | Optional non-interactive text decoration after the editable text. |
| `clearable` | boolean | `false` | Shows a clear action for non-empty editable fields. Supply clearLabel when enabled. |
| `clearLabel` | string | — | Consumer-supplied localized accessible name for the clear action. |
| `passwordReveal` | boolean | `false` | Opts into a reveal action for password fields. Supply both revealPasswordLabel and hidePasswordLabel when enabled. |
| `revealPasswordLabel` | string | — | Consumer-supplied localized accessible name while the password is concealed. |
| `hidePasswordLabel` | string | — | Consumer-supplied localized accessible name while the password is revealed. |

Events: `(valueChange)` → `TextFieldChangeDetail`, `(submit)` → `TextFieldSubmitDetail`.

```ts
import { Component } from '@angular/core';
import { CosmTextFieldComponent } from '@joralvmel/cosmos-angular';
import { search } from '@joralvmel/cosmos-icons/search';
import type { TextFieldChangeDetail, TextFieldSubmitDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmTextFieldComponent],
  template: `<cosm-text-field label="TextField" [startIcon]="search" [endIcon]="search" (valueChange)="onValueChange($event.detail)" (submit)="onSubmit($event.detail)"></cosm-text-field>`,
})
export class ExampleComponent {
  readonly search = search;
  onValueChange(detail: TextFieldChangeDetail) {
    console.log(detail);
  }

  onSubmit(detail: TextFieldSubmitDetail) {
    console.log(detail);
  }
}
```
### `CosmIconButtonComponent` (`<cosm-icon-button>`)

Activates an action or toggles a boolean state using a labeled icon.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Required localized accessible name. Missing, empty or whitespace-only labels are rejected. |
| `mode` | 'action' \| 'toggle' | `action` | Action activates without toggle state; toggle exposes and changes pressed state. |
| `variant` | 'solid' \| 'soft' \| 'outline' \| 'ghost' | `solid` | Visual emphasis, from highest (solid) to lowest (ghost). |
| `tone` | 'primary' \| 'neutral' \| 'danger' | `primary` | Color role. Use danger for destructive actions. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Size of the square visual control. |
| `disabled` | boolean | `false` | Prevents activation and removes the web button from the tab order. |
| `type` | 'button' \| 'submit' \| 'reset' | `button` | Native web button form behavior. |
| `pressed` | boolean | `false` | Toggle state. If supplied, including false, activation proposes changes without committing them until the owner updates this prop. |
| `defaultPressed` | boolean | `false` | Initial toggle state when pressed is not supplied; it does not control later changes. |

Events: `(press)` → `IconButtonPressDetail`, `(pressedChange)` → `IconButtonPressedChangeDetail`.

```ts
import { heart } from '@joralvmel/cosmos-icons/heart';
import { Component } from '@angular/core';
import { CosmIconButtonComponent, CosmIconComponent } from '@joralvmel/cosmos-angular';
import type { IconButtonPressDetail, IconButtonPressedChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmIconButtonComponent, CosmIconComponent],
  template: `<cosm-icon-button label="IconButton" (press)="onPress($event.detail)" (pressedChange)="onPressedChange($event.detail)"><cosm-icon [icon]="heart"></cosm-icon></cosm-icon-button>`,
})
export class ExampleComponent {
  readonly heart = heart;
  onPress(detail: IconButtonPressDetail) {
    console.log(detail);
  }

  onPressedChange(detail: IconButtonPressedChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmPopoverComponent` (`<cosm-popover>`)

Non-modal content anchored to a consumer trigger, with cancelable close requests and no imposed panel semantics.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | boolean | `false` | Committed visibility. Supplying this prop, including false, controls state; its metadata default does not establish a binding. |
| `defaultOpen` | boolean | `false` | Initial autonomous visibility only; ignored when open is supplied. Later updates do not reset state. |
| `triggerMode` | 'press' \| 'hover' | `press` | Hover adds pointer and keyboard-focus opening on web and React Native Web, while keeping press activation. Android/iOS use press. Does not change panel semantics. |
| `closable` | boolean | `false` | Shows a built-in IconButton with an X. Requests a cancelable close with reason close-button. |
| `closeLabel` | string | `Close` | Localized accessible name of the close button. Must be non-empty when closable is true. |
| `arrow` | boolean | `false` | Shows a decorative triangular pointer (16 wide, 8 deep), following the actual side, panel background and border. Hidden if it cannot point to the trigger without crossing a corner or viewport edge. |
| `closeOnEscape` | boolean | `true` | Requests closure on unhandled Escape on web and React Native Web. Native Android and iOS hardware Escape is not supported. |
| `closeOnOutsidePress` | boolean | `true` | Requests closure on an outside press without preventing its interaction or restoring trigger focus. |
| `side` | 'top' \| 'right' \| 'bottom' \| 'left' | `bottom` | Requested physical side; actual placement flips to the opposite side when that reduces viewport/safe-area overflow, then shifts within bounds. |
| `align` | 'start' \| 'center' \| 'end' | `center` | Cross-axis alignment. On top/bottom, start/end follow inline direction (RTL reverses them); on left/right they mean top/bottom. |

Events: `(openChange)` → `PopoverOpenChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmPopoverComponent, CosmIconButtonComponent, CosmIconComponent } from '@joralvmel/cosmos-angular';
import { info } from '@joralvmel/cosmos-icons/info';
import type { PopoverOpenChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmPopoverComponent, CosmIconButtonComponent, CosmIconComponent],
  template: `<cosm-popover (openChange)="onOpenChange($event.detail)"><cosm-icon-button slot="trigger" label="Details" variant="ghost" tone="neutral"><cosm-icon [icon]="info" /></cosm-icon-button>Popover</cosm-popover>`,
})
export class ExampleComponent {
  readonly info = info;
  onOpenChange(detail: PopoverOpenChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmListboxComponent` (`<cosm-listbox>`)

Selects one or more values from a named vertical collection, with groups, descriptions, icons and independent keyboard focus.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Required nonempty accessible label, visible unless labelHidden is true. |
| `labelHidden` | boolean | `false` | Visually hides the label without removing its accessible name. |
| `items` | ListboxItems | Required | Readonly collection of options or named groups. Options have globally unique nonempty value and label strings, optional description, decorative IconDefinition and disabled. Groups have a nonempty label and options array. |
| `selectionMode` | 'single' \| 'multiple' | `single` | Single permits at most one selected value; multiple toggles each activation. |
| `selectedValues` | ListboxValues | — | Controlled selected values, including an empty array. Activation only proposes changes until the owner updates this prop. Missing collection values are retained, not automatically selected or removed. |
| `defaultSelectedValues` | ListboxValues | — | Initial autonomous selected values (empty by default). Later changes do not reset selection. |
| `variant` | 'plain' \| 'outlined' | `plain` | Plain composes inside a panel; outlined adds a standalone container boundary. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Small, medium or large option rows. Content may grow; native touch targets remain at least 44. |
| `disabled` | boolean | `false` | Prevents interaction and removes the list from keyboard navigation. |
| `readOnly` | boolean | `false` | Allows exploring options without proposing or committing selection changes. |
| `locale` | string | — | BCP 47 locale for typeahead. Web inherits the nearest language; native uses the runtime locale when omitted. Invalid locale identifiers are rejected. |

Events: `(selectionChange)` → `ListboxSelectionChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmListboxComponent } from '@joralvmel/cosmos-angular';
const grouped = [{"label":"Fruit","options":[{"value":"apple","label":"Apple"},{"value":"cherry","label":"Cherry","description":"Seasonal"}]},{"label":"Vegetables","options":[{"value":"carrot","label":"Carrot"},{"value":"broccoli","label":"Broccoli","disabled":true}]}] as const;
const empty = [] as const;
import type { ListboxSelectionChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmListboxComponent],
  template: `<cosm-listbox label="Listbox" [items]="grouped" [defaultSelectedValues]="empty" (selectionChange)="onSelectionChange($event.detail)"></cosm-listbox>`,
})
export class ExampleComponent {
  readonly grouped = grouped;
  readonly empty = empty;
  onSelectionChange(detail: ListboxSelectionChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmCheckboxComponent` (`<cosm-checkbox>`)

Selects an independent boolean value with accessible labeling and native form behavior on the web.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Required accessible name, visible unless labelHidden is true. |
| `labelHidden` | boolean | `false` | Visually hides the label while keeping it available to assistive technology. |
| `checked` | boolean | `false` | Controlled checked value when supplied, including false; activation proposes changes without self-committing. |
| `defaultChecked` | boolean | `false` | Initial autonomous checked value; later changes do not reset it. |
| `indeterminate` | boolean | `false` | Presentation-only mixed state. Autonomous activation clears it; controlled use leaves it to the owner. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Small, medium or large visual box. |
| `disabled` | boolean | `false` | Prevents user interaction and excludes the value from web form submission. |
| `required` | boolean | `false` | Exposes required semantics and participates in native web form validation. Native has no automatic validation. |
| `invalid` | boolean | `false` | Externally supplied invalid presentation state when the visible error is supplied elsewhere; web form validity remains based on required. |
| `helperText` | string | — | Optional consumer-localized supporting text associated with the checkbox. |
| `errorText` | string | — | Optional consumer-localized error description; a nonempty trimmed value also exposes invalid state. |
| `name` | string | — | Web form field name; React Native has no HTML form association. |
| `value` | string | `on` | Web form value submitted when checked and enabled; defaults to on. Angular Forms uses checked as its boolean value. |

Events: `(checkedChange)` → `CheckboxCheckedChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmCheckboxComponent } from '@joralvmel/cosmos-angular';
import type { CheckboxCheckedChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmCheckboxComponent],
  template: `<cosm-checkbox label="Checkbox" (checkedChange)="onCheckedChange($event.detail)">Checkbox</cosm-checkbox>`,
})
export class ExampleComponent {
  onCheckedChange(detail: CheckboxCheckedChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmSwitchComponent` (`<cosm-switch>`)

Toggles a binary setting immediately with a stable accessible name and form behavior on the web.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Required nonempty accessible name; remains stable in both states. |
| `labelHidden` | boolean | `false` | Visually hides the label while retaining its accessible name. |
| `checked` | boolean | `false` | Controlled checked value when supplied, including false; activation proposes changes without self-committing. |
| `defaultChecked` | boolean | `false` | Initial autonomous checked value; later changes do not reset it. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Small, medium or large web switch. Native uses system Switch sizing. |
| `disabled` | boolean | `false` | Prevents user interaction and excludes the value from web form submission. |
| `invalid` | boolean | `false` | Externally supplied invalid presentation. Does not change checked state or form validity; native uses danger colors without an equivalent system invalid trait. |
| `helperText` | string | — | Optional consumer-localized supporting text associated with the switch. |
| `name` | string | — | Web form field name; React Native has no HTML form association. |
| `value` | string | `on` | Web form value submitted when checked and enabled; defaults to on. Angular Forms uses checked as its boolean value. |

Events: `(checkedChange)` → `SwitchCheckedChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmSwitchComponent } from '@joralvmel/cosmos-angular';
import type { SwitchCheckedChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmSwitchComponent],
  template: `<cosm-switch label="Switch" (checkedChange)="onCheckedChange($event.detail)"></cosm-switch>`,
})
export class ExampleComponent {
  onCheckedChange(detail: SwitchCheckedChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmBadgeComponent` (`<cosm-badge>`)

Displays a noninteractive status or category label, or caller-formatted count, with an optional decorative leading icon.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | 'soft' \| 'solid' \| 'outline' | `soft` | Visual treatment of the static label. |
| `tone` | 'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger' | `neutral` | Semantic color intent of the static label. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Semantic label size. |
| `startIcon` | IconDefinition | — | Optional structured decorative icon before the label. |

Events: none.

```ts
import { Component } from '@angular/core';
import { CosmBadgeComponent } from '@joralvmel/cosmos-angular';
import { heart } from '@joralvmel/cosmos-icons/heart';

@Component({
  selector: 'app-example',
  imports: [CosmBadgeComponent],
  template: `<cosm-badge [startIcon]="heart">Badge</cosm-badge>`,
})
export class ExampleComponent {
  readonly heart = heart;
}
```
### `CosmCalendarComponent` (`<cosm-calendar>`)

Selects one Gregorian date from an inline, localized calendar with keyboard navigation and optional bounds. Month and year can be selected directly.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | string | — | Controlled selected date in YYYY-MM-DD format; when supplied, selection proposals wait for the owner to update this value. |
| `defaultValue` | string | — | Initial autonomous selected date in YYYY-MM-DD format; later changes do not reset selection. |
| `min` | string | — | Earliest selectable date in YYYY-MM-DD format, inclusive. |
| `max` | string | — | Latest selectable date in YYYY-MM-DD format, inclusive. |
| `locale` | string | — | BCP 47 locale for month and weekday names, week start, and text direction; defaults to the environment locale. Invalid locale identifiers are rejected. |
| `disabled` | boolean | `false` | Disables date selection and calendar navigation. |

Events: `(valueChange)` → `CalendarChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmCalendarComponent } from '@joralvmel/cosmos-angular';
import type { CalendarChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmCalendarComponent],
  template: `<cosm-calendar (valueChange)="onValueChange($event.detail)"></cosm-calendar>`,
})
export class ExampleComponent {
  onValueChange(detail: CalendarChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmTextareaComponent` (`<cosm-textarea>`)

Accepts multiline plain text with an accessible label, optional helper and error text, and native form behavior on the web.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Accessible name for the editable control. It is rendered above the control unless visually hidden. |
| `labelHidden` | boolean | `false` | Visually hides the label while keeping it available to assistive technology. |
| `value` | string | — | Current text. When bound, edits are proposals and the component waits for the owner to supply the accepted value. |
| `defaultValue` | string | `` | Initial value for autonomous use. Web form reset restores this value; it does not control subsequent edits. |
| `rows` | number | `4` | Visible line count of the multiline editor. It is independent of the visual size. |
| `variant` | 'outlined' \| 'filled' | `outlined` | Visual treatment of the editable control. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Visual size of the editable control, independent of rows. |
| `placeholder` | string | — | Short input hint; it never replaces the accessible label. |
| `helperText` | string | — | Optional supporting text associated with the editable control. |
| `errorText` | string | — | Optional consumer-localized error text associated with the editable control; a nonempty trimmed value also exposes invalid state. |
| `invalid` | boolean | `false` | External invalid state when the visible error is supplied elsewhere, independent of browser constraints or consumer business validation. |
| `required` | boolean | `false` | Exposes required semantics. On web, participates in native HTML constraint validation. |
| `disabled` | boolean | `false` | Disables editing and interaction. On web, follows disabled fieldsets and excludes the value from form submission. |
| `readOnly` | boolean | `false` | Prevents editing while remaining focusable and form-submittable on web; distinct from disabled. |
| `maxLength` | number | — | Maximum number of characters. Web uses native HTML length constraints and native applies supported input limits. |
| `name` | string | — | Form field name on web. React Native has no HTML form association or name-based submission. |

Events: `(valueChange)` → `TextareaChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmTextareaComponent } from '@joralvmel/cosmos-angular';
import type { TextareaChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmTextareaComponent],
  template: `<cosm-textarea label="Textarea" (valueChange)="onValueChange($event.detail)"></cosm-textarea>`,
})
export class ExampleComponent {
  onValueChange(detail: TextareaChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmRadioGroupComponent` (`<cosm-radio-group>`)

Selects one option from a labeled collection, with optional selection and native Web form behavior.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Required visible accessible name for the group. |
| `options` | RadioGroupOptions | Required | Readonly flat options with unique nonempty values and labels, optional descriptions and disabled states. |
| `value` | RadioGroupValue | — | Controlled selected value; null means no selection, and a supplied null remains controlled. |
| `defaultValue` | RadioGroupValue | — | Initial autonomous selection; null by default. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Small, medium or large radio indicator. |
| `orientation` | 'vertical' \| 'horizontal' | `vertical` | Vertical list or wrapping horizontal options. |
| `disabled` | boolean | `false` | Prevents interaction and excludes the value from Web form submission. |
| `required` | boolean | `false` | Requires a selection in Web form validation; Native exposes descriptive semantics. |
| `invalid` | boolean | `false` | Externally supplied invalid presentation state when the visible error is supplied elsewhere. |
| `helperText` | string | — | Optional supporting text associated with the group. |
| `errorText` | string | — | Optional consumer-localized error text; a nonempty trimmed value also exposes invalid state. |
| `name` | string | — | Web form field name; React Native has no HTML form association. |

Events: `(valueChange)` → `RadioGroupChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmRadioGroupComponent } from '@joralvmel/cosmos-angular';
const contactMethods = [{"value":"email","label":"Email","description":"Receive updates by email."},{"value":"phone","label":"Phone","description":"Receive updates by text."},{"value":"mail","label":"Mail","disabled":true}] as const;
import type { RadioGroupChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmRadioGroupComponent],
  template: `<cosm-radio-group label="RadioGroup" [options]="contactMethods" (valueChange)="onValueChange($event.detail)"></cosm-radio-group>`,
})
export class ExampleComponent {
  readonly contactMethods = contactMethods;
  onValueChange(detail: RadioGroupChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmSelectComponent` (`<cosm-select>`)

Selects one option from an accessible collection, with native Web form behavior.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Required visible accessible name for the control. |
| `items` | SelectItems | Required | Readonly flat options with unique nonempty values, nonempty labels, and optional disabled state. |
| `value` | SelectValue | — | Controlled selected value; null means no selection, and a supplied null remains controlled. |
| `defaultValue` | SelectValue | — | Initial autonomous selection; null by default. |
| `placeholder` | string | Required | Consumer-localized text shown when no value is selected. |
| `variant` | 'outlined' \| 'filled' | `outlined` | Outlined or filled trigger appearance. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Small, medium, or large control size. |
| `disabled` | boolean | `false` | Prevents interaction and excludes the value from Web form submission. |
| `required` | boolean | `false` | Requires a selection in Web form validation; Native exposes descriptive semantics. |
| `invalid` | boolean | `false` | Externally supplied invalid presentation state when the visible error is supplied elsewhere. |
| `helperText` | string | — | Optional supporting text associated with the control. |
| `errorText` | string | — | Optional consumer-localized error text; a nonempty trimmed value also exposes invalid state. |
| `name` | string | — | Web form field name; React Native has no HTML form association. |

Events: `(valueChange)` → `SelectChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmSelectComponent } from '@joralvmel/cosmos-angular';
const flat = [{"value":"apple","label":"Apple"},{"value":"cherry","label":"Cherry"},{"value":"lime","label":"Lime","disabled":true}] as const;
const none = null as const;
import type { SelectChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmSelectComponent],
  template: `<cosm-select label="Select" [items]="flat" [defaultValue]="none" placeholder="Select" (valueChange)="onValueChange($event.detail)"></cosm-select>`,
})
export class ExampleComponent {
  readonly flat = flat;
  readonly none = none;
  onValueChange(detail: SelectChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmPaginationComponent` (`<cosm-pagination>`)

Navigates a known number of pages using buttons.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `totalPages` | number | Required | Required nonnegative safe integer page count. |
| `page` | number | — | Controlled one-based safe integer page; out-of-range values are displayed clamped. |
| `defaultPage` | number | `1` | Initial one-based page for autonomous state. |
| `label` | string | Required | Required localized navigation landmark label. |
| `previousLabel` | string | `Previous page` | Previous button label. |
| `nextLabel` | string | `Next page` | Next button label. |
| `firstLabel` | string | `First page` | First button label. |
| `lastLabel` | string | `Last page` | Last button label. |
| `pageLabel` | string | `Page {page}` | Page button label template; {page} is replaced with the localized number. |
| `summaryLabel` | string | `Page {page} of {total}` | Compact summary template with {page} and {total} placeholders. |
| `locale` | string | — | Locale for formatted page numbers. |
| `direction` | 'ltr' \| 'rtl' | `ltr` | Layout and directional icon direction. |
| `presentation` | 'numbered' \| 'compact' | `numbered` | Show up to seven fixed-width numbered positions or a compact summary. |
| `variant` | 'solid' \| 'soft' \| 'outline' | `solid` | Selected page emphasis. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Control size. |
| `showFirstLast` | boolean | `false` | Show first and last page controls. |
| `disabled` | boolean | `false` | Disable all controls. |

Events: `(pageChange)` → `PaginationChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmPaginationComponent } from '@joralvmel/cosmos-angular';
import type { PaginationChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmPaginationComponent],
  template: `<cosm-pagination label="Pagination" (pageChange)="onPageChange($event.detail)"></cosm-pagination>`,
})
export class ExampleComponent {
  onPageChange(detail: PaginationChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmDialogComponent` (`<cosm-dialog>`)

Modal content with a title, actions and cancelable close requests.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | boolean | `false` | Committed visibility; supplying this prop, including false, controls state. |
| `defaultOpen` | boolean | `false` | Initial autonomous visibility; subsequent changes do not reset state. |
| `presentation` | 'standard' \| 'fullscreen' | `standard` | Centered standard surface or fullscreen surface. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Maximum standard width: sm 400, md 640, lg 960 pixels or logical points. |
| `responsiveFullscreen` | boolean | `false` | Use fullscreen when available viewport width is below 640 pixels or logical points. |
| `closeLabel` | string | `Close` | Non-empty localized accessible name of the built-in close button. |
| `closeOnEscape` | boolean | `true` | Request closure on unhandled Escape on web. |
| `closeOnBackdropPress` | boolean | `false` | Request closure when the backdrop itself is pressed. |
| `initialFocusTarget` | DialogFocusTarget | — | Optional platform focus target used on committed opening; it must be inside the dialog. |
| `returnFocusTarget` | DialogFocusTarget | — | Optional platform focus target used after committed closure. |

Events: `(openChange)` → `DialogOpenChangeDetail`.

```ts
import { Component, ViewChild } from '@angular/core';
import { CosmButtonComponent, CosmDialogComponent } from '@joralvmel/cosmos-angular';
import type { DialogOpenChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmButtonComponent, CosmDialogComponent],
  template: `
    <cosm-button type="button" (press)="dialog?.requestOpen()">Open dialog</cosm-button>
    <cosm-dialog (openChange)="onOpenChange($event)">
      <h2 slot="title">Review details</h2>
      <p>Dialog</p>
      <cosm-button slot="actions" type="button" (press)="dialog?.requestClose()">Done</cosm-button>
    </cosm-dialog>
  `,
})
export class ExampleComponent {
  @ViewChild(CosmDialogComponent) dialog?: CosmDialogComponent;
  onOpenChange(event: CustomEvent<DialogOpenChangeDetail>) {
    console.log(event.detail);
  }
}
```
### `CosmComboboxComponent` (`<cosm-combobox>`)

Filters a static option collection as the user types and commits only explicitly activated options.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Required visible accessible name for the editable control. |
| `items` | ComboboxItems | Required | Readonly flat options with unique nonempty values, nonempty text labels, and optional disabled state. |
| `value` | ComboboxValue | — | Controlled selected option value; null means no selection, and a supplied null remains controlled. |
| `defaultValue` | ComboboxValue | — | Initial autonomous selected option value; null by default. |
| `inputValue` | string | — | Controlled editable query, independent of the selected option; a supplied empty string remains controlled. |
| `defaultInputValue` | string | — | Initial autonomous query text; defaults to the selected option label, or an empty string. |
| `placeholder` | string | Required | Consumer-localized prompt shown when the editable query is empty. |
| `noResultsText` | string | Required | Consumer-localized status text shown when no options match the query. |
| `variant` | 'outlined' \| 'filled' | `outlined` | Outlined or filled field appearance. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Small, medium, or large field size. |
| `disabled` | boolean | `false` | Prevents editing and option selection; excludes the value from Web form submission. |
| `required` | boolean | `false` | Requires a selected option for Web form validation; Native exposes descriptive semantics. |
| `invalid` | boolean | `false` | Externally supplied invalid presentation state when visible error text is supplied elsewhere. |
| `helperText` | string | — | Optional supporting text associated with the editable control. |
| `errorText` | string | — | Optional consumer-localized error; a nonempty trimmed value also exposes invalid state. |
| `name` | string | — | Web form field name; React Native has no HTML form association. |

Events: `(valueChange)` → `ComboboxValueChangeDetail`, `(inputValueChange)` → `ComboboxInputValueChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmComboboxComponent } from '@joralvmel/cosmos-angular';
const flat = [{"value":"apple","label":"Apple"},{"value":"cherry","label":"Cherry"},{"value":"lime","label":"Lime","disabled":true}] as const;
const none = null as const;
import type { ComboboxValueChangeDetail, ComboboxInputValueChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmComboboxComponent],
  template: `<cosm-combobox label="Combobox" [items]="flat" [defaultValue]="none" placeholder="Combobox" noResultsText="Combobox" (valueChange)="onValueChange($event.detail)" (inputValueChange)="onInputValueChange($event.detail)"></cosm-combobox>`,
})
export class ExampleComponent {
  readonly flat = flat;
  readonly none = none;
  onValueChange(detail: ComboboxValueChangeDetail) {
    console.log(detail);
  }

  onInputValueChange(detail: ComboboxInputValueChangeDetail) {
    console.log(detail);
  }
}
```
### `CosmMenuComponent` (`<cosm-menu>`)

Presents a structured set of actions and links from a consumer-owned button trigger.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | MenuItems | Required | Ordered action, link and separator entries. Every id is unique and nonempty. Action and link labels, plus link href destinations, are nonempty. Entries may include disabled and a decorative IconDefinition. |
| `open` | boolean | `false` | Committed visibility. Supplying this prop, including false, controls state; changes are proposed with openChange. |
| `defaultOpen` | boolean | `false` | Initial autonomous visibility only; ignored when open is supplied. Later updates do not reset state. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Semantic menu row density. |

Events: `(openChange)` → `MenuOpenChangeDetail`, `(itemActivate)` → `MenuItemActivateDetail`.

```ts
import { Component } from '@angular/core';
import { CosmMenuComponent } from '@joralvmel/cosmos-angular';
const actions = [{"type":"action","id":"profile","label":"Profile"},{"type":"link","id":"help","label":"Help","href":"https://example.com/help"},{"type":"separator","id":"account-actions"},{"type":"action","id":"sign-out","label":"Sign out"}] as const;
import type { MenuOpenChangeDetail, MenuItemActivateDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmMenuComponent],
  template: `<cosm-menu [items]="actions" (openChange)="onOpenChange($event.detail)" (itemActivate)="onItemActivate($event.detail)"><button slot="trigger" type="button">Details</button></cosm-menu>`,
})
export class ExampleComponent {
  readonly actions = actions;
  onOpenChange(detail: MenuOpenChangeDetail) {
    console.log(detail);
  }

  onItemActivate(detail: MenuItemActivateDetail) {
    console.log(detail);
  }
}
```
### `CosmDatePickerComponent` (`<cosm-date-picker>`)

Selects or accepts typed entry of one Gregorian date in a field with an anchored localized calendar.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | string | Required | Accessible name for the editable date field; the built-in calendar trigger has its own localized name. |
| `labelHidden` | boolean | `false` | Visually hides the field label while retaining its accessible name; useful when surrounding context already supplies the visible label. |
| `value` | string | — | Controlled selected Gregorian date in YYYY-MM-DD form; a bound value is controlled even when undefined, and a selection proposal waits for the owner to supply the accepted value. |
| `defaultValue` | string | — | Initial autonomous selected Gregorian date in YYYY-MM-DD form; later updates do not reset selection. Web form reset restores it. |
| `min` | string | — | Inclusive earliest selectable Gregorian date in YYYY-MM-DD form; malformed dates are rejected. |
| `max` | string | — | Inclusive latest selectable Gregorian date in YYYY-MM-DD form; malformed dates and a value earlier than min are rejected. |
| `locale` | string | — | BCP 47 display locale for the field date, calendar labels, week start and text direction; defaults to the environment locale. |
| `dateFormat` | 'locale' \| 'dd-MM-yyyy' \| 'MM-dd-yyyy' \| 'yyyy-MM-dd' | `locale` | Finite display and manual-input format. `locale` uses the locale numeric Gregorian order; the canonical value remains YYYY-MM-DD. |
| `variant` | 'outlined' \| 'filled' | `outlined` | Outlined or filled field treatment, matching Text Field. |
| `size` | 'sm' \| 'md' \| 'lg' | `md` | Semantic field size matching Text Field; native controls retain at least 44-point touch targets. |
| `helperText` | string | — | Optional supporting text associated with the date field. |
| `errorText` | string | — | Optional consumer-localized error associated with the field; a nonempty trimmed value also exposes invalid state. |
| `invalid` | boolean | `false` | External invalid state when visible error text is supplied elsewhere, independent of browser constraints or consumer business validation. |
| `required` | boolean | `false` | Exposes required semantics; on web, a selected date is required for native custom-element form validity. |
| `disabled` | boolean | `false` | Disables the field, trigger and calendar interaction; on web, follows disabled fieldsets and excludes the value from form submission. |
| `readOnly` | boolean | `false` | Prevents text editing and date selection while the field remains focusable and form-submittable on web; unlike disabled, it does not remove the value from submission. |
| `name` | string | — | Web form field name; React Native has no HTML form association or name-based submission. |

Events: `(valueChange)` → `DatePickerChangeDetail`.

```ts
import { Component } from '@angular/core';
import { CosmDatePickerComponent } from '@joralvmel/cosmos-angular';
import type { DatePickerChangeDetail } from '@joralvmel/cosmos-core';

@Component({
  selector: 'app-example',
  imports: [CosmDatePickerComponent],
  template: `<cosm-date-picker label="DatePicker" (valueChange)="onValueChange($event.detail)"></cosm-date-picker>`,
})
export class ExampleComponent {
  onValueChange(detail: DatePickerChangeDetail) {
    console.log(detail);
  }
}
```

## Themes

Built-in themes: `cosmos`, `nebula`, `terra`, `supernova`, `aurora`, `solstice` (default `cosmos`), each with `light` and `dark` modes; `system` follows the OS.

```html
<html data-theme="nebula" data-mode="system">
<!-- runtime: setTheme(name), setMode(mode) from @joralvmel/cosmos-tokens/runtime -->
```

Custom themes: `defineTheme()` in `@joralvmel/cosmos-tokens` (https://joralvmel.github.io/cosmos-ui/theming/themes/).

## Rules for AI assistants

- Use Cosmos components before writing custom UI; check `list_components` / the component status page for what exists.
- Style with Cosmos tokens: `var(--cosm-*)` in CSS or the Tailwind theme utilities (`bg-primary`, `text-fg-muted`, `rounded-md`). Never hard-code colors.
- Set the theme and mode with `data-theme` and `data-mode` on the root element (or `CosmosThemeProvider` on React Native).
- Keep accessibility: give icon-only buttons a `label`, never rely on color alone, keep keyboard support.
- Never render untrusted HTML (`innerHTML`, `dangerouslySetInnerHTML`) and never build class names from user input.
- Import the standalone components from `@joralvmel/cosmos-angular` (`CosmButtonComponent`…); outputs emit the CustomEvent (`$event.detail`).

<!-- generated:end -->
