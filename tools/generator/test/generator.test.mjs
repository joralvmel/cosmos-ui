import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { checkAnatomy } from '../../status/anatomy.mjs';
import { apply } from '../src/apply.mjs';
import { names } from '../src/names.mjs';
import { plan } from '../src/plan.mjs';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const anchored = [
  'packages/core/src/index.ts',
  'packages/core/src/catalog.ts',
  'packages/elements/src/index.ts',
  'packages/elements/package.json',
  'packages/elements/llms.md',
  'packages/react/src/index.ts',
  'packages/angular/src/index.ts',
  'packages/native/src/index.ts',
  'packages/native/llms.md',
  'packages/charts-core/src/index.ts',
  'packages/tokens/src/themes.ts',
  'apps/native-demo/src/screens.ts',
];

let sandbox;
function copyRepoFiles() {
  sandbox = mkdtempSync(join(tmpdir(), 'cosmos-generator-'));
  for (const file of anchored) cpSync(join(repo, file), join(sandbox, file));
  return sandbox;
}

afterEach(() => {
  if (sandbox) rmSync(sandbox, { recursive: true, force: true });
  sandbox = undefined;
});

describe('names', () => {
  it('derives naming variants', () => {
    expect(names('date-picker')).toEqual({
      kebab: 'date-picker',
      pascal: 'DatePicker',
      camel: 'datePicker',
      title: 'Date Picker',
      tag: 'cosm-date-picker',
    });
    expect(names('cosm-chip').kebab).toBe('chip');
  });

  it.each(['', 'DatePicker', 'date_picker', '1chip', 'chip-'])('rejects %j', input => {
    expect(() => names(input)).toThrow(/Invalid name/);
  });
});

