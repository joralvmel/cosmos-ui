import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildNotes,
  changelogSection,
  createAggregateRelease,
  MAX_BODY,
  parseEntries,
  releaseTag,
} from '../release/github-release.mjs';

const CORE = `# @joralvmel/cosmos-core

## 0.4.0

### Minor Changes

- abc1234: Add the Badge component.
- def5678: Simplify the Icon API.

  Migration:

  - Replace \`stroke\` with \`color\`.

### Patch Changes

- Updated dependencies [abc1234]
  - @joralvmel/cosmos-tokens@0.4.0

## 0.3.0

### Minor Changes

- 0000000: Older change.
`;

const REACT = `# @joralvmel/cosmos-react

## 0.4.0

### Minor Changes

- abc1234: Add the Badge component.

### Patch Changes

- 9999999: Fix the React wrapper.
- Updated dependencies [abc1234]
  - @joralvmel/cosmos-core@0.4.0
`;

const TOKENS = `# @joralvmel/cosmos-tokens

## 0.4.0

No changes in this release.

## 0.1.0
`;

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixture(versions = {}) {
  const root = mkdtempSync(join(tmpdir(), 'cosmos-release-'));
  roots.push(root);
  const packages = { core: CORE, react: REACT, tokens: TOKENS };
  for (const [dir, changelog] of Object.entries(packages)) {
    mkdirSync(join(root, 'packages', dir), { recursive: true });
    const name = `@joralvmel/cosmos-${dir}`;
    const version = versions[dir] ?? '0.4.0';
    writeFileSync(join(root, 'packages', dir, 'package.json'), JSON.stringify({ name, version }));
    writeFileSync(join(root, 'packages', dir, 'CHANGELOG.md'), changelog);
  }
  mkdirSync(join(root, 'packages', 'private'), { recursive: true });
  writeFileSync(
    join(root, 'packages', 'private', 'package.json'),
    JSON.stringify({ name: 'private-thing', version: '9.9.9', private: true })
  );
  return root;
}

const names = ['core', 'react', 'tokens'].map(dir => `@joralvmel/cosmos-${dir}`);

/** Fake `gh`: records calls; `releases` holds the existing release tags. */
function fakeGh({ releases = new Set(), tags = names, commit = 'c0ffee', failCreate } = {}) {
  const calls = [];
  const gh = (args, options) => {
    calls.push({ args, input: options?.input });
    const path = args.find(arg => arg.startsWith('repos/'));
    if (path.includes('/releases/tags/')) {
      const tag = decodeURIComponent(path.split('/releases/tags/')[1]);
      if (releases.has(tag)) return '1\n';
      const error = new Error('Command failed');
      error.stderr = 'gh: Not Found (HTTP 404)\n';
      throw error;
    }
    if (path.includes('/git/matching-refs/')) {
      return tags
        .map((name, index) => {
          const sha = typeof commit === 'function' ? commit(index) : commit;
          return `refs/tags/${name}@0.4.0\tcommit\t${sha}`;
        })
        .concat('refs/tags/@joralvmel/cosmos-core@0.3.0\tcommit\told')
        .join('\n');
    }
    if (path.endsWith('/releases') && args.includes('POST')) {
      if (failCreate) {
        failCreate(releases);
        throw new Error('HTTP 422');
      }
      releases.add(JSON.parse(options.input).tag_name);
      return 'https://github.com/owner/name/releases/tag/x\n';
    }
    throw new Error(`unexpected gh ${args.join(' ')}`);
  };
  return { gh, calls };
}

const env = (extra = {}) => ({
  GITHUB_REPOSITORY: 'owner/name',
  GITHUB_SHA: 'headsha',
  PUBLISHED: 'true',
  PUBLISHED_PACKAGES: JSON.stringify(names.map(name => ({ name, version: '0.4.0' }))),
  ...extra,
});
const onNpm = async () => true;
const noSleep = async () => {};
const creations = calls => calls.filter(call => call.args.includes('POST'));

