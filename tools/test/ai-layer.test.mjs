import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const github = fileURLToPath(new URL('../../.github/', import.meta.url));

/** Minimal frontmatter reader: `key: value` lines between the first two `---` lines. */
export function frontmatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return undefined;
  return Object.fromEntries(
    match[1].split('\n').map(line => {
      const index = line.indexOf(':');
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    })
  );
}

const read = (...parts) => readFileSync(join(github, ...parts), 'utf8');
const agents = readdirSync(join(github, 'agents'));
const skills = readdirSync(join(github, 'skills'));
const prompts = readdirSync(join(github, 'prompts'));
const instructions = readdirSync(join(github, 'instructions'));
const workflowPath = fileURLToPath(
  new URL('../../docs/conventions/component-workflow.md', import.meta.url)
);

describe('AI layer files', () => {
  it.each(agents)('agent %s has name, description and tools', file => {
    const data = frontmatter(read('agents', file));
    expect(data?.name).toBe(file.replace('.agent.md', ''));
    expect(data?.description).toBeTruthy();
    expect(data?.tools).toMatch(/^\[.*\]$/);
  });

  describe('component workflow approval gates', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    it('does not gate stable on default optional checks or hide known defects', () => {
      const policy =
        workflow.split('### Default readiness policy')[1]?.split('### Evidence matrix')[0] ?? '';
      expect(policy).toContain('without a per-component waiver');
      expect(policy).toMatch(/\*\*Required:\*\*[\s\S]*Accessibility semantics/);
      expect(policy).toMatch(
        /\*\*Optional and non-blocking:\*\* all Android and iOS device validation/
      );
      expect(policy).toContain('manual screen-reader testing on any');
      expect(policy).toContain(
        'Do not attempt optional checks unless the user explicitly requests'
      );
      expect(policy).toContain('not verified (optional)');
      expect(policy).toMatch(/Missing optional evidence alone must not cause an `in-progress`/);
      expect(policy).toContain('Known functional or accessibility defects remain blockers');
      expect(policy).toContain('never mark an unrun check passed');
    });

    it('connects status, creation, native, audit and review entry points to the same readiness policy', () => {
      const files = [
        resolve(github, '..', 'AGENTS.md'),
        join(github, 'copilot-instructions.md'),
        ...[
          'component-status',
          'create-component',
          'create-native-component',
          'audit-a11y',
          'finish-work',
        ].map(name => join(github, 'skills', name, 'SKILL.md')),
        ...['native-expert', 'test-engineer'].map(name =>
          join(github, 'agents', `${name}.agent.md`)
        ),
      ];
      for (const file of files) {
        const link = /\]\(([^)]+component-workflow\.md)#default-readiness-policy\)/.exec(
          readFileSync(file, 'utf8')
        )?.[1];
        expect(link, file).toBeTruthy();
        expect(resolve(dirname(file), link ?? ''), file).toBe(workflowPath);
      }
      const template = read('pull_request_template.md');
      expect(template).toMatch(
        /\| Android build \/ runtime \(optional;.*\| Not verified \(optional\)/
      );
      expect(template).toMatch(/\| iOS build \/ runtime \(optional;.*\| Not verified \(optional\)/);
      expect(template).toMatch(
        /\| Manual screen readers \(optional\) \| Not verified \(optional\)/
      );
    });

    it('orders research and scope approval before implementation, then local review before delivery', () => {
      const phases = [
        '## 1. Research before decisions',
        '## 2. Scope approval gate',
        '## 3. Implement the accepted scope',
        '## 4. Validate with evidence',
        '## 5. Local commit and review gate',
        '## 6. Approved push and pull request',
      ];
      let previous = -1;
      for (const phase of phases) {
        const position = workflow.indexOf(phase);
        expect(position, phase).toBeGreaterThan(previous);
        previous = position;
      }
      expect(workflow).toMatch(/STOP for explicit user approval before generating files/);
      expect(workflow).toMatch(/STOP after the local commit\. Do not push or create a PR/);
      expect(workflow).toMatch(/previous\s+approval does not carry over to changed code/);
    });

    it('keeps finish-work local and puts the reviewed HEAD check before remote commands in open-pr', () => {
      const finish = read('skills', 'finish-work', 'SKILL.md');
      expect(finish.indexOf('**local Conventional Commit**')).toBeGreaterThan(-1);
      expect(finish.indexOf('**STOP for user validation.')).toBeGreaterThan(
        finish.indexOf('**local Conventional Commit**')
      );
      expect(finish).not.toMatch(/`(?:git push|gh pr create)\b/);
      expect(finish).toContain('**new commit**');

      const open = read('skills', 'open-pr', 'SKILL.md');
      const approval = open.indexOf('Confirm explicit user approval for the current reviewed HEAD');
      expect(approval).toBeGreaterThan(-1);
      expect(open.indexOf('git push')).toBeGreaterThan(approval);
      expect(open).toContain('git status --porcelain');
      expect(open).toContain('Reuse an existing open PR');
    });

    it('keeps component work efficient and visually consistent', () => {
      const efficient = workflow.split('## Efficient execution')[1]?.split('## 3.')[0] ?? '';
      expect(efficient).toContain('**One implementer.**');
      expect(efficient).toContain('**Validation tiers.**');
      expect(efficient).toContain('**once**');
      expect(efficient).toContain('tools/browser/smoke.mjs');
      expect(workflow).toContain('### Iteration size');
      for (const file of [
        join(github, 'skills', 'create-component', 'SKILL.md'),
        join(github, 'skills', 'modify-component', 'SKILL.md'),
        join(github, 'skills', 'design-component', 'SKILL.md'),
        join(github, 'skills', 'research-reference', 'SKILL.md'),
        join(github, 'agents', 'component-builder.agent.md'),
        join(github, 'agents', 'design-system.agent.md'),
      ]) {
        const link = /\]\(([^)]+interaction-states\.md)[)#]/.exec(readFileSync(file, 'utf8'))?.[1];
        expect(link, file).toBeTruthy();
        expect(resolve(dirname(file), link ?? ''), file).toBe(
          resolve(dirname(workflowPath), 'interaction-states.md')
        );
      }
      expect(read('skills', 'design-component', 'SKILL.md')).toMatch(/Verify visually/);
    });
    it('merges only on explicit request and then cleans up merged branches', () => {
      const open = read('skills', 'open-pr', 'SKILL.md');
      expect(open).toContain('Do not merge unless the user');
      expect(open).toContain('--match-head-commit');
      expect(open.indexOf('sync-after-merge')).toBeGreaterThan(open.indexOf('--match-head-commit'));
      const sync = read('skills', 'sync-after-merge', 'SKILL.md');
      expect(sync).toContain('Prune obsolete local branches');
      expect(sync).toContain('git push origin --delete');
      expect(sync).toMatch(/Keep branches with open PRs, no PR\s+or unpushed work/);
    });

    it('resolves workflow links from all participating skills and agents to the shared convention', () => {
      const files = [
        ...[
          'research-reference',
          'create-component',
          'modify-component',
          'define-contract',
          'design-component',
          'component-from-design',
          'create-native-component',
          'create-chart',
          'component-status',
          'add-contract-tests',
          'audit-a11y',
          'add-playground',
          'start-work',
          'commit',
          'finish-work',
          'open-pr',
        ].map(name => join(github, 'skills', name, 'SKILL.md')),
        ...[
          'researcher',
          'architect',
          'design-system',
          'component-builder',
          'chart-builder',
          'native-expert',
          'test-engineer',
          'reviewer',
          'github-ops',
        ].map(name => join(github, 'agents', `${name}.agent.md`)),
        ...['create-component', 'finish-work', 'open-pr'].map(name =>
          join(github, 'prompts', `${name}.prompt.md`)
        ),
        join(github, 'copilot-instructions.md'),
        resolve(github, '..', 'AGENTS.md'),
      ];
      for (const file of files) {
        const link = /\]\(([^)]+component-workflow\.md)\)/.exec(readFileSync(file, 'utf8'))?.[1];
        expect(link, file).toBeTruthy();
        expect(resolve(dirname(file), link ?? ''), file).toBe(workflowPath);
      }
    });

    it('gives coordinating roles delegation/questions and test roles actual browser tools', () => {
      for (const name of [
        'component-builder',
        'architect',
        'design-system',
        'chart-builder',
        'native-expert',
      ]) {
        const tools = frontmatter(read('agents', `${name}.agent.md`))?.tools ?? '';
        expect(tools, name).toContain("'agent'");
        expect(tools, name).toContain("'vscode/askQuestions'");
      }
      for (const name of ['test-engineer', 'native-expert']) {
        const tools = frontmatter(read('agents', `${name}.agent.md`))?.tools ?? '';
        expect(tools, name).toContain("'browser/openBrowserPage'");
        expect(tools, name).toContain("'browser/runPlaywrightCode'");
      }
    });
  });

  it('applies the component API design with a rationale in every API-shaping entry point', () => {
    const apiPath = resolve(github, '..', 'docs', 'conventions', 'component-api.md');
    const files = [
      ...[
        'define-contract',
        'create-component',
        'modify-component',
        'component-from-design',
      ].flatMap(name => [
        join(github, 'skills', name, 'SKILL.md'),
        join(github, 'prompts', `${name}.prompt.md`),
      ]),
      ...['architect', 'component-builder', 'design-system', 'reviewer'].map(name =>
        join(github, 'agents', `${name}.agent.md`)
      ),
    ];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      const link = /\]\(([^)]+component-api\.md)\)/.exec(text)?.[1];
      expect(link, file).toBeTruthy();
      expect(resolve(dirname(file), link ?? ''), file).toBe(apiPath);
      expect(text, file).toMatch(/rationale/);
    }

    const contract = read('skills', 'define-contract', 'SKILL.md');
    const rationale = contract.split('### API rationale')[1]?.split('### API rules')[0] ?? '';
    for (const item of ['**Consumer need:**', '**Alternative:**', '**Accessibility/platform:**']) {
      expect(rationale).toContain(item);
    }
    const rules = contract.split('### API rules')[1]?.split('### Procedure')[0] ?? '';
    for (const name of [
      'label',
      'labelHidden',
      'helperText',
      'errorText',
      'required',
      'disabled',
      'readOnly',
      'invalid',
    ]) {
      expect(rules).toContain(`\`${name}\``);
    }
    expect(rules).toContain("`'sm' | 'md' | 'lg'`");
    expect(rules).toContain('`value`/`defaultValue`');
    expect(rules).toContain('**Minimal typed events.**');
    expect(contract.indexOf('### API rules')).toBeLessThan(contract.indexOf('### Procedure'));
  });

  it('uses references one decision at a time through the existing workflows', () => {
    const skill = read('skills', 'use-reference', 'SKILL.md');
    const conventionPath = resolve(github, '..', 'docs', 'conventions', 'reference-projects.md');
    const convention = readFileSync(conventionPath, 'utf8');
    const files = [
      join(github, 'skills', 'use-reference', 'SKILL.md'),
      join(github, 'agents', 'researcher.agent.md'),
      join(github, 'agents', 'design-system.agent.md'),
      workflowPath,
      resolve(github, '..', 'AGENTS.md'),
    ];
    for (const file of files) {
      const link = /\]\(([^)]*reference-projects\.md)\)/.exec(readFileSync(file, 'utf8'))?.[1];
      expect(link, file).toBeTruthy();
      expect(resolve(dirname(file), link ?? ''), file).toBe(conventionPath);
    }
    const discovery = skill.indexOf('Establish read-only source boundaries');
    const approval = skill.indexOf('STOP for explicit user approval before generation or edits');
    const implementation = skill.indexOf('After approval, the selected skill implements');
    expect(discovery).toBeGreaterThan(-1);
    expect(approval).toBeGreaterThan(discovery);
    expect(implementation).toBeGreaterThan(approval);
    for (const name of ['add-theme', 'create-component', 'modify-component']) {
      expect(skills).toContain(name);
      expect(skill).toContain(`\`${name}\``);
    }
    expect(skill).toContain('do not map or create components in batch');
    expect(convention).toContain('`modes.light` / `modes.dark` overrides');
    expect(convention).toContain('React/Angular wrap web components; they are not React Native');
    expect(convention).toContain('Finish implementation with a verified local commit');
  });

  it('coordinates release approval, publication evidence and synchronization in order', () => {
    const skill = read('skills', 'release', 'SKILL.md');
    const steps = [
      '**Assess and prepare.**',
      '**Promote.**',
      '**Review Version Packages.**',
      '**Verify publication.**',
      '**Test as a consumer.**',
      '**Synchronize.**',
    ];
    let previous = -1;
    for (const step of steps) {
      const position = skill.indexOf(step);
      expect(position, step).toBeGreaterThan(previous);
      previous = position;
    }
    expect(skill).toContain('separate explicit approval to merge **and publish**');
    expect(skill).toContain('head or base invalidates the approval');
    expect(skill).toContain('`vscode/askQuestions`');
    expect(skill).toContain('workflow success alone does not');
    expect(skill).toContain('`origin/main` is an ancestor of `origin/develop`');
    expect(frontmatter(read('agents', 'release-manager.agent.md'))?.tools).toContain(
      "'vscode/askQuestions'"
    );
    expect(read('prompts', 'release.prompt.md')).toContain('[release](../skills/release/SKILL.md)');
  });

  it.each(skills)('skill %s has name and description and a prompt', skill => {
    const data = frontmatter(read('skills', skill, 'SKILL.md'));
    expect(data?.name).toBe(skill);
    expect(data?.description).toBeTruthy();
    expect(prompts).toContain(`${skill}.prompt.md`);
  });

  it.each(prompts)('prompt %s has name, description and agent mode', file => {
    const data = frontmatter(read('prompts', file));
    expect(data?.name).toBe(file.replace('.prompt.md', ''));
    expect(data?.description).toBeTruthy();
    expect(data?.agent).toBe('agent');
  });

  it.each(instructions)('instructions %s declare applyTo', file => {
    expect(frontmatter(read('instructions', file))?.applyTo).toMatch(/^'.+'$/);
  });

  it('agents only reference existing skills', () => {
    for (const file of agents) {
      const skillLine = /\*\*Skills:\*\* (.*)/.exec(read('agents', file))?.[1] ?? '';
      for (const [, name] of skillLine.matchAll(/`([a-z-]+)`/g)) {
        expect(skills, `${file} → ${name}`).toContain(name);
      }
    }
  });
});