describe('component target', () => {
  it('writes every layer and registers the component in the real anchor files', () => {
    const root = copyRepoFiles();
    const registeredComponents = source =>
      source
        .match(/COSMOS_COMPONENTS\s*=\s*\[([\s\S]*?)\] as const/)[1]
        .trim()
        .replace(/,$/, '')
        .split(',')
        .map(name => name.trim());
    const existingComponents = registeredComponents(
      readFileSync(join(root, 'packages/angular/src/index.ts'), 'utf8')
    );
    const files = apply(root, plan('component', names('date-range-picker')));
    expect(files).toEqual(
      expect.arrayContaining([
        'packages/core/src/specs/date-range-picker.ts',
        'packages/elements/src/components/date-range-picker/cosm-date-range-picker.ts',
        'packages/react/src/components/date-range-picker.ts',
        'packages/angular/src/components/date-range-picker.component.ts',
        'packages/native/src/components/date-range-picker.tsx',
        'apps/native-demo/app/date-range-picker.tsx',
        'apps/docs/src/content/docs/components/date-range-picker.mdx',
        'apps/docs/src/content/docs/es/components/date-range-picker.mdx',
        '.changeset/add-date-range-picker.md',
      ])
    );
    const core = readFileSync(join(root, 'packages/core/src/index.ts'), 'utf8');
    expect(core).toContain("'date-range-picker': dateRangePickerContract,");
    expect(core).toContain(
      "import { dateRangePickerContract } from './specs/date-range-picker.js';"
    );
    const angular = readFileSync(join(root, 'packages/angular/src/index.ts'), 'utf8');
    expect(registeredComponents(angular)).toEqual([
      ...existingComponents,
      'CosmDateRangePickerComponent',
    ]);
    const pkg = JSON.parse(readFileSync(join(root, 'packages/elements/package.json'), 'utf8'));
    expect(Object.keys(pkg.exports)).toContain('./date-range-picker');
    const screens = readFileSync(join(root, 'apps/native-demo/src/screens.ts'), 'utf8');
    expect(screens).toContain("route: '/date-range-picker'");
    const catalog = readFileSync(join(root, 'packages/core/src/catalog.ts'), 'utf8');
    expect(catalog.match(/name: 'date-range-picker'/g)).toHaveLength(1);
    expect(files).not.toContain('packages/core/src/catalog.ts');
  });

  it('adds a catalog entry for components that are not planned yet', () => {
    const root = copyRepoFiles();
    apply(root, plan('component', names('chip')));
    expect(readFileSync(join(root, 'packages/core/src/catalog.ts'), 'utf8')).toContain(
      "entry({ name: 'chip', title: 'Chip'"
    );
  });

  it('still registers Angular components in an inline array without a trailing comma', () => {
    const root = copyRepoFiles();
    const path = 'packages/angular/src/index.ts';
    writeFileSync(
      join(root, path),
      'export const COSMOS_COMPONENTS = [CosmButtonComponent, CosmIconComponent] as const;\n'
    );
    apply(
      root,
      plan('component', names('chip')).filter(operation => operation.path === path)
    );
    expect(readFileSync(join(root, path), 'utf8')).toContain(
      '[CosmButtonComponent, CosmIconComponent, CosmChipComponent] as const'
    );
  });

  it('generates files that follow the component anatomy', () => {
    const root = copyRepoFiles();
    apply(root, plan('component', names('chip')));
    expect(checkAnatomy(root, 'chip', ['web', 'react', 'angular', 'native'])).toEqual([]);
    const nativeRoot = copyRepoFiles();
    apply(nativeRoot, plan('native', names('bottom-sheet')));
    expect(checkAnatomy(nativeRoot, 'bottom-sheet', ['native'])).toEqual([]);
  });

  it('keeps the component templates stable (snapshot)', () => {
    const created = Object.fromEntries(
      plan('component', names('chip'))
        .filter(op => op.type === 'create' || op.type === 'append' || op.type === 'prepend')
        .map(op => [`${op.type} ${op.path}`, op.content])
    );
    expect(created).toMatchSnapshot();
  });

  it.each([
    ['component', 'chip'],
    ['native', 'bottom-sheet'],
  ])('scaffolds only the shared-vocabulary API (%s)', (target, name) => {
    const n = names(name);
    const operations = plan(target, n);
    const content = path => operations.find(op => op.path === path)?.content ?? '';
    const contract = content(`packages/core/src/specs/${name}.ts`);
    const props = contract.split('props: {')[1]?.split('\n  },\n')[0] ?? '';
    expect([...props.matchAll(/^ {4}(\w+): \{/gm)].map(match => match[1])).toEqual(['disabled']);
    expect(contract).toContain('events: {},');
    expect(contract).toContain('cssProperties: {},');
    expect(contract).toContain('docs/conventions/component-api.md');
    expect(contract).toContain(`docs/design/${name}.md`);
    expect(contract).toMatch(/TODO\(generator\) API:[\s\S]*Remove `disabled`/);
    expect(content(`packages/native/src/components/${name}.tsx`)).toContain(
      `${n.camel}PropNames = ['disabled'] as const`
    );
  });

  it('marks generated code with TODO(generator)', () => {
    const contents = plan('component', names('chip'))
      .filter(op => op.type === 'create' && !op.path.startsWith('.changeset'))
      .map(op => op.content);
    expect(contents.some(content => content.includes('TODO(generator)'))).toBe(true);
  });

  it('refuses to overwrite and leaves the tree untouched on failure', () => {
    const root = copyRepoFiles();
    const before = readFileSync(join(root, 'packages/core/src/index.ts'), 'utf8');
    expect(() => apply(root, plan('component', names('button')))).toThrow(/overwrite|already/);
    expect(readFileSync(join(root, 'packages/core/src/index.ts'), 'utf8')).toBe(before);
  });

  it('supports dry runs', () => {
    const root = copyRepoFiles();
    apply(root, plan('component', names('chip')), { dryRun: true });
    expect(existsSync(join(root, 'packages/core/src/specs/chip.ts'))).toBe(false);
  });
});

describe('other targets', () => {
  it.each(['existing', 'inline', 'multiline without trailing comma'])(
    'adds a theme after the existing ones (%s registry)',
    format => {
      const root = copyRepoFiles();
      const path = join(root, 'packages/tokens/src/themes.ts');
      const registry = /builtInThemes[^=]*=\s*\[([\s\S]*?)\];/;
      const registeredThemes = source =>
        source
          .match(registry)[1]
          .trim()
          .replace(/,$/, '')
          .split(',')
          .map(name => name.trim());
      const original = readFileSync(path, 'utf8');
      const existing = registeredThemes(original);
      if (format !== 'existing') {
        const entries =
          format === 'inline' ? existing.join(', ') : `\n  ${existing.join(',\n  ')}\n`;
        writeFileSync(path, original.replace(registry, `builtInThemes = [${entries}];`));
      }

      apply(root, plan('theme', names('test-palette'), { seed: 'oklch(0.6 0.14 160)' }));
      const themes = readFileSync(path, 'utf8');
      expect(themes).toContain("name: 'test-palette'");
      expect(themes).toContain("primary: 'oklch(0.6 0.14 160)'");
      expect(themes.match(/export const testPalette:/g)).toHaveLength(1);
      expect(registeredThemes(themes)).toEqual([...existing, 'testPalette']);
    }
  );

  it('adds a chart layout', () => {
    const root = copyRepoFiles();
    apply(root, plan('chart', names('sparkline')));
    expect(readFileSync(join(root, 'packages/charts-core/src/index.ts'), 'utf8')).toContain(
      "from './sparkline-layout.js'"
    );
  });

  it('adds a native-only component', () => {
    const root = copyRepoFiles();
    const files = apply(root, plan('native', names('bottom-sheet')));
    expect(files).toContain('packages/native/src/components/bottom-sheet.tsx');
    expect(files.some(file => file.startsWith('packages/elements'))).toBe(false);
    expect(files).toContain('apps/docs/src/content/docs/components/bottom-sheet.mdx');
    const contract = plan('native', names('bottom-sheet')).find(op =>
      op.path.endsWith('specs/bottom-sheet.ts')
    );
    expect(contract?.content).toContain("platforms: ['native'],");
  });

  it('rejects unknown targets', () => {
    expect(() => plan('widget', names('chip'))).toThrow(/Unknown target/);
  });
});
