import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { labels, packages } from '../github/labels.mjs';
import { buildPlan, MANUAL_STEPS, requiredChecks } from '../github/setup-repo.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const labelNames = new Set(labels.map(label => label.name));
const workflows = readdirSync(join(root, '.github/workflows')).map(file =>
  read(`.github/workflows/${file}`)
);

describe('setup-repo plan', () => {
  const plan = buildPlan({ repo: 'owner/name', existingLabels: ['type:bug'] });

  it('protects main and develop with PRs, required checks and no mandatory approval', () => {
    for (const branch of ['main', 'develop']) {
      const call = plan.find(
        item => item.path === `repos/owner/name/branches/${branch}/protection`
      );
      expect(call?.method).toBe('PUT');
      expect(call?.body.required_pull_request_reviews.required_approving_review_count).toBe(0);
      expect(call?.body.required_pull_request_reviews.require_code_owner_reviews).toBe(false);
      expect(call?.body.required_conversation_resolution).toBe(true);
      expect(call?.body.required_status_checks.contexts).toEqual(requiredChecks);
      expect(call?.body.allow_force_pushes).toBe(false);
    }
  });

  it('enables squash and merge commits, deletes merged branches and targets develop', () => {
    const repo = plan.find(item => item.path === 'repos/owner/name' && item.method === 'PATCH');
    expect(repo?.body).toMatchObject({
      allow_squash_merge: true,
      allow_merge_commit: true,
      allow_rebase_merge: false,
      delete_branch_on_merge: true,
      default_branch: 'develop',
    });
  });

  it('creates missing labels and updates existing ones', () => {
    expect(plan.find(item => item.description === 'Update label "type:bug"')?.method).toBe('PATCH');
    expect(plan.find(item => item.description === 'Create label "pkg:core"')?.method).toBe('POST');
    expect(plan.filter(item => item.description.includes('label'))).toHaveLength(labels.length);
  });

  it('documents the settings that need the GitHub UI', () => {
    expect(MANUAL_STEPS.join('\n')).toMatch(/COSMOS_BLOCKED_TERMS/);
  });

  it('requires only checks that exist as workflow job names', () => {
    for (const check of requiredChecks) {
      expect(
        workflows.some(text => text.includes(`name: ${check}`)),
        check
      ).toBe(true);
    }
  });
});

describe('release synchronization', () => {
  it('allows ancestry-preserving synchronization without relaxing PRs or checks', () => {
    const plan = buildPlan({ repo: 'owner/name' });
    const protection = plan.find(
      item => item.path === 'repos/owner/name/branches/develop/protection'
    )?.body;
    expect(protection?.required_linear_history).toBe(false);
    expect(protection?.required_status_checks).toEqual({ strict: true, contexts: requiredChecks });
    expect(protection?.required_pull_request_reviews).toBeDefined();
    expect(protection?.allow_force_pushes).toBe(false);
    expect(protection?.allow_deletions).toBe(false);
  });

  it('runs the changeset job on release PRs while exempting consumed changesets from status', () => {
    const workflow = read('.github/workflows/ci.yml');
    const job = workflow.split('\n  changeset:\n')[1]?.split('\n  dependency-review:')[0];
    const condition = workflow.split('- name: Check changesets')[1]?.split('run:')[0];
    expect(job).toContain("if: github.event_name == 'pull_request'");
    expect(job).not.toContain("github.head_ref != 'changeset-release/main'");
    expect(condition?.replace(/\s+/g, ' ').trim()).toBe(
      "if: >- !(github.head_ref == 'changeset-release/main' && github.base_ref == 'main' && github.event.pull_request.head.repo.full_name == github.repository) && !(github.head_ref == 'main' && github.base_ref == 'develop' && github.event.pull_request.head.repo.full_name == github.repository) && github.event.pull_request.user.login != 'dependabot[bot]'"
    );
    expect(workflow).toContain('run: npx changeset status --since=origin/');
  });

  it('runs commit hygiene checks on same-repository Changesets release PRs', () => {
    const workflow = read('.github/workflows/commit-hygiene.yml');
    const job = workflow.split('\n  hygiene:\n')[1]?.split('\n    runs-on:')[0];
    expect(job).toContain("github.actor != 'dependabot[bot]'");
    expect(job).toContain('github.event.pull_request.head.repo.full_name == github.repository');
    expect(job).not.toContain("github.head_ref != 'changeset-release/main'");
  });
});

