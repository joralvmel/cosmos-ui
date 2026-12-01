# Component API design

Cosmos APIs describe user intent, state and accessible content. They should be small enough to
learn from a docs page and stable across web, React, Angular and React Native. Existing
differences are migrated through the [API cleanup proposal](../design/component-api-cleanup.md).

## Principles

1. **Add a prop only for a real consumer decision.** It must change behavior, semantics, content or
   a documented visual role. Do not expose internal layout, focus regions, rendering algorithms or
   one-off styling knobs.
2. **Prefer the most specific mechanism.** Use content and slots for composition, CSS parts and
   component custom properties for supported styling, theme tokens for design-system decisions and
   props for state or behavior.
3. **Use shared names.** Form controls use `label`, `labelHidden`, `helperText`, `errorText`,
   `required`, `disabled`, `readOnly` and `invalid`. A nonempty trimmed `errorText` implies
   `invalid`, and whitespace-only error text is neither shown nor treated as an error; `invalid`
   remains available only when the visible error is supplied elsewhere.
   Styling hooks follow the prop names: the web CSS part for a prop's rendered content is the
   prop's kebab-case name (`helperText` → `::part(helper-text)`, `errorText` →
   `::part(error-text)`) and the React Native style prop adds `Style` (`helperTextStyle`,
   `errorTextStyle`, `labelStyle`). Never use shortened or synonymous hook names such as `help`,
   `help-text` (for `helperText`), `error`, `helpStyle` or `errorStyle`.
4. **Keep visual choices finite.** Use semantic `variant`, `tone` and `size` unions when they map to
   documented design roles. Avoid arbitrary numeric sizes, raw paint, dimensions and pixel offsets.
5. **Use controlled values consistently.** A stateful value has the controlled prop (`value`,
   `checked`, `open`, `page`) and optional initial state (`defaultValue`, `defaultChecked`,
   `defaultOpen`, `defaultPage`). Events propose changes with the smallest useful typed detail.
6. **Make accessible names explicit.** Require labels for icon-only and non-text controls. Built-in
   actions may expose localized labels only when the component owns the action.
7. **Avoid platform leakage.** Platform-only props are acceptable for real platform semantics, such
   as web form names. They must be named consistently and explained in the contract.
8. **Prefer sensible defaults to policy flags.** Escape, outside-press and focus-return behavior should
   follow the pattern. Add an override only for a documented consumer need.

## Decision checklist

| Question | Expected answer before adding or keeping an API |
| --- | --- |
| Consumer need | The docs can show the problem it solves in a real use case. |
| Alternative | Existing props, content, slots, parts, custom properties or tokens cannot solve it. |
| Naming | It follows the shared vocabulary and the same meaning in every component. |
| State | Ownership, defaults and the proposal event are defined. |
| Accessibility | Names, descriptions, roles, keyboard and focus behavior remain complete. |
| Platforms | Web and native behavior match, or the platform difference is necessary and documented. |
| Cost | Tests, Playground controls, docs, generated snippets and migration cost are justified. |

## Breaking changes

While packages are in `0.x`, cleanup may remove or rename APIs when the user approves it. Use a
`minor` changeset for these changes. Each
removal needs a contract update, platform parity, shared scenarios, drift tests, Playground and docs
updates, regenerated AI references and a changeset migration note.
