---
name: modify-component
description: 'Changes the API or behavior of an existing component while keeping parity and the anatomy: contract → Lit → wrappers → React Native → scenarios → docs → llms.md → changeset.'
---

# modify-component

Main agent: `component-builder`. Read `AGENTS.md` first.

## Inputs

- Component name
- Change requested
- Optional: a reference (another project's component, screenshot or link) for the behavior or
  style to imitate; follow `use-reference` (component mode). The Cosmos contract still decides.

## Steps

1. Run `component-status` for the component and for any component it will use; start a branch with `start-work`.
2. Follow the [component workflow](../../../docs/conventions/component-workflow.md): research new
   behavior, explain recommendations and get explicit user approval of API/design scope before
   contract edits. An exact fix within the accepted contract can reuse existing decisions.
   Apply the [component API design](../../../docs/conventions/component-api.md) rules and the API
   rationale and rules of `define-contract` to every added, renamed or kept API: consumer need,
   why existing props/slots/parts/custom properties/tokens are insufficient, and accessibility/
   platform impact. Prefer shared vocabulary, semantic `sm|md|lg` sizes, controlled
   `value`/`defaultValue` pairs and minimal typed events; never add implementation or styling knobs.
   Record the approved rationale in `docs/design/<name>.md`.
   Split a request with several features into iterations (see "Iteration size" in the workflow)
   and call out changes to shared components. Work under
   [efficient execution](../../../docs/conventions/component-workflow.md#efficient-execution)
   and keep the [interaction states](../../../docs/conventions/interaction-states.md) of the
   reference component.
   Update the contract and scenarios first; decide the semver impact with `architect`.
3. Update the Web Component (respecting the section order of the anatomy), then React events/props, Angular inputs/outputs and the native component.
4. Update or add tests: new behavior as shared scenarios once, plus only platform-specific cases;
   drift tests must pass without exceptions. Run focused package tests while working.
5. Update docs pages (EN + ES), the Playground if new props need controls, and `llms.md`.
6. Add a changeset for every touched package (`minor` with migration notes when breaking in `0.x`).
7. Finish once with the structure test (`tools/test/structure.test.mjs`), `npx biome ci . && npx turbo run typecheck test build`
   and the visual verification of the changed states.
8. Report affected browser/wrapper/native checks and unavailable environments. Run `finish-work`
   for a new local commit, then stop for validation; no push or PR update until the user accepts
   that HEAD. Repeat the commit-and-pause cycle for further revisions, without amending by default.

## Files

- Contract, implementations, tests and docs of the component (anatomy paths)

## Checklist

- [ ] Parity on every platform
- [ ] API changes follow `component-api.md`, each with an approved rationale
- [ ] Structure test green
- [ ] Breaking changes documented
- [ ] Changeset

## Done

The checklist is complete and `npx biome ci . && npx turbo run typecheck test build` passes (or the filtered equivalent for the touched packages).
