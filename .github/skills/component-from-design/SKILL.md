---
name: component-from-design
description: 'Turns a Figma URL (via Figma MCP), screenshot or image into a contract, a visual spec mapped to Cosmos tokens and a generated component.'
---

# component-from-design

Main agent: `design-system`. Read `AGENTS.md` first.

## Inputs

- Figma URL, screenshot or image
- Component name

## Steps

1. Extract anatomy, variants, sizes and states from the design (Figma MCP `get_design_context`/`get_screenshot` when a URL is given).
2. Map every color, spacing, radius, shadow and font to existing Cosmos tokens; never copy raw values.
3. If no token fits, propose one through `add-token` and justify it.
4. Follow the [component workflow](../../../docs/conventions/component-workflow.md): research
   relevant behavior, present extracted versus suggested features and ask the user about unseen
   states, interactions and platform differences. Stop for scope/design approval; a screenshot
   is not a complete behavior contract. Then ask `architect` for `define-contract`.
   Translate design layers and variant properties into the
   [component API design](../../../docs/conventions/component-api.md), not one prop per design
   knob: give each proposed prop, event, slot, part and custom property its API rationale (consumer
   need, why existing props/slots/parts/custom properties/tokens are insufficient, accessibility/
   platform impact). Map visual options to semantic `variant`/`tone` and `sm|md|lg` sizes, form
   labels and messages to the shared vocabulary, and pixel values to tokens rather than props.
5. Run `create-component` and apply the visual spec (`design-component`).

## Files

- Same as `create-component`
- `docs/design/<name>.md`

## Checklist

- [ ] No literal colors from the design
- [ ] Design states covered by contract props
- [ ] No design-only knobs in the API; each public API has an approved rationale
- [ ] Screenshot comparison noted in the PR

## Done

The checklist is complete and `npx biome ci . && npx turbo run typecheck test build` passes (or the filtered equivalent for the touched packages).
