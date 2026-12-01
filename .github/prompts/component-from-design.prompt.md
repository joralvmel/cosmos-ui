---
name: component-from-design
description: 'Turns a Figma URL (via Figma MCP), screenshot or image into a contract, a visual spec mapped to Cosmos tokens and a generated component.'
argument-hint: 'Figma URL, screenshot or image'
agent: agent
---

Act as the `design-system` agent ([definition](../agents/design-system.agent.md)) and follow the skill
[component-from-design](../skills/component-from-design/SKILL.md) step by step, together with [AGENTS.md](../../AGENTS.md).

- Figma URL, screenshot or image: ${input:arg1}
- Component name: ${input:arg2}

Map the design to the [component API design](../../docs/conventions/component-api.md), not one
prop per design knob; each proposed public API needs a short rationale (consumer need, why
existing props/slots/parts/custom properties/tokens are insufficient, accessibility/platform
impact). Stop for scope/design approval under the
[component workflow](../../docs/conventions/component-workflow.md) before generation.
