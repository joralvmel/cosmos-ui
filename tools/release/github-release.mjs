#!/usr/bin/env node
// One GitHub Release per Cosmos UI version.
//
// Every public package shares one version (Changesets `fixed` group), so a release publishes the
// same version of all of them. Changesets' per-package GitHub Releases are disabled; this script
// creates a single release, tagged `cosmos-ui@v<version>`, with notes combined from the package
// changelogs.
//
//   node tools/release/github-release.mjs --notes   prints the notes for the current version
//   node tools/release/github-release.mjs --create  creates the release (release.yml)
//
// `--create` reads GITHUB_REPOSITORY, GITHUB_SHA and, from the Changesets step, PUBLISHED and
// PUBLISHED_PACKAGES; `gh` authenticates with GH_TOKEN. It creates nothing unless every public
// package is available on npm at the shared version and the release does not exist yet, so reruns
// and later pushes to main never duplicate it, and a release missed by a failed run is recovered.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listPackages } from './packages.mjs';

export const PRODUCT = 'cosmos-ui';
const SCOPE_PREFIX = '@joralvmel/cosmos-';
const REGISTRY = 'https://registry.npmjs.org';
const GROUP_ORDER = ['Major Changes', 'Minor Changes', 'Patch Changes'];
const EMPTY_SECTIONS = new Set(['', 'No changes in this release.']);
/** GitHub rejects release bodies longer than 125000 characters. */
export const MAX_BODY = 125_000;

