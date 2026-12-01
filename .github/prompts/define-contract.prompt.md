---
name: define-contract
description: 'Creates or updates a component contract (props, events, states, slots, parts, keyboard, ARIA) and its shared scenarios in core, with the DOM/React/Angular/React Native mapping.'
argument-hint: 'Component name (kebab-case)'
agent: agent
---

Act as the `architect` agent ([definition](../agents/architect.agent.md)) and follow the skill
[define-contract](../skills/define-contract/SKILL.md) step by step, together with [AGENTS.md](../../AGENTS.md).

- Component name (kebab-case): ${input:arg1}
- Behavior summary and reference pattern: ${input:arg2}

Read and apply the [component API design](../../docs/conventions/component-api.md). Give every
proposed prop, event, slot, part and custom property a short API rationale (consumer need, why
existing props/slots/parts/custom properties/tokens are insufficient, accessibility/platform
impact) and keep the shared vocabulary, semantic `sm|md|lg` sizes, controlled
`value`/`defaultValue` pairs and minimal typed events. Edit the contract only after explicit
scope/design approval under the [component workflow](../../docs/conventions/component-workflow.md).
