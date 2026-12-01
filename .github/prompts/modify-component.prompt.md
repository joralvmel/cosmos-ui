---
name: modify-component
description: 'Changes the API or behavior of an existing component while keeping parity and the anatomy: contract → Lit → wrappers → React Native → scenarios → docs → llms.md → changeset.'
argument-hint: 'Component name'
agent: agent
---

Act as the `component-builder` agent ([definition](../agents/component-builder.agent.md)) and follow the skill
[modify-component](../skills/modify-component/SKILL.md) step by step, together with [AGENTS.md](../../AGENTS.md).

- Component name: ${input:arg1}
- Change requested: ${input:arg2}

Apply the [component API design](../../docs/conventions/component-api.md) to every added, renamed or
kept API, each with a short rationale (consumer need, why existing props/slots/parts/custom
properties/tokens are insufficient, accessibility/platform impact). Get explicit approval under the
[component workflow](../../docs/conventions/component-workflow.md) before contract edits, then
create a local commit and wait for user validation before any push/PR.