export const releaseTag = version => `${PRODUCT}@v${version}`;
const shortName = name => (name.startsWith(SCOPE_PREFIX) ? name.slice(SCOPE_PREFIX.length) : name);
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The `## <version>` section of a Changesets CHANGELOG.md, without its heading, or undefined. */
export function changelogSection(changelog, version) {
  const lines = changelog.replace(/\r\n/g, '\n').split('\n');
  const heading = new RegExp(`^##\\s+${escapeRegExp(version)}\\s*$`);
  const start = lines.findIndex(line => heading.test(line));
  if (start === -1) return undefined;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex(line => /^##\s/.test(line));
  return (end === -1 ? rest : rest.slice(0, end)).join('\n').trim();
}

/**
 * Splits a changelog section into entries grouped by their `###` heading. Multi-line entries keep
 * their continuation lines. Generated "Updated dependencies" entries are dropped: every internal
 * dependency is released at the same version.
 */
export function parseEntries(section) {
  const entries = [];
  let group = 'Notes';
  let current;
  let pendingBlank = 0;
  const flush = () => {
    if (current) entries.push({ group: current.group, text: current.lines.join('\n') });
    current = undefined;
    pendingBlank = 0;
  };
  for (const line of section.split('\n')) {
    const heading = /^###\s+(.+?)\s*$/.exec(line);
    if (heading) {
      flush();
      group = heading[1];
    } else if (line.startsWith('- ')) {
      flush();
      current = { group, lines: [line] };
    } else if (line.trim() === '') {
      if (current) pendingBlank += 1;
    } else if (current && /^\s/.test(line)) {
      current.lines.push(...Array(pendingBlank).fill(''), line);
      pendingBlank = 0;
    } else {
      flush();
      current = { group, lines: [line] };
    }
  }
  flush();
  return entries.filter(entry => !/^- Updated dependencies\b/.test(entry.text));
}

/**
 * Combined release notes. `packages` holds `{ name, changelog }` for every public package;
 * identical entries are listed once with the packages they apply to.
 */
export function buildNotes({ version, packages }) {
  const byGroup = new Map();
  const unchanged = [];
  for (const { name, changelog } of [...packages].sort((a, b) => a.name.localeCompare(b.name))) {
    const section = changelogSection(changelog, version);
    if (section === undefined) throw new Error(`${name}: CHANGELOG.md has no "## ${version}"`);
    const entries = EMPTY_SECTIONS.has(section) ? [] : parseEntries(section);
    if (entries.length === 0) unchanged.push(name);
    for (const { group, text } of entries) {
      if (!byGroup.has(group)) byGroup.set(group, new Map());
      const texts = byGroup.get(group);
      if (!texts.has(text)) texts.set(text, []);
      texts.get(text).push(name);
    }
  }
  const groups = [
    ...GROUP_ORDER.filter(group => byGroup.has(group)),
    ...[...byGroup.keys()].filter(group => !GROUP_ORDER.includes(group)),
  ];
  const lines = [
    `All Cosmos UI packages are released together at version \`${version}\`. Install the packages`,
    'for your platform at the same version.',
    '',
  ];
  for (const group of groups) {
    lines.push(`## ${group}`, '');
    for (const [text, names] of byGroup.get(group)) {
      lines.push(
        text,
        '',
        `  _Packages: ${names.map(name => `\`${shortName(name)}\``).join(', ')}_`,
        ''
      );
    }
  }
  if (groups.length === 0) lines.push('No changes in this release.', '');
  lines.push('## Packages', '', '| Package | npm |', '| --- | --- |');
  for (const { name } of [...packages].sort((a, b) => a.name.localeCompare(b.name))) {
    lines.push(
      `| \`${name}\` | [${version}](https://www.npmjs.com/package/${name}/v/${version}) |`
    );
  }
  if (unchanged.length > 0) {
    lines.push(
      '',
      `Version alignment only: ${unchanged.map(name => `\`${shortName(name)}\``).join(', ')}.`
    );
  }
  const body = `${lines.join('\n')}\n`;
  if (body.length <= MAX_BODY) return body;
  const notice =
    '\n\n_Notes truncated. See the `CHANGELOG.md` of each package for the full list._\n';
  return `${body.slice(0, MAX_BODY - notice.length)}${notice}`;
}

/** The shared version of the public packages, or undefined when they differ. */
export function sharedVersion(packages) {
  const versions = new Set(packages.map(pkg => pkg.manifest.version));
  return versions.size === 1 ? [...versions][0] : undefined;
}

/** Validates the `published-packages` output of the Changesets action. */
export function checkPublished(published, packages, version) {
  const names = new Set(packages.map(pkg => pkg.manifest.name));
  const problems = [];
  if (!Array.isArray(published) || published.length === 0) {
    return ['published-packages is empty although publishing happened'];
  }
  for (const item of published) {
    if (!names.has(item?.name)) problems.push(`${item?.name}: not a public Cosmos UI package`);
    else if (item.version !== version) {
      problems.push(`${item.name}: published ${item.version}, expected ${version}`);
    }
  }
  return problems;
}

const isNotFound = error => /HTTP 404|Not Found/i.test(`${error?.stderr ?? ''}${error?.message}`);

/** Commits of the `<name>@<version>` package tags pushed by Changesets (annotated tags peeled). */
function tagCommits(gh, repo, version, names) {
  const output = gh([
    'api',
    '--paginate',
    `repos/${repo}/git/matching-refs/tags/${SCOPE_PREFIX}`,
    '--jq',
    '.[] | [.ref, .object.type, .object.sha] | @tsv',
  ]);
  const wanted = new Set(names.map(name => `refs/tags/${name}@${version}`));
  const commits = new Map();
  for (const line of output.split('\n').filter(Boolean)) {
    const [ref, type, sha] = line.split('\t');
    if (!wanted.has(ref)) continue;
    const commit =
      type === 'tag'
        ? gh(['api', `repos/${repo}/git/tags/${sha}`, '--jq', '.object.sha']).trim()
        : sha;
    commits.set(ref, commit);
  }
  return commits;
}

function releaseExists(gh, repo, tag) {
  try {
    gh(['api', `repos/${repo}/releases/tags/${encodeURIComponent(tag)}`, '--jq', '.id']);
    return true;
  } catch (error) {
    if (isNotFound(error)) return false;
    throw error;
  }
}

async function missingOnNpm(names, version, fetchVersion) {
  const missing = [];
  for (const name of names) {
    if (!(await fetchVersion(name, version))) missing.push(name);
  }
  return missing;
}

/**
 * Creates the aggregate GitHub Release when it is due. Returns `{ action, tag?, reason? }` where
 * action is "created" or "skipped"; throws when a publication just happened and cannot be
 * released consistently.
 */
export async function createAggregateRelease({
  root,
  env,
  gh,
  fetchVersion,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
  // npm can take several minutes to list freshly published versions.
  attempts = 16,
  delayMs = 30_000,
}) {
  const repo = env.GITHUB_REPOSITORY;
  if (!repo) throw new Error('GITHUB_REPOSITORY is required');
  const justPublished = env.PUBLISHED === 'true';
  const skip = reason => {
    if (justPublished) throw new Error(reason);
    return { action: 'skipped', reason };
  };
  const packages = listPackages(root);
  const names = packages.map(pkg => pkg.manifest.name).sort();
  const version = sharedVersion(packages);
  if (!version) return skip('public packages do not share one version');
  if (justPublished) {
    const problems = checkPublished(JSON.parse(env.PUBLISHED_PACKAGES || '[]'), packages, version);
    if (problems.length > 0) throw new Error(problems.join('\n'));
  }
  const tag = releaseTag(version);
  if (releaseExists(gh, repo, tag)) return { action: 'skipped', tag, reason: `${tag} exists` };

  let missing = await missingOnNpm(names, version, fetchVersion);
  for (let attempt = 1; justPublished && missing.length > 0 && attempt < attempts; attempt++) {
    await sleep(delayMs);
    missing = await missingOnNpm(missing, version, fetchVersion);
  }
  if (missing.length > 0) return skip(`not on npm at ${version}: ${missing.join(', ')}`);

  const commits = tagCommits(gh, repo, version, names);
  const targets = new Set(commits.values());
  if (targets.size > 1) throw new Error(`package tags of ${version} point to different commits`);
  const target = targets.size === 1 ? [...targets][0] : justPublished ? env.GITHUB_SHA : undefined;
  if (!target) return skip(`no package tags for ${version}`);

  const body = buildNotes({
    version,
    packages: packages.map(pkg => ({
      name: pkg.manifest.name,
      changelog: readFileSync(join(root, pkg.dir, 'CHANGELOG.md'), 'utf8'),
    })),
  });
  const prerelease = version.includes('-');
  const payload = {
    tag_name: tag,
    target_commitish: target,
    name: `${PRODUCT} v${version}`,
    body,
    draft: false,
    prerelease,
    make_latest: prerelease ? 'false' : 'true',
  };
  try {
    gh(['api', '--method', 'POST', `repos/${repo}/releases`, '--input', '-', '--jq', '.html_url'], {
      input: JSON.stringify(payload),
    });
  } catch (error) {
    // A concurrent run created it first.
    if (releaseExists(gh, repo, tag)) return { action: 'skipped', tag, reason: `${tag} exists` };
    throw error;
  }
  return { action: 'created', tag, target };
}

export async function npmHasVersion(name, version) {
  const response = await fetch(`${REGISTRY}/${name.replace('/', '%2f')}/${version}`, {
    headers: { accept: 'application/json' },
  });
  if (response.status === 404) return false;
  if (!response.ok) throw new Error(`${name}@${version}: npm registry answered ${response.status}`);
  const manifest = await response.json();
  return manifest.version === version;
}

const runGh = (args, options = {}) =>
  execFileSync('gh', args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...options });

async function main() {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  if (process.argv.includes('--notes')) {
    const packages = listPackages(root);
    const version = sharedVersion(packages);
    if (!version) throw new Error('public packages do not share one version');
    console.log(`# ${PRODUCT} v${version} (${releaseTag(version)})\n`);
    console.log(
      buildNotes({
        version,
        packages: packages.map(pkg => ({
          name: pkg.manifest.name,
          changelog: readFileSync(join(root, pkg.dir, 'CHANGELOG.md'), 'utf8'),
        })),
      })
    );
    return;
  }
  if (!process.argv.includes('--create')) {
    console.log('Usage: node tools/release/github-release.mjs --notes | --create');
    process.exitCode = 1;
    return;
  }
  const result = await createAggregateRelease({
    root,
    env: process.env,
    gh: runGh,
    fetchVersion: npmHasVersion,
  });
  if (result.action === 'created') {
    console.log(`Created GitHub Release ${result.tag} at ${result.target}.`);
  } else {
    console.log(`::notice::No GitHub Release created: ${result.reason}.`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(error => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