describe('changelog parsing', () => {
  it('extracts exactly the section of one version', () => {
    const section = changelogSection(CORE.replace(/\n/g, '\r\n'), '0.4.0');
    expect(section).toMatch(/^### Minor Changes/);
    expect(section).toContain('Replace `stroke`');
    expect(section).not.toContain('Older change');
    expect(changelogSection(CORE, '0.4')).toBeUndefined();
    expect(changelogSection(CORE, '9.9.9')).toBeUndefined();
  });

  it('groups multi-paragraph entries and drops generated dependency entries', () => {
    const entries = parseEntries(changelogSection(CORE, '0.4.0'));
    expect(entries.map(entry => entry.group)).toEqual(['Minor Changes', 'Minor Changes']);
    expect(entries[1].text).toBe(
      '- def5678: Simplify the Icon API.\n\n  Migration:\n\n  - Replace `stroke` with `color`.'
    );
  });
});

describe('combined release notes', () => {
  const packages = [
    { name: names[1], changelog: REACT },
    { name: names[0], changelog: CORE },
    { name: names[2], changelog: TOKENS },
  ];

  it('lists each change once with its packages, then every package', () => {
    const notes = buildNotes({ version: '0.4.0', packages });
    expect(notes.match(/Add the Badge component/g)).toHaveLength(1);
    expect(notes).toContain('_Packages: `core`, `react`_');
    expect(notes).toContain('- 9999999: Fix the React wrapper.\n\n  _Packages: `react`_');
    expect(notes).not.toContain('Updated dependencies');
    expect(notes.indexOf('## Minor Changes')).toBeLessThan(notes.indexOf('## Patch Changes'));
    expect(notes).toContain(
      '| `@joralvmel/cosmos-tokens` | [0.4.0](https://www.npmjs.com/package/@joralvmel/cosmos-tokens/v/0.4.0) |'
    );
    expect(notes).toContain('Version alignment only: `tokens`.');
  });

  it('fails when a package has no section for the version', () => {
    expect(() => buildNotes({ version: '0.5.0', packages })).toThrow(/cosmos-core.*0\.5\.0/);
  });

  it('stays within the GitHub body limit', () => {
    const long = `# x\n\n## 0.4.0\n\n### Minor Changes\n\n- ${'a'.repeat(MAX_BODY)}\n`;
    const notes = buildNotes({ version: '0.4.0', packages: [{ name: names[0], changelog: long }] });
    expect(notes.length).toBeLessThanOrEqual(MAX_BODY);
    expect(notes).toMatch(/Notes truncated/);
  });
});

describe('aggregate GitHub Release', () => {
  it('names the release after the product and version', () => {
    expect(releaseTag('0.4.0')).toBe('cosmos-ui@v0.4.0');
  });

  it('creates one release at the commit of the package tags after publishing', async () => {
    const { gh, calls } = fakeGh();
    const result = await createAggregateRelease({
      root: fixture(),
      env: env(),
      gh,
      fetchVersion: onNpm,
    });
    expect(result).toEqual({ action: 'created', tag: 'cosmos-ui@v0.4.0', target: 'c0ffee' });
    const [create] = creations(calls);
    const payload = JSON.parse(create.input);
    expect(create.args).toContain('repos/owner/name/releases');
    expect(payload).toMatchObject({
      tag_name: 'cosmos-ui@v0.4.0',
      target_commitish: 'c0ffee',
      name: 'cosmos-ui v0.4.0',
      draft: false,
      prerelease: false,
      make_latest: 'true',
    });
    expect(payload.body).toContain('Add the Badge component');
    expect(payload.body).not.toContain('private-thing');
  });

  it('never duplicates an existing release, also on reruns', async () => {
    const { gh, calls } = fakeGh({ releases: new Set(['cosmos-ui@v0.4.0']) });
    for (const extra of [{}, { PUBLISHED: 'false' }]) {
      const result = await createAggregateRelease({
        root: fixture(),
        env: env(extra),
        gh,
        fetchVersion: onNpm,
      });
      expect(result.action).toBe('skipped');
    }
    expect(creations(calls)).toHaveLength(0);
  });

  it('recovers a missing release on a later run without a new publication', async () => {
    const { gh, calls } = fakeGh();
    const result = await createAggregateRelease({
      root: fixture(),
      env: env({ PUBLISHED: 'false', PUBLISHED_PACKAGES: '' }),
      gh,
      fetchVersion: onNpm,
    });
    expect(result.action).toBe('created');
    expect(creations(calls)).toHaveLength(1);
  });

  it('skips without a publication when the version is not fully on npm or not shared', async () => {
    const { gh, calls } = fakeGh();
    const missing = await createAggregateRelease({
      root: fixture(),
      env: env({ PUBLISHED: 'false' }),
      gh,
      fetchVersion: async name => name !== names[2],
      sleep: () => {
        throw new Error('no retries without a publication');
      },
    });
    expect(missing).toMatchObject({ action: 'skipped' });
    expect(missing.reason).toContain('cosmos-tokens');
    const mixed = await createAggregateRelease({
      root: fixture({ tokens: '0.1.0' }),
      env: env({ PUBLISHED: 'false' }),
      gh,
      fetchVersion: onNpm,
    });
    expect(mixed.action).toBe('skipped');
    expect(creations(calls)).toHaveLength(0);
  });

  it('waits a bounded time for npm after publishing, then fails', async () => {
    const { gh, calls } = fakeGh();
    let sleeps = 0;
    await expect(
      createAggregateRelease({
        root: fixture(),
        env: env(),
        gh,
        fetchVersion: async () => false,
        sleep: async () => {
          sleeps += 1;
        },
        attempts: 3,
      })
    ).rejects.toThrow(/not on npm at 0\.4\.0/);
    expect(sleeps).toBe(2);
    expect(creations(calls)).toHaveLength(0);
  });

  it('accepts packages that appear on npm after a retry', async () => {
    const { gh } = fakeGh();
    let checks = 0;
    const result = await createAggregateRelease({
      root: fixture(),
      env: env(),
      gh,
      fetchVersion: async () => ++checks > 3,
      sleep: noSleep,
    });
    expect(result.action).toBe('created');
  });

  it('rejects inconsistent publications', async () => {
    const { gh, calls } = fakeGh();
    const wrong = JSON.stringify([{ name: names[0], version: '0.3.1' }]);
    await expect(
      createAggregateRelease({
        root: fixture(),
        env: env({ PUBLISHED_PACKAGES: wrong }),
        gh,
        fetchVersion: onNpm,
      })
    ).rejects.toThrow(/expected 0\.4\.0/);
    await expect(
      createAggregateRelease({
        root: fixture({ tokens: '0.1.0' }),
        env: env(),
        gh,
        fetchVersion: onNpm,
      })
    ).rejects.toThrow(/share one version/);
    const split = fakeGh({ commit: index => `sha${index}` });
    await expect(
      createAggregateRelease({ root: fixture(), env: env(), gh: split.gh, fetchVersion: onNpm })
    ).rejects.toThrow(/different commits/);
    expect(creations([...calls, ...split.calls])).toHaveLength(0);
  });

  it('targets the triggering commit only when the package tags are missing after publishing', async () => {
    const published = fakeGh({ tags: [] });
    const created = await createAggregateRelease({
      root: fixture(),
      env: env(),
      gh: published.gh,
      fetchVersion: onNpm,
    });
    expect(created).toMatchObject({ action: 'created', target: 'headsha' });
    const later = fakeGh({ tags: [] });
    const skipped = await createAggregateRelease({
      root: fixture(),
      env: env({ PUBLISHED: 'false' }),
      gh: later.gh,
      fetchVersion: onNpm,
    });
    expect(skipped.action).toBe('skipped');
    expect(creations(later.calls)).toHaveLength(0);
  });

  it('treats a release created concurrently as existing', async () => {
    const { gh } = fakeGh({ failCreate: releases => releases.add('cosmos-ui@v0.4.0') });
    const result = await createAggregateRelease({
      root: fixture(),
      env: env(),
      gh,
      fetchVersion: onNpm,
    });
    expect(result.action).toBe('skipped');
  });
});
