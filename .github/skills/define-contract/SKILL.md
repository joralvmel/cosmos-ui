---
name: define-contract
description: 'Creates or updates a component contract (props, events, states, slots, parts, keyboard, ARIA) and its shared scenarios in core, with the DOM/React/Angular/React Native mapping.'
---

# define-contract

Main agent: `architect`. Read `AGENTS.md` first.

## Inputs

- Component name (kebab-case)
- Behavior summary and reference pattern

## Steps

Before editing, confirm accepted scope/design under the
[component workflow](../../../docs/conventions/component-workflow.md). The main conversation must
ask research-led questions and obtain approval first; do not invent defaults or public features to
fill gaps. New components use the generated scaffold, not hand-written replacement files.

Read and apply the [component API design](../../../docs/conventions/component-api.md) rules to
every proposed, kept or changed API.

### API rationale

Give each proposed prop, event, slot, part and CSS custom property a short rationale in the scope
proposal, recorded in `docs/design/<name>.md` after approval:

- **Consumer need:** the real use case it solves.
- **Alternative:** why existing props, content/slots, parts, custom properties or tokens do not.
- **Accessibility/platform:** effect on names, roles, keyboard and focus, and on web/native parity.

Drop or defer any API without a convincing rationale; a reference library having it is not enough.

### API rules

- **Shared vocabulary.** Form-like controls use `label`, `labelHidden`, `helperText`, `errorText`,
  `required`, `disabled`, `readOnly` and `invalid` with the meaning of the convention; a nonempty
  trimmed `errorText` implies `invalid`. Never introduce synonyms (`helpText`, `error`, `hideLabel`).
- **Semantic visuals.** `size` is the enum `'sm' | 'md' | 'lg'` (default `'md'`); `variant` and
  `tone` are finite unions of documented roles. No numeric sizes, raw colors, dimensions, offsets,
  internal focus regions or rendering/positioning algorithm knobs; use parts, `--cosm-<name>-*`
  custom properties or theme tokens instead.
- **Controlled pairs.** A stateful value uses `value`/`defaultValue` (or `checked`, `open`, `page`
  with their `default*` prop), a `states` entry and one proposal event.
- **Minimal typed events.** Add an event only when consumers act on it; its detail is the smallest
  useful typed `<Name><Event>Detail`. Built-in policies follow the pattern by default.

### Procedure

1. Open or create `packages/core/src/specs/<name>.ts` with `defineContract` (the generator creates
   it for new components). Keep only the approved API; remove scaffold props it does not need.
2. Declare props with type, default, `reflect` (styling props) and `platforms` when not universal.
3. Declare events with `names: { dom, react, angular, native }` following ADR 0003 and a `<Name><Event>Detail` type.
4. Declare public `states` and their proposal events; mark cancelable requests.
5. Write slots, parts, CSS custom properties, ARIA role, APG pattern URL and keyboard map.
6. Write `<name>.scenarios.ts`: props + actions → expected events and state, with `platforms` when an action does not apply.
7. Register the contract in `contracts` in `packages/core/src/index.ts`.

## Files

- `packages/core/src/specs/<name>.ts`
- `packages/core/src/specs/<name>.scenarios.ts`
- `packages/core/src/index.ts`

## Checklist

- [ ] Every public API has an approved rationale in `docs/design/<name>.md`
- [ ] Shared vocabulary, semantic `sm|md|lg` sizes and no implementation/styling knobs
- [ ] Stateful values use controlled/default pairs with one typed proposal event
- [ ] Enum defaults belong to their values
- [ ] Event names follow the naming table
- [ ] Scenarios cover autonomous and controlled usage
- [ ] Core tests green

## Done

The checklist is complete and `npx biome ci . && npx turbo run typecheck test build` passes (or the filtered equivalent for the touched packages).