describe('dependency automation', () => {
  const ci = read('.github/workflows/ci.yml');

  it('classifies Dependabot pull requests and checks runtime updates before a release', () => {
    expect(ci).toContain('node tools/deps/dependency-changes.mjs pr --base "origin/$BASE_REF"');
    expect(ci).toContain("if: github.base_ref == 'main' && github.head_ref == 'develop'");
    expect(ci).toContain('uses: actions/dependency-review-action@v5');
  });

  it('auto-merges only Dependabot pull requests, opt-in and without installing', () => {
    const workflow = read('.github/workflows/dependabot-automerge.yml');
    expect(workflow).toContain("vars.COSMOS_DEPENDABOT_AUTOMERGE == 'true'");
    expect(workflow).toContain("github.event.pull_request.user.login == 'dependabot[bot]'");
    expect(workflow).toContain("github.actor == 'dependabot[bot]'");
    expect(workflow).not.toMatch(/npm (ci|install)/);
    expect(MANUAL_STEPS.join('\n')).toContain('COSMOS_DEPENDABOT_AUTOMERGE');
  });

  it('reports vulnerabilities and outdated dependencies into labelled issues', () => {
    for (const [file, label] of [
      ['security-audit.yml', 'security'],
      ['dependency-report.yml', 'dependencies'],
    ]) {
      const workflow = read(`.github/workflows/${file}`);
      expect(workflow, file).toContain('schedule:');
      expect(workflow, file).toContain('node tools/github/upsert-issue.mjs');
      expect(workflow, file).toContain(`--label ${label}`);
      expect(labelNames).toContain(label);
    }
  });
});

describe('labels', () => {
  it('has one label per package directory', () => {
    const dirs = readdirSync(join(root, 'packages'), { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort();
    expect([...packages].sort()).toEqual(dirs);
  });

  describe('release workflow', () => {
    it('uses the Changesets v2 input names for versioning and publishing', () => {
      const workflow = read('.github/workflows/release.yml');
      const step = workflow.split('uses: changesets/action@v2')[1]?.split('\n        env:')[0];
      expect(step).toBeDefined();
      expect(step).toContain('version-script: npm run version-packages');
      expect(step).toContain('publish-script: npm run release');
      expect(step).toContain('pr-title: "chore: version packages"');
      expect(step).toContain('commit-message: "chore: version packages"');
      expect(step).toContain('create-github-releases: false');
      expect(step).toContain('push-git-tags: true');
      expect(step).not.toMatch(/^\s+(version|publish|title|commit|createGithubReleases):/m);
    });

    it('creates one GitHub Release per version after publishing, with minimal permissions', () => {
      const workflow = read('.github/workflows/release.yml');
      const expression = inner => `\${{ ${inner} }}`;
      const release = workflow.split('\n  release:\n')[1]?.split('\n  github-release:\n')[0];
      expect(release).toContain('id: changesets');
      expect(release).toContain(
        `published-packages: ${expression('steps.changesets.outputs.published-packages')}`
      );
      const job = workflow.split('\n  github-release:\n')[1]?.split('\n  snapshot:\n')[0];
      expect(job).toBeDefined();
      expect(job).toContain('needs: release');
      expect(job).toMatch(/permissions:\n\s+contents: write\n\s+steps:/);
      expect(job).not.toMatch(/id-token|pull-requests|environment:|secrets\./);
      expect(job).toContain('persist-credentials: false');
      expect(job).toContain('run: node tools/release/github-release.mjs --create');
      expect(job).toContain(`PUBLISHED: ${expression('needs.release.outputs.published')}`);
      expect(job).toContain(
        `PUBLISHED_PACKAGES: ${expression('needs.release.outputs.published-packages')}`
      );
      for (const line of job.split('\n').filter(line => line.includes('run:'))) {
        expect(line).not.toContain(expression('').slice(0, 3));
      }
    });
  });

  it('only uses known labels in the labeler, issue templates and Dependabot', () => {
    const used = [
      ...read('.github/labeler.yml').matchAll(/^'([^']+)':$/gm),
      ...read('.github/ISSUE_TEMPLATE/bug_report.yml').matchAll(/'([a-z]+:[a-z]+)'/g),
      ...read('.github/ISSUE_TEMPLATE/component_request.yml').matchAll(/'([a-z]+:[a-z]+)'/g),
    ].map(match => match[1]);
    const dependabot = [...read('.github/dependabot.yml').matchAll(/labels: \[(.*)\]/g)].flatMap(
      match => match[1].split(',').map(item => item.trim().replace(/^['"]|['"]$/g, ''))
    );
    for (const name of [...used, ...dependabot]) expect(labelNames, name).toContain(name);
  });
});
