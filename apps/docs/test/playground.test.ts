// @vitest-environment happy-dom
import {
  badgeContract,
  buttonContract,
  checkboxContract,
  comboboxContract,
  comboboxItemExamples,
  comboboxValueExamples,
  datePickerContract,
  dialogContract,
  generateSnippets,
  iconButtonContract,
  iconContract,
  listboxContract,
  listboxItemExamples,
  listboxValueExamples,
  paginationContract,
  popoverContract,
  radioGroupContract,
  radioGroupOptionsExamples,
  radioGroupValueExamples,
  selectContract,
  selectItemExamples,
  selectValueExamples,
  switchContract,
  textareaContract,
  textFieldContract,
} from '@joralvmel/cosmos-core';
import type { CosmBadge } from '@joralvmel/cosmos-elements/badge';
import type { CosmButton } from '@joralvmel/cosmos-elements/button';
import type { CosmCheckbox } from '@joralvmel/cosmos-elements/checkbox';
import type { CosmCombobox } from '@joralvmel/cosmos-elements/combobox';
import type { CosmDatePicker } from '@joralvmel/cosmos-elements/date-picker';
import type { CosmPagination } from '@joralvmel/cosmos-elements/pagination';
import type { CosmSelect } from '@joralvmel/cosmos-elements/select';
import type { CosmSwitch } from '@joralvmel/cosmos-elements/switch';
import type { CosmTextField } from '@joralvmel/cosmos-elements/text-field';
import type { CosmTextarea } from '@joralvmel/cosmos-elements/textarea';
import { iconCatalog, searchIconCatalog } from '@joralvmel/cosmos-icons';
import { heart } from '@joralvmel/cosmos-icons/heart';
import { house } from '@joralvmel/cosmos-icons/house';
import { search } from '@joralvmel/cosmos-icons/search';
import { star } from '@joralvmel/cosmos-icons/star';
import '@joralvmel/cosmos-elements/button';
import '@joralvmel/cosmos-elements/badge';
import '@joralvmel/cosmos-elements/checkbox';
import '@joralvmel/cosmos-elements/date-picker';
import '@joralvmel/cosmos-elements/combobox';
import '@joralvmel/cosmos-elements/dialog';
import '@joralvmel/cosmos-elements/text-field';
import '@joralvmel/cosmos-elements/icon-button';
import '@joralvmel/cosmos-elements/listbox';
import '@joralvmel/cosmos-elements/popover';
import '@joralvmel/cosmos-elements/radio-group';
import '@joralvmel/cosmos-elements/select';
import '@joralvmel/cosmos-elements/pagination';
import '@joralvmel/cosmos-elements/text-field';
import '@joralvmel/cosmos-elements/textarea';
import '@joralvmel/cosmos-elements/switch';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initPlayground,
  isPortablePaint,
  type PlaygroundLabels,
  SITE_THEME_KEY,
  TAB_STORAGE_KEY,
} from '../src/lib/playground';
import { SELECT_NONE_VALUE } from '../src/lib/select-control';
import { applySiteTheme } from '../src/lib/theme';

const labels: PlaygroundLabels = {
  controls: 'Controls',
  code: 'Code',
  copy: 'Copy code',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  theme: 'Theme',
  mode: 'Mode',
  followSite: 'Site',
  light: 'Light',
  dark: 'Dark',
  nativeDemo: 'Native demo',
  switchLabel: 'Enable notifications',
  datePickerLabel: 'Appointment date',
  textareaLabel: 'Message',
  textareaInvalid:
    'Use a non-empty label, positive row count and nonnegative whole maximum length.',
  tabs: { html: 'HTML', react: 'React', angular: 'Angular', native: 'React Native' },
  textFieldDefaults: {
    label: 'Email address',
    clearLabel: 'Clear text',
    revealPasswordLabel: 'Show password',
    hidePasswordLabel: 'Hide password',
  },
};

function mount(options: { storage?: Map<string, string>; nativeDemoUrl?: string } = {}) {
  const root = document.createElement('div');
  root.innerHTML =
    '<div data-cosm-preview data-theme="cosmos" data-mode="light"><cosm-button data-playground-target>Save</cosm-button></div>';
  document.body.append(root);
  const store = options.storage ?? new Map<string, string>();
  const writeText = vi.fn(async () => {});
  const controller = initPlayground(root, {
    contract: buttonContract,
    content: 'Save',
    labels,
    themes: [
      { name: 'cosmos', label: 'Cosmos' },
      { name: 'nebula', label: 'Nebula' },
    ],
    nativeDemoUrl: options.nativeDemoUrl,
    storage: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
    clipboard: { writeText },
  });
  const target = root.querySelector('cosm-button') as unknown as HTMLElement &
    Record<string, unknown>;
  return { root, controller, store, writeText, target };
}

it('initializes pagination, rejects invalid totals/templates and remounts initial-only state', async () => {
  const root = document.createElement('div');
  const target = document.createElement('cosm-pagination');
  target.dataset.playgroundTarget = '';
  root.append(target);
  document.body.append(root);
  try {
    const controller = initPlayground(root, {
      contract: paginationContract,
      labels,
      themes: [],
      content: '',
    });
    await target.updateComplete;
    expect(target.totalPages).toBe(20);
    expect(target.label).toBe('Results');
    controller.set('totalPages', -1);
    expect(target.totalPages).toBe(20);
    expect(root.querySelector('[role="status"]')?.textContent).not.toBe('');
    controller.set('summaryLabel', 'Missing placeholders');
    expect(target.summaryLabel).toBe('Page {page} of {total}');
    controller.set('defaultPage', 5);
    const replacement = root.querySelector<CosmPagination>('cosm-pagination');
    await replacement?.updateComplete;
    expect(replacement).not.toBe(target);
    expect(replacement?.page).toBe(5);
  } finally {
    root.remove();
  }
});

const tabs = (root: HTMLElement) => [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
const visibleCode = (root: HTMLElement) =>
  root.querySelector('[role="tabpanel"]:not([hidden]) code')?.textContent ?? '';

async function editTextField(field: CosmTextField, value: string) {
  await field.updateComplete;
  const input = field.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]');
  if (!input) throw new Error('Missing text field input');
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

async function activateSwitch(control: CosmSwitch) {
  await control.updateComplete;
  const input = control.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]');
  if (!input) throw new Error('Missing Switch input');
  input.click();
  await control.updateComplete;
}

function proposeSelect(control: CosmSelect, value: string | null) {
  control.dispatchEvent(
    new CustomEvent('cosm-change', { detail: { value }, bubbles: true, composed: true })
  );
}

async function setCheckbox(control: CosmCheckbox, checked: boolean) {
  await control.updateComplete;
  const input = control.shadowRoot?.querySelector<HTMLInputElement>('[part="input"]');
  if (!input) throw new Error('Missing checkbox input');
  input.checked = checked;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await control.updateComplete;
}

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
});
afterEach(() => {
  document.body.replaceChildren();
});

describe('Playground', () => {
  it('runs the generated HTML Dialog example in autonomous and controlled modes', async () => {
    for (const open of [undefined, false]) {
      const source = generateSnippets(dialogContract, { open }, 'Details').html;
      if (!source) throw new Error('Missing HTML example');
      const script = /<script type="module">([\s\S]*)<\/script>/.exec(source)?.[1];
      if (!script) throw new Error('Missing HTML example script');
      const markup = source.slice(0, source.indexOf('<script'));
      const container = document.createElement('div');
      container.innerHTML = markup;
      document.body.append(container);
      const run = new Function('document', 'console', script.replace(/^\s*import .*;$/gm, ''));
      run(document, { log: vi.fn() });
      const dialog = container.querySelector('cosm-dialog');
      const opener = container.querySelector<HTMLElementTagNameMap['cosm-button']>('#open-dialog');
      const action = container.querySelector<HTMLElementTagNameMap['cosm-button']>('#done');
      if (!dialog || !opener || !action) throw new Error('Missing generated Dialog controls');
      await dialog.updateComplete;
      await Promise.all([opener.updateComplete, action.updateComplete]);
      opener.click();
      await dialog.updateComplete;
      expect(dialog.open).toBe(true);
      action.click();
      await dialog.updateComplete;
      expect(dialog.open).toBe(false);
      container.remove();
    }
  });

  it('exercises Dialog ownership, cancellation, focus targets and remounts', async () => {
    const root = document.createElement('div');
    const opener = document.createElement('cosm-button');
    opener.dataset.dialogOpen = '';
    const dialog = document.createElement('cosm-dialog');
    dialog.dataset.playgroundTarget = '';
    const title = document.createElement('span');
    title.slot = 'title';
    title.textContent = 'Review';
    const body = document.createElement('p');
    body.dataset.dialogBody = '';
    body.textContent = 'Details';
    const initial = document.createElement('cosm-button');
    initial.dataset.dialogInitial = '';
    const action = document.createElement('cosm-button');
    action.slot = 'actions';
    action.dataset.dialogAction = '';
    dialog.append(title, body, initial, action);
    root.append(opener, dialog);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: dialogContract,
      content: 'Details',
      labels,
      themes: [],
    });
    await dialog.updateComplete;
    await Promise.all([opener.updateComplete, initial.updateComplete, action.updateComplete]);
    expect(dialog.initialFocusTarget).toBe(initial);
    expect(dialog.returnFocusTarget).toBe(opener);
    expect(root.querySelector('[data-prop="initialFocusTarget"]')).toBeNull();
    opener.click();
    await dialog.updateComplete;
    expect(dialog.open).toBe(true);
    const veto = root.querySelector<CosmCheckbox>('[data-dialog-veto]');
    if (!veto) throw new Error('Missing veto control');
    await setCheckbox(veto, true);
    action.click();
    await dialog.updateComplete;
    expect(dialog.open).toBe(true);
    expect(root.querySelector('[data-dialog-proposal]')?.textContent).toContain('action');
    const allowClose = root.querySelector<HTMLElementTagNameMap['cosm-button']>(
      '[data-dialog-allow-close]'
    );
    if (!allowClose) throw new Error('Missing allow-close action');
    await allowClose.updateComplete;
    expect(allowClose.hidden).toBe(false);
    allowClose.click();
    expect(veto.checked).toBe(false);
    action.click();
    await dialog.updateComplete;
    expect(dialog.open).toBe(false);
    controller.set('open', false);
    controller.set('presentation', 'fullscreen');
    controller.set('size', 'lg');
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      const code = controller.code(platform);
      expect(code).toContain('fullscreen');
      expect(code).toContain('lg');
      expect(code).not.toMatch(/movable|max-?width|full-?width/i);
      expect(code).toContain('requestOpen()');
      expect(code).toContain('requestClose()');
    }
    expect(controller.code('html')).toContain('slot="title"');
    expect(controller.code('native')).toContain('title="Review details"');
    opener.click();
    await dialog.updateComplete;
    expect(dialog.open).toBe(true);
    expect(controller.values.open).toBe(true);
    expect(root.querySelector<CosmSelect>('[data-prop="open"]')?.value).toBe('true');
    action.click();
    await dialog.updateComplete;
    expect(dialog.open).toBe(false);
    controller.set('open', undefined);
    controller.set('defaultOpen', true);
    const replacement = root.querySelector('cosm-dialog');
    if (!replacement) throw new Error('Missing remounted dialog');
    await replacement.updateComplete;
    expect(replacement).not.toBe(dialog);
    expect(replacement.open).toBe(true);
    expect(replacement.returnFocusTarget).toBe(opener);
    expect(replacement.initialFocusTarget).toBe(initial);
    controller.set('closeLabel', ' ');
    expect(replacement.closeLabel).toBe('Close');
    const long = root.querySelector<CosmCheckbox>('[data-dialog-long]');
    if (!long) throw new Error('Missing long-content control');
    await setCheckbox(long, true);
    expect(body.textContent?.length).toBeGreaterThan(100);
  });

  it('exercises Dialog sizing and composed examples', async () => {
    const root = document.createElement('div');
    root.innerHTML = `<cosm-button data-dialog-open>Abrir</cosm-button>
      <cosm-dialog data-playground-target>
        <span slot="title">Título</span><span slot="description">Descripción</span>
        <p data-dialog-body>Detalles</p><cosm-button data-dialog-initial>Foco</cosm-button>
        <cosm-button slot="actions" data-dialog-action type="button">Listo</cosm-button>
      </cosm-dialog>`;
    document.body.append(root);
    const target = root.querySelector('cosm-dialog');
    const opener = root.querySelector<HTMLElementTagNameMap['cosm-button']>('[data-dialog-open]');
    if (!target || !opener) throw new Error('Missing Dialog preview');
    const controller = initPlayground(root, {
      contract: dialogContract,
      content: 'Detalles',
      labels: {
        ...labels,
        dialogTitle: 'Título',
        dialogFormTitle: 'Editar datos',
        dialogFormField: 'Nombre visible',
        dialogFormAction: 'Guardar',
        dialogConfirmationTitle: 'Confirmar cambio',
        dialogConfirmationAction: 'Confirmar',
        dialogCancel: 'Cancelar',
      },
      themes: [],
    });
    await target.updateComplete;
    await opener.updateComplete;
    expect(root.querySelector('[data-prop="maxWidth"], [data-prop="fullWidth"]')).toBeNull();
    expect(root.querySelector('[data-prop^="move"], [data-prop="movable"]')).toBeNull();
    controller.set('size', 'lg');
    controller.set('responsiveFullscreen', true);
    await target.updateComplete;
    expect(target.size).toBe('lg');
    expect(target.responsiveFullscreen).toBe(true);
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).toContain('lg');
      expect(controller.code(platform)).not.toMatch(
        /movable|move(?:Controls|Up|Down|Left|Right|Center)Label|max-?width|full-?width/i
      );
    }

    const sample = root.querySelector<CosmSelect>('[data-dialog-sample]');
    if (!sample) throw new Error('Missing example selector');
    proposeSelect(sample, 'form');
    const form = target.querySelector<HTMLFormElement>('[data-dialog-form]');
    const field =
      target.querySelector<HTMLElementTagNameMap['cosm-text-field']>('[data-dialog-field]');
    const action = target.querySelector<HTMLElementTagNameMap['cosm-button']>(
      '[data-dialog-action]:not([data-dialog-cancel])'
    );
    if (!form || !field || !action) throw new Error('Missing form controls');
    await field.updateComplete;
    await action.updateComplete;
    expect(form.hidden).toBe(false);
    expect(field.required).toBe(true);
    expect(field.label).toBe('Nombre visible');
    expect(field.name).toBe('displayName');
    expect(target.initialFocusTarget).toBe(field);
    expect(target.querySelector('[slot="title"]')?.textContent).toBe('Editar datos');
    expect(action.textContent).toBe('Guardar');
    opener.click();
    await target.updateComplete;
    field.value = 'Alex';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await target.updateComplete;
    expect(target.open).toBe(false);

    proposeSelect(sample, 'confirmation');
    expect(form.hidden).toBe(true);
    expect(target.querySelector('[slot="title"]')?.textContent).toBe('Confirmar cambio');
    expect(action.textContent).toBe('Confirmar');
    const cancel =
      target.querySelector<HTMLElementTagNameMap['cosm-button']>('[data-dialog-cancel]');
    if (!cancel) throw new Error('Missing cancel action');
    await cancel.updateComplete;
    expect(cancel.hidden).toBe(false);
    opener.click();
    await target.updateComplete;
    cancel.click();
    await target.updateComplete;
    expect(target.open).toBe(false);

    proposeSelect(sample, 'basic');
    expect(cancel.hidden).toBe(true);
    expect(target.querySelector('[slot="title"]')?.textContent).toBe('Título');
  });

  it('initializes Textarea with a required localized label and validates rows and lengths', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-textarea') as CosmTextarea;
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: textareaContract,
      content: 'must not become child content',
      labels: {
        ...labels,
        textareaLabel: 'Mensaje',
        textareaInvalid: 'Etiqueta o filas no válidas.',
      },
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });

    await target.updateComplete;
    expect(target.label).toBe('Mensaje');
    expect(target.childNodes).toHaveLength(0);
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).toContain('Mensaje');
    }

    const label = root.querySelector<CosmTextField>('[data-prop="label"]');
    if (!label) throw new Error('Missing Textarea label control');
    await editTextField(label, '');
    expect(target.label).toBe('Mensaje');
    expect(root.querySelector('[role="status"]')?.textContent).toContain(
      'Etiqueta o filas no válidas.'
    );

    controller.set('rows', 0);
    expect(target.rows).toBe(4);
    controller.set('maxLength', -1);
    expect(target.maxLength).toBeUndefined();
  });

  it('starts optional icon references empty, supports selection and clears them across four snippets', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-badge') as CosmBadge;
    target.dataset.playgroundTarget = '';
    target.textContent = 'Badge';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: badgeContract,
      content: 'Badge',
      labels,
      themes: [],
      referenceValues: { IconDefinition: { heart, house, search, star } },
      storage: { getItem: () => null, setItem: () => {} },
    });

    await target.updateComplete;
    const control = root.querySelector<CosmSelect>('[data-prop="startIcon"]');
    if (!control) throw new Error('Missing Badge startIcon control');
    expect(control.placeholder).toBe('None');
    expect(control.items.every(item => item.value !== '')).toBe(true);
    expect(target.startIcon).toBeUndefined();
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).not.toContain('cosmos-icons/');
      expect(controller.code(platform)).not.toContain('startIcon');
      expect(controller.code(platform)).toContain('>Badge</');
    }

    proposeSelect(control, 'heart');
    await target.updateComplete;
    expect(target.startIcon).toBe(heart);
    for (const [platform, expected] of [
      ['html', 'element.startIcon = heart;'],
      ['react', 'startIcon={heart}'],
      ['angular', '[startIcon]="heart"'],
      ['native', 'startIcon={heart}'],
    ] as const) {
      controller.select(platform);
      expect(controller.code()).toContain(expected);
      expect(controller.code()).toContain('@joralvmel/cosmos-icons/heart');
    }
    expect(controller.code('native')).not.toContain('<Text>Badge</Text>');

    proposeSelect(control, SELECT_NONE_VALUE);
    await target.updateComplete;
    expect(controller.values.startIcon).toBeUndefined();
    expect(target.startIcon).toBeUndefined();
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).not.toContain('startIcon');
      expect(controller.code(platform)).not.toContain('cosmos-icons/');
    }
  });

  it('initializes Switch with a required label and no child content on every platform', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-switch');
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: switchContract,
      content: 'must not become child content',
      labels: { ...labels, switchLabel: 'Activar notificaciones' },
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });

    await target.updateComplete;
    expect(target.label).toBe('Activar notificaciones');
    expect(target.childNodes).toHaveLength(0);
    expect(root.querySelector<HTMLInputElement>('[data-prop="label"]')?.value).toBe(
      'Activar notificaciones'
    );
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).toContain('Activar notificaciones');
    }

    controller.set('size', 'lg');
    controller.set('checked', false);
    expect(controller.code('html')).toContain('size="lg"');
    expect(controller.code('react')).toContain('size="lg"');
    expect(controller.code('angular')).toContain('size="lg"');
    expect(controller.code('native')).not.toMatch(/\b(?:size|name|value)=/);
    expect(controller.code('native')).toContain('checked={false}');
    const invalid = root.querySelector<CosmSwitch>('cosm-switch[data-prop="invalid"]');
    if (!invalid) throw new Error('Missing Switch invalid control');
    await activateSwitch(invalid);
    await target.updateComplete;
    expect(target.invalid).toBe(true);
    expect(target.shadowRoot?.querySelector('input')?.getAttribute('aria-invalid')).toBe('true');
    expect(controller.code('html')).toContain(' invalid');
    expect(controller.code('native')).toContain('invalid');
    expect(invalid.invalid).toBe(false);
    const disabled = root.querySelector<CosmSwitch>('cosm-switch[data-prop="disabled"]');
    if (!disabled) throw new Error('Missing disabled control');
    await activateSwitch(disabled);
    await target.updateComplete;
    expect(target.disabled).toBe(true);
    expect(disabled.disabled).toBe(false);
    await activateSwitch(disabled);
    await target.updateComplete;
    expect(target.disabled).toBe(false);
    const size = root.querySelector<CosmSelect>('cosm-select[data-prop="size"]');
    if (!size) throw new Error('Missing Switch size select');
    expect(size.items.map(item => item.value)).toEqual(['sm', 'md', 'lg']);
    proposeSelect(size, 'sm');
    await target.updateComplete;
    expect(target.size).toBe('sm');
    expect(controller.code('react')).toContain('size="sm"');
    for (const invalid of [0, 27, Number.POSITIVE_INFINITY, 'wide']) {
      controller.set('size', invalid);
      expect(target.size).toBe('sm');
      expect(root.textContent).toContain('non-empty label and a semantic size');
    }
    controller.set('label', '');
    expect(target.label).toBe('Activar notificaciones');
    controller.set('size', 'lg');
    await target.updateComplete;
    expect(target.size).toBe('lg');
    expect(root.textContent).not.toContain('non-empty label and a semantic size');
  });

  it('initializes the checkbox with a localized accessible label in the preview and snippets', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-checkbox');
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: checkboxContract,
      content: '',
      labels: { ...labels, checkboxLabel: 'Acepto los términos' },
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });

    await target.updateComplete;
    expect(target.label).toBe('Acepto los términos');
    expect(root.querySelector<HTMLInputElement>('[data-prop="label"]')?.value).toBe(
      'Acepto los términos'
    );
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).toContain('Acepto los términos');
    }

    controller.set('checked', true);
    await target.updateComplete;
    expect(target.checked).toBe(true);
    expect(controller.code('html')).toContain('label="Acepto los términos"');
  });

  it('initializes Date Picker with a localized required label and no child content', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-date-picker');
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: datePickerContract,
      content: 'must not become child content',
      labels: { ...labels, datePickerLabel: 'Fecha de la cita' },
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });

    await target.updateComplete;
    expect(target.label).toBe('Fecha de la cita');
    expect(target.childNodes).toHaveLength(0);
    expect(root.querySelector<HTMLInputElement>('[data-prop="label"]')?.value).toBe(
      'Fecha de la cita'
    );
    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).toContain('Fecha de la cita');
    }

    controller.set('value', '2024-06-15');
    expect((target as CosmDatePicker & { valueControlled: boolean }).valueControlled).toBe(true);
    expect(controller.code('html')).toContain('element.value = "2024-06-15";');
  });

  it('uses Date Picker controls for bounds and validates them without nested playgrounds', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-date-picker');
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: datePickerContract,
      content: '',
      labels,
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });
    const bounds = [
      ...root.querySelectorAll<HTMLElementTagNameMap['cosm-date-picker']>(
        'cosm-date-picker[data-prop="min"], cosm-date-picker[data-prop="max"]'
      ),
    ];
    const minControl = bounds.find(control => control.dataset.prop === 'min');
    const maxControl = bounds.find(control => control.dataset.prop === 'max');
    const formatControl = root.querySelector<HTMLElementTagNameMap['cosm-select']>(
      'cosm-select[data-prop="dateFormat"]'
    );

    expect(bounds).toHaveLength(2);
    expect(root.querySelector('input[data-prop="min"], input[data-prop="max"]')).toBeNull();
    expect(root.querySelector('[data-playground]')).toBeNull();
    expect(formatControl?.items.map(option => option.value)).toEqual([
      'locale',
      'dd-MM-yyyy',
      'MM-dd-yyyy',
      'yyyy-MM-dd',
    ]);

    if (!minControl || !maxControl || !formatControl)
      throw new Error('Missing Date Picker controls.');
    controller.set('dateFormat', 'dd-MM-yyyy');
    expect(target.dateFormat).toBe('dd-MM-yyyy');
    expect(minControl.dateFormat).toBe('dd-MM-yyyy');
    expect(maxControl.dateFormat).toBe('dd-MM-yyyy');

    minControl.dispatchEvent(
      new CustomEvent('cosm-change', { detail: { value: '2024-06-01' }, bubbles: true })
    );
    expect(target.min).toBe('2024-06-01');
    controller.set('max', '2024-05-31');
    expect(target.max).toBeUndefined();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('earliest date');
  });

  it('switches radio presets without stale selections and keeps the preview size', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-radio-group');
    target.dataset.playgroundTarget = '';
    target.label = 'Choose an option';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: radioGroupContract,
      content: '',
      labels,
      themes: [],
      referenceValues: {
        RadioGroupOptions: radioGroupOptionsExamples,
        RadioGroupValue: radioGroupValueExamples,
      },
    });
    const size = root.querySelector<CosmSelect>('[data-prop="size"]');
    if (!size) throw new Error('Missing indicator size control');
    expect(size.items.map(item => item.value)).toEqual(['sm', 'md', 'lg']);
    expect(root.querySelector('[data-radio-group-custom-size]')).toBeNull();
    proposeSelect(size, 'lg');
    controller.set('size', 27.5);
    expect(controller.values.size).toBe('lg');
    controller.set('options', 'plans');
    controller.set('defaultValue', 'plus');
    controller.set('value', 'premium');
    const plans = root.querySelector('cosm-radio-group');
    await plans?.updateComplete;
    expect(plans?.value).toBe('premium');
    expect(controller.code('react')).toContain('options={plans}');
    controller.set('options', 'frequency');
    const frequency = root.querySelector('cosm-radio-group');
    await frequency?.updateComplete;
    expect(frequency?.value).toBeNull();
    expect(frequency?.defaultValue).toBeUndefined();
    expect(frequency?.size).toBe('lg');
    expect(frequency?.getAttribute('size')).toBe('lg');
    expect(
      root
        .querySelector<CosmSelect>('[data-prop="value"]')
        ?.items.some(item => item.value === 'premium')
    ).toBe(false);
    expect(controller.code('native')).toContain('options={frequency}');
    expect(controller.code('native')).toContain('size="lg"');
  });

  it('resolves collection controls, ownership and semantic sizes in the listbox preview', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-listbox');
    target.dataset.playgroundTarget = '';
    target.label = 'Choose produce';
    target.items = listboxItemExamples.grouped ?? [];
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: listboxContract,
      content: '',
      labels,
      themes: [],
      referenceValues: {
        ListboxItems: listboxItemExamples,
        ListboxValues: listboxValueExamples,
      },
      storage: { getItem: () => null, setItem: () => {} },
    });
    controller.set('selectionMode', 'multiple');
    controller.set('selectedValues', 'apple-cherry');
    controller.set('size', 'lg');
    const current = root.querySelector('cosm-listbox');
    if (!current) throw new Error('Missing remounted Listbox');
    await current.updateComplete;
    expect(current.selectedValues).toEqual(['apple', 'cherry']);
    expect(current.size).toBe('lg');
    expect(controller.code('html')).toContain('element.selectedValues = appleCherry;');
    expect(controller.code('react')).toContain('size="lg"');
    controller.set('selectionMode', 'single');
    expect(controller.values.selectionMode).toBe('multiple');
    expect(root.querySelector('[role="status"]')?.textContent).toBeTruthy();
    controller.set('selectedValues', undefined);
    controller.set('defaultSelectedValues', 'cherry');
    const autonomous = root.querySelector('cosm-listbox');
    if (!autonomous) throw new Error('Missing autonomous Listbox');
    await autonomous.updateComplete;
    expect(autonomous.shadowRoot?.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
    expect(controller.code('native')).not.toContain('selectedValues={');
    controller.set('locale', '');
    expect(controller.values.locale).toBeUndefined();
    controller.set('size', 57);
    expect(controller.values.size).toBe('lg');
  });

  it('resolves Select collections, labels and controlled values across platform snippets', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-select') as CosmSelect;
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: selectContract,
      content: '',
      labels: {
        ...labels,
        selectLabel: 'Fruta',
        selectPlaceholder: 'Elige una fruta',
        selectValues: { none: 'Sin selección', apple: 'Manzana', cherry: 'Cereza' },
      },
      themes: [],
      referenceValues: {
        SelectItems: selectItemExamples,
        SelectValue: selectValueExamples,
      },
    });

    await target.updateComplete;
    expect(target.label).toBe('Fruta');
    expect(target.placeholder).toBe('Elige una fruta');
    expect(target.items).toEqual(selectItemExamples.flat);
    controller.set('value', 'cherry');
    await target.updateComplete;
    expect(target.value).toBe('cherry');
    expect(target.valueControlled).toBe(true);
    expect(
      root
        .querySelector<CosmSelect>('[data-prop="value"]')
        ?.items.find(item => item.value === 'cherry')?.label
    ).toBe('Cereza');

    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(platform)).toContain('cherry');
      expect(controller.code(platform)).not.toContain('clearable');
    }

    controller.set('value', 'none');
    await target.updateComplete;
    expect(target.value).toBeNull();
    expect(target.valueControlled).toBe(true);
    controller.set('label', ' ');
    expect(controller.values.label).toBe('Fruta');
    expect(root.querySelector('[role="status"]')?.textContent).toContain('non-empty label');
  });

  it('resolves Combobox options, localized labels, independent state and events', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-combobox') as CosmCombobox;
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: comboboxContract,
      content: '',
      labels: {
        ...labels,
        comboboxLabel: 'Fruta',
        comboboxPlaceholder: 'Busca una fruta',
        comboboxNoResults: 'No hay resultados.',
        comboboxValues: { none: 'Sin selección', apple: 'Manzana', cherry: 'Cereza' },
      },
      themes: [],
      referenceValues: {
        ComboboxItems: comboboxItemExamples,
        ComboboxValue: comboboxValueExamples,
      },
    });

    await target.updateComplete;
    expect(target.label).toBe('Fruta');
    expect(target.placeholder).toBe('Busca una fruta');
    expect(target.noResultsText).toBe('No hay resultados.');
    expect(target.items).toEqual(comboboxItemExamples.flat);

    controller.set('value', 'cherry');
    await target.updateComplete;
    expect(target.value).toBe('cherry');
    expect(target.valueControlled).toBe(true);
    controller.set('inputValue', 'ap');
    await target.updateComplete;
    expect(target.inputValue).toBe('ap');
    expect(target.inputValueControlled).toBe(true);
    controller.set('value', 'none');
    await target.updateComplete;
    expect(target.value).toBeNull();
    expect(target.valueControlled).toBe(true);

    for (const platform of ['html', 'react', 'angular', 'native'] as const) {
      const code = controller.code(platform);
      expect(code).toContain('cherry');
      const stateAndEvents = {
        html: ['input-value', 'cosm-value-change', 'cosm-input-value-change'],
        react: ['inputValue', 'onValueChange', 'onInputValueChange'],
        angular: ['inputValue', 'valueChange', 'inputValueChange'],
        native: ['inputValue', 'onValueChange', 'onInputValueChange'],
      }[platform];
      for (const contractName of stateAndEvents) expect(code).toContain(contractName);
    }

    controller.set('noResultsText', ' ');
    expect(controller.values.noResultsText).toBe('No hay resultados.');
    expect(root.querySelector('[role="status"]')?.textContent).toContain('non-empty');
  });

  it('validates popover close labels and omits removed positioning controls', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-popover');
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: popoverContract,
      content: 'Details',
      labels: { ...labels, popoverCloseLabel: 'Cerrar' },
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });
    for (const name of ['gap', 'flip', 'shift', 'initialFocus', 'restoreFocus']) {
      expect(root.querySelector(`[data-prop="${name}"]`), name).toBeNull();
    }
    controller.set('closable', true);
    controller.set('arrow', true);
    await target.updateComplete;
    expect(target.closeLabel).toBe('Cerrar');
    expect(controller.code('react')).toContain('arrow');
    expect(controller.code('react')).not.toContain('gap=');
    controller.set('closeLabel', ' ');
    expect(target.closeLabel).toBe('Cerrar');
    expect(root.textContent).toContain('non-empty close label');
  });

  it('remounts the popover preview when its initial open state changes', async () => {
    const root = document.createElement('div');
    const target = document.createElement('cosm-popover');
    target.dataset.playgroundTarget = '';
    const trigger = document.createElement('button');
    trigger.slot = 'trigger';
    trigger.textContent = 'Details';
    target.append(trigger);
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: popoverContract,
      content: 'Details',
      labels,
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });
    await target.updateComplete;
    controller.set('defaultOpen', true);
    const replacement = root.querySelector('cosm-popover');
    if (!replacement) throw new Error('Missing remounted popover');
    await replacement.updateComplete;
    expect(replacement).not.toBe(target);
    expect(replacement.open).toBe(true);
    expect(replacement.openControlled).toBe(false);
    expect(replacement.querySelector('button')).toBe(trigger);
  });

  it('starts boolean state controls autonomous and retains explicit false bindings', () => {
    const root = document.createElement('div');
    const target = document.createElement('div');
    target.dataset.playgroundTarget = '';
    root.append(target);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: popoverContract,
      content: 'Details',
      labels,
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });
    const open = root.querySelector<CosmSelect>('[data-prop="open"]');
    if (!open) throw new Error('Missing open control');
    expect(controller.values.open).toBeUndefined();
    proposeSelect(open, 'false');
    expect(controller.values.open).toBe(false);
    expect(controller.code('react')).toContain('open={false}');
    proposeSelect(open, SELECT_NONE_VALUE);
    expect(controller.values.open).toBeUndefined();
    expect(controller.code('react')).not.toContain('open={false}');
  });

  it('supports icon children, localized required labels and explicit toggle ownership', async () => {
    const root = document.createElement('div');
    const preview = document.createElement('div');
    preview.dataset.cosmPreview = '';
    const target = document.createElement('cosm-icon-button');
    target.dataset.playgroundTarget = '';
    const icon = document.createElement('cosm-icon');
    icon.icon = heart;
    target.append(icon);
    preview.append(target);
    root.append(preview);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: iconButtonContract,
      content: '',
      child: { contract: iconContract, values: { icon: 'heart' } },
      labels: { ...labels, iconButtonLabel: 'Favorito', autonomous: 'Autónomo' },
      themes: [],
      storage: { getItem: () => null, setItem: () => {} },
    });
    expect(controller.values.label).toBe('Favorito');
    expect(controller.values.pressed).toBeUndefined();
    expect(root.querySelector<CosmSelect>('[data-prop="pressed"]')?.placeholder).toBe('Autónomo');
    for (const name of Object.keys(iconButtonContract.props)) {
      expect(root.querySelector(`[data-prop="${name}"]`), name).not.toBeNull();
    }
    controller.set('label', ' ');
    expect(controller.values.label).toBe('Favorito');
    controller.set('mode', 'toggle');
    const pressed = root.querySelector<CosmSelect>('[data-prop="pressed"]');
    if (!pressed) throw new Error('Missing pressed control');
    proposeSelect(pressed, 'false');
    await target.updateComplete;
    expect(controller.values.pressed).toBe(false);
    expect(target.pressedControlled).toBe(true);
    target.click();
    await target.updateComplete;
    expect(target.pressed).toBe(false);
    controller.set('pressed', true);
    await target.updateComplete;
    target.click();
    expect(target.pressed).toBe(true);
    controller.set('pressed', undefined);
    expect(target.pressedControlled).toBe(false);
    await target.updateComplete;
    target.click();
    await target.updateComplete;
    expect(target.pressed).toBe(false);
    expect(target.firstElementChild).toBe(icon);
    expect(icon.icon).toBe(heart);
    expect(controller.code('react')).toContain('<Icon icon={heart}></Icon>');
  });

  it('combines catalog category and search, and copies the selected icon style and size', async () => {
    const root = document.createElement('div');
    const preview = document.createElement('div');
    preview.dataset.cosmPreview = '';
    preview.dataset.theme = 'cosmos';
    preview.dataset.mode = 'light';
    const target = document.createElement('cosm-icon');
    target.dataset.playgroundTarget = '';
    preview.append(target);
    root.append(preview);
    document.body.append(root);
    const items = [
      { name: 'house', category: 'navigation', tags: ['home'] },
      { name: 'heart', category: 'shapes', tags: ['love'] },
    ];
    const writeText = vi.fn(async () => {});
    const controller = initPlayground(root, {
      contract: iconContract,
      content: '',
      labels,
      themes: [
        { name: 'cosmos', label: 'Cosmos' },
        { name: 'nebula', label: 'Nebula' },
      ],
      referenceCatalogs: {
        IconDefinition: {
          items,
          search: query => searchIconCatalog(items, query),
          load: async name => (name === 'heart' ? heart : house),
          preview: async () => document.createElement('cosm-icon'),
        },
      },
      clipboard: { writeText },
      storage: { getItem: key => (key === SITE_THEME_KEY ? 'nebula' : null), setItem: () => {} },
    });
    const category = root.querySelector<CosmSelect>('[data-icon-category]');
    const searchInput = root.querySelector<CosmTextField>('[data-icon-search]');
    const size = root.querySelector<CosmSelect>('[data-icon-size]');
    if (!category || !searchInput || !size) throw new Error('Missing catalog controls');
    expect(root.querySelector('[data-icon-style]')).toBeNull();
    const gallery = root.querySelector<HTMLElement>('.cosm-icon-gallery');
    if (!gallery) throw new Error('Missing gallery');
    expect(gallery.hasAttribute('data-cosm-preview')).toBe(true);
    expect(gallery.dataset.theme).toBe('cosmos');
    expect(gallery.dataset.mode).toBe('light');
    const [theme, mode] = root.querySelectorAll<CosmSelect>('.cosm-playground-toolbar cosm-select');
    if (!theme || !mode) throw new Error('Missing theme controls');
    proposeSelect(theme, 'nebula');
    proposeSelect(mode, 'dark');
    expect(gallery.dataset.theme).toBe(preview.dataset.theme);
    expect(gallery.dataset.mode).toBe(preview.dataset.mode);
    expect(gallery.hasAttribute('data-fixed')).toBe(true);
    expect(gallery.hasAttribute('data-fixed-mode')).toBe(true);
    proposeSelect(category, 'shapes');
    await vi.waitFor(() => expect(controller.values.icon).toBe('heart'));
    expect(root.querySelectorAll('[data-icon-name]')).toHaveLength(1);
    await editTextField(searchInput, 'house');
    expect(root.querySelectorAll('[data-icon-name]')).toHaveLength(0);
    expect(controller.values.icon).toBe('heart');
    await editTextField(searchInput, 'love');
    proposeSelect(size, '32');
    await vi.waitFor(() => expect(target.icon).toBe(heart));
    expect(target.size).toBe(32);
    expect(target.color).toBe('currentColor');
    expect(root.querySelector('cosm-icon[data-playground-target]')).toBe(target);
    for (const technology of ['html', 'react', 'angular', 'native'] as const) {
      controller.select(technology);
      root.querySelector<CosmButton>('.cosm-playground-copy')?.click();
      await vi.waitFor(() => expect(writeText).toHaveBeenLastCalledWith(controller.code()));
      expect(controller.code()).toContain('cosmos-icons/heart');
      expect(controller.code()).toContain('32');
    }
    await vi.waitFor(() => {
      const thumbnail = root.querySelector('.cosm-icon-gallery')?.querySelector('cosm-icon');
      expect(thumbnail?.size).toBe(32);
      expect(thumbnail?.color).toBe('currentColor');
    });
    proposeSelect(size, 'custom');
    expect(root.querySelector<HTMLInputElement>('[data-icon-custom-size]')?.hidden).toBe(false);
    controller.set('size', 37);
    expect(size.value).toBe('custom');
    const customSize = root.querySelector<HTMLInputElement>('[data-icon-custom-size]');
    if (!customSize) throw new Error('Missing custom size control');
    expect(customSize.hidden).toBe(false);
    expect(customSize.value).toBe('37');
    customSize.value = '41';
    customSize.dispatchEvent(new Event('input'));
    expect(target.size).toBe(41);
    expect(root.querySelectorAll('[data-prop="size"]')).toHaveLength(1);
    expect(root.querySelector('details [data-prop="size"]')).toBeNull();
    expect(root.querySelector('.cosm-icon-gallery')?.querySelector('cosm-icon')?.size).toBe(41);
    const color = root.querySelector<CosmSelect>('cosm-select[data-prop="color"]');
    if (!color) throw new Error('Missing color control');
    expect(color.closest('.cosm-icon-toolbar')).not.toBeNull();
    expect(color.items.some(option => option.value === 'none')).toBe(false);
    proposeSelect(color, 'var(--cosm-danger)');
    expect(target.color).toBe('var(--cosm-danger)');
    const thumbnail = root.querySelector('.cosm-icon-gallery')?.querySelector('cosm-icon');
    expect(thumbnail?.color).toBe('var(--cosm-danger)');
    for (const technology of ['html', 'react', 'angular', 'native'] as const) {
      expect(controller.code(technology)).toContain(
        technology === 'native' ? 'theme.colors.danger' : 'var(--cosm-danger)'
      );
    }
    expect(root.querySelector('details')).toBeNull();
    const variant = root.querySelector<CosmSelect>('cosm-select[data-prop="variant"]');
    if (!variant) throw new Error('Missing variant control');
    expect(variant.closest('.cosm-icon-toolbar')).not.toBeNull();
    expect(variant.value).toBe('outline');
    for (const technology of ['html', 'react', 'angular', 'native'] as const)
      expect(controller.code(technology)).not.toContain('variant');
    proposeSelect(variant, 'filled');
    expect(target.variant).toBe('filled');
    await target.updateComplete;
    expect(target.getAttribute('variant')).toBe('filled');
    expect(target.shadowRoot?.querySelector('svg')?.getAttribute('fill')).toBe('currentColor');
    expect(root.querySelector('.cosm-icon-gallery')?.querySelector('cosm-icon')?.variant).toBe(
      'filled'
    );
    for (const technology of ['html', 'react', 'angular', 'native'] as const)
      expect(controller.code(technology)).toContain('variant="filled"');
    for (const removed of ['stroke', 'fill', 'strokeWidth', 'decorative'])
      expect(root.querySelector(`[data-prop="${removed}"]`)).toBeNull();
    const label = root.querySelector<CosmTextField>(
      '.cosm-icon-toolbar cosm-text-field[data-prop="label"]'
    );
    if (!label) throw new Error('Missing icon controls');
    await editTextField(label, 'Favorite');
    await vi.waitFor(() => expect(target.label).toBe('Favorite'));
    expect(controller.code('html')).toContain('label="Favorite"');
    expect(target.shadowRoot?.querySelector('svg')?.getAttribute('role')).toBe('img');
    proposeSelect(theme, SELECT_NONE_VALUE);
    proposeSelect(mode, SELECT_NONE_VALUE);
    expect(gallery.hasAttribute('data-fixed')).toBe(false);
    expect(gallery.hasAttribute('data-fixed-mode')).toBe(false);
    expect(gallery.dataset.theme).toBe('nebula');
    expect(gallery.dataset.theme).toBe(preview.dataset.theme);
    expect(gallery.dataset.mode).toBe(preview.dataset.mode);
  });

  it('builds one control per contract prop and four code tabs', () => {
    const { root } = mount();
    expect(root.querySelectorAll('[data-prop]')).toHaveLength(
      Object.keys(buttonContract.props).length
    );
    expect(tabs(root).map(tab => tab.textContent)).toEqual([
      'HTML',
      'React',
      'Angular',
      'React Native',
    ]);
    expect(visibleCode(root)).toContain('<cosm-button>Save</cosm-button>');
  });

  it('follows the APG tabs pattern', () => {
    const { root } = mount();
    const [html, react] = tabs(root);
    expect(root.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Code');
    expect(html?.getAttribute('aria-selected')).toBe('true');
    expect(html?.tabIndex).toBe(0);
    expect(react?.tabIndex).toBe(-1);
    const panel = document.getElementById(html?.getAttribute('aria-controls') ?? '');
    expect(panel?.getAttribute('role')).toBe('tabpanel');
    expect(panel?.getAttribute('aria-labelledby')).toBe(html?.id);

    html?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(react?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(react);
    react?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(tabs(root)[3]?.getAttribute('aria-selected')).toBe('true');
    tabs(root)[3]?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
    );
    expect(html?.getAttribute('aria-selected')).toBe('true');
  });

  it('updates the preview element and every snippet when a control changes', async () => {
    const { root, target } = mount();
    const variant = root.querySelector<CosmSelect>('[data-prop="variant"]');
    if (!variant) throw new Error('missing control');
    proposeSelect(variant, 'outline');
    const fullWidth = root.querySelector<CosmSwitch>('cosm-switch[data-prop="fullWidth"]');
    if (!fullWidth) throw new Error('missing control');
    await activateSwitch(fullWidth);
    expect(target.variant).toBe('outline');
    expect(target.hasAttribute('full-width')).toBe(true);
    expect(visibleCode(root)).toContain(
      '<cosm-button variant="outline" full-width>Save</cosm-button>'
    );
    tabs(root)[2]?.click();
    expect(visibleCode(root)).toContain('<cosm-button variant="outline" fullWidth (press)=');
  });

  it('remembers the selected tab', () => {
    const storage = new Map<string, string>();
    const first = mount({ storage });
    first.controller.select('native');
    expect(storage.get(TAB_STORAGE_KEY)).toBe('native');
    const second = mount({ storage });
    expect(second.controller.selected).toBe('native');
    expect(visibleCode(second.root)).toContain("from '@joralvmel/cosmos-native'");
  });

  it('copies the visible snippet and announces it', async () => {
    const { root, writeText, controller } = mount();
    controller.select('react');
    const copy = root.querySelector<CosmButton>('.cosm-playground-copy');
    if (!copy) throw new Error('missing copy button');
    await copy.updateComplete;
    copy.click();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith(controller.code('react')));
    expect(root.querySelector('.cosm-playground-status')?.textContent).toBe('Copied');
  });

  it('lets the preview use another theme and mode', () => {
    const { root } = mount();
    const [theme, mode] = root.querySelectorAll<CosmSelect>('.cosm-playground-toolbar cosm-select');
    const preview = root.querySelector<HTMLElement>('[data-playground-target]')?.parentElement;
    const controls = root.querySelector<HTMLElement>('.cosm-playground-controls');
    const copy = root.querySelector<HTMLElement>('.cosm-playground-copy');
    const toolbar = root.querySelector<HTMLElement>('.cosm-playground-toolbar');
    const header = root.querySelector<HTMLElement>('.cosm-playground-code-header');
    if (!theme || !mode || !preview || !controls || !copy || !toolbar || !header)
      throw new Error('missing toolbar');
    expect(controls.dataset.theme).toBe('cosmos');
    expect(controls.dataset.mode).toBe('light');
    proposeSelect(theme, 'nebula');
    proposeSelect(mode, 'dark');
    expect(preview.dataset.theme).toBe('nebula');
    expect(preview.dataset.mode).toBe('dark');
    expect(preview.hasAttribute('data-fixed')).toBe(true);
    for (const surface of [controls, copy, toolbar, header]) {
      expect(surface.dataset.theme).toBe('nebula');
      expect(surface.dataset.mode).toBe('dark');
      expect(surface.hasAttribute('data-fixed')).toBe(true);
      expect(surface.hasAttribute('data-fixed-mode')).toBe(true);
    }
    proposeSelect(theme, SELECT_NONE_VALUE);
    proposeSelect(mode, SELECT_NONE_VALUE);
    expect(preview.hasAttribute('data-fixed-mode')).toBe(false);
    expect(preview.dataset.mode).toBe('light');
    for (const surface of [controls, copy, toolbar, header]) {
      expect(surface.dataset.theme).toBe('cosmos');
      expect(surface.dataset.mode).toBe('light');
      expect(surface.hasAttribute('data-fixed')).toBe(false);
      expect(surface.hasAttribute('data-fixed-mode')).toBe(false);
    }
  });

  it('preserves local overrides and resumes site updates on every control surface', () => {
    const { root, store } = mount();
    const [theme, mode] = root.querySelectorAll<CosmSelect>('.cosm-playground-toolbar cosm-select');
    if (!theme || !mode) throw new Error('Missing theme controls');
    proposeSelect(theme, 'nebula');
    proposeSelect(mode, 'dark');
    const storage = { getItem: (key: string) => store.get(key) ?? null };
    applySiteTheme(storage);
    const surfaces = root.querySelectorAll<HTMLElement>('[data-cosm-preview]');
    for (const surface of surfaces) {
      expect(surface.dataset.theme).toBe('nebula');
      expect(surface.dataset.mode).toBe('dark');
    }
    proposeSelect(theme, null);
    proposeSelect(mode, null);
    store.set(SITE_THEME_KEY, 'nebula');
    document.documentElement.dataset.theme = 'dark';
    applySiteTheme(storage);
    for (const surface of surfaces) {
      expect(surface.hasAttribute('data-fixed')).toBe(false);
      expect(surface.hasAttribute('data-fixed-mode')).toBe(false);
      expect(surface.dataset.theme).toBe('nebula');
      expect(surface.dataset.mode).toBe('dark');
    }
  });

  it('links to the native demo screen when available', () => {
    const { root } = mount({ nativeDemoUrl: 'https://example.com/button.tsx' });
    expect(root.querySelector('a.cosm-playground-native')?.getAttribute('href')).toBe(
      'https://example.com/button.tsx'
    );
  });

  it('never renders user text as HTML', () => {
    const { root, controller } = mount();
    controller.set('label', '<img src=x onerror=alert(1)>');
    expect(root.querySelector('img')).toBeNull();
    expect(visibleCode(root)).toContain('label="&lt;img src=x onerror=alert(1)>"');
  });

  it('resolves reference controls and preserves false booleans in all code samples', async () => {
    const root = document.createElement('div');
    root.innerHTML = '<div data-cosm-preview><cosm-icon data-playground-target></cosm-icon></div>';
    document.body.append(root);
    const target = root.querySelector('cosm-icon');
    if (!target) throw new Error('missing icon preview target');
    const controller = initPlayground(root, {
      contract: iconContract,
      content: '',
      labels,
      themes: [],
      referenceValues: { IconDefinition: { house, heart } },
      storage: { getItem: () => null, setItem: () => {} },
    });

    expect(target.icon).toBe(house);
    expect(root.querySelector('[data-prop="decorative"]')).toBeNull();
    controller.set('label', 'Home');
    await target.updateComplete;
    expect(target.shadowRoot?.querySelector('svg')?.getAttribute('aria-label')).toBe('Home');
    expect(controller.code('react')).toContain('label="Home"');
    expect(controller.code('react')).not.toContain('decorative');
    controller.set('label', '');
    await target.updateComplete;
    expect(target.shadowRoot?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');

    const icon = root.querySelector<CosmSelect>('[data-prop="icon"]');
    if (!icon) throw new Error('missing icon control');
    proposeSelect(icon, 'heart');
    expect(target.icon).toBe(heart);
    expect(controller.code('native')).toContain("from '@joralvmel/cosmos-icons/heart'");
  });

  it('offers typed text-field controls, optional sample icons and collapsed advanced options', async () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-cosm-preview><cosm-text-field data-playground-target label="Email address" clear-label="Clear text" reveal-password-label="Show password" hide-password-label="Hide password"></cosm-text-field></div>';
    document.body.append(root);
    const target = root.querySelector('cosm-text-field') as CosmTextField;
    const controller = initPlayground(root, {
      contract: textFieldContract,
      content: '',
      labels,
      themes: [],
      referenceValues: { IconDefinition: { search, house, heart } },
      storage: { getItem: () => null, setItem: () => {} },
    });

    expect(target.label).toBe('Email address');
    expect(target.clearLabel).toBe('Clear text');
    expect(target.revealPasswordLabel).toBe('Show password');
    expect(target.hidePasswordLabel).toBe('Hide password');
    const labelControl = root.querySelector<CosmTextField>(
      '.cosm-playground-controls cosm-text-field[data-prop="label"]'
    );
    if (!labelControl) throw new Error('missing text field label editor');
    expect(labelControl).not.toBe(target);
    expect(labelControl.value).toBe('Email address');
    await editTextField(labelControl, 'Account name');
    await vi.waitFor(() => expect(target.label).toBe('Account name'));
    expect(controller.code('html')).toContain('label="Account name"');
    expect(controller.code('html')).not.toContain('cosm-playground-text-control');
    const advanced = root.querySelector('details');
    expect(advanced?.open).toBe(false);
    expect(advanced?.querySelector('[data-prop="pattern"]')).not.toBeNull();
    expect(advanced?.querySelector('[data-prop="defaultValue"]')).not.toBeNull();
    for (const name of ['clearable', 'passwordReveal', 'required', 'disabled', 'readOnly']) {
      expect(root.querySelector<CosmSwitch>(`cosm-switch[data-prop="${name}"]`)?.label).toBe(name);
    }
    const type = root.querySelector<CosmSelect>('cosm-select[data-prop="type"]');
    if (!type) throw new Error('missing type select');
    proposeSelect(type, 'email');
    expect(target.type).toBe('email');
    const keyboard = root.querySelector<CosmSelect>('cosm-select[data-prop="inputMode"]');
    if (!keyboard) throw new Error('missing keyboard select');
    proposeSelect(keyboard, 'numeric');
    expect(target.inputMode).toBe('numeric');

    const size = root.querySelector<CosmSelect>('cosm-select[data-prop="size"]');
    if (!size) throw new Error('missing size select');
    expect(size.items.map(item => item.value)).toEqual(['sm', 'md', 'lg']);
    expect(root.querySelector('input[type="number"][step="any"]')).toBeNull();
    proposeSelect(size, 'lg');
    expect(target.size).toBe('lg');
    controller.set('size', 72);
    expect(target.size).toBe('lg');
    expect(root.textContent).toContain('semantic size');
    proposeSelect(size, 'sm');
    expect(target.size).toBe('sm');
    expect(root.querySelector('[data-prop="iconFocusScope"]')).toBeNull();

    const icon = root.querySelector<CosmSelect>('cosm-select[data-prop="startIcon"]');
    if (!icon) throw new Error('missing icon select');
    expect(icon.items.length).toBeLessThanOrEqual(5);
    expect(root.querySelector('.cosm-icon-gallery')).toBeNull();
    expect(root.querySelector('input[type="search"]')).toBeNull();
    expect(controller.code('react')).not.toContain('cosmos-icons/');
    proposeSelect(icon, 'heart');
    expect(target.startIcon).toBe(heart);
    expect(controller.code('react')).toContain('cosmos-icons/heart');
    proposeSelect(icon, null);
    expect(target.startIcon).toBeUndefined();
    expect(controller.code('react')).not.toContain('cosmos-icons/');

    controller.set('value', 'secret');
    controller.set('type', 'password');
    controller.set('clearable', true);
    controller.set('passwordReveal', true);
    await target.updateComplete;
    expect(
      target.shadowRoot?.querySelector('[part="clear-button"]')?.getAttribute('aria-label')
    ).toBe('Clear text');
    expect(
      target.shadowRoot?.querySelector('[part="reveal-button"]')?.getAttribute('aria-label')
    ).toBe('Show password');
    controller.set('label', '');
    await target.updateComplete;
    expect(target.label).toBe('Account name');
  });

  it('applies one color and emits valid native theme colors', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div data-cosm-preview><cosm-icon data-playground-target></cosm-icon></div>';
    document.body.append(root);
    const target = root.querySelector('cosm-icon');
    if (!target) throw new Error('missing icon preview target');
    const controller = initPlayground(root, {
      contract: iconContract,
      content: '',
      labels,
      themes: [],
      referenceValues: { IconDefinition: { house, heart } },
      storage: { getItem: () => null, setItem: () => {} },
    });
    controller.set('color', 'var(--cosm-primary)');
    expect(target.color).toBe('var(--cosm-primary)');
    expect(controller.code('react')).toContain('color="var(--cosm-primary)"');
    const native = controller.code('native');
    expect(native).toContain("import { Icon, useTheme } from '@joralvmel/cosmos-native';");
    expect(native).toContain('color={theme.colors.primary}');
    expect(native).not.toContain('var(');

    for (const invalid of ['var(--my-brand)', 'none', 'url(https://example.com/a)']) {
      controller.set('color', invalid);
      expect(target.color).toBe('var(--cosm-primary)');
      expect(root.textContent).toContain('Enter a valid size or color');
    }
    expect(controller.code('native')).toContain('color={theme.colors.primary}');
  });

  it.each([
    ['none', false],
    ['currentColor', true],
    ['var(--cosm-fg-muted)', true],
    ['#ff000080', true],
    ['rgb(255 0 0 / 50%)', true],
    ['hsl(10, 50%, 40%)', true],
    ['rebeccapurple', true],
    ['var(--cosm-unknown)', false],
    ['var(--brand)', false],
    ['color-mix(in srgb, red, blue)', false],
    ['oklch(0.7 0.1 200)', false],
  ])('treats %s as a portable color: %s', (value, expected) => {
    expect(isPortablePaint(value)).toBe(expected);
  });

  it('searches metadata and applies only the latest successfully loaded artwork', async () => {
    const root = document.createElement('div');
    const preview = document.createElement('div');
    const target = document.createElement('cosm-icon');
    preview.setAttribute('data-cosm-preview', '');
    target.setAttribute('data-playground-target', '');
    preview.append(target);
    root.append(preview);
    document.body.append(root);
    const pending = new Map<string, (value: unknown) => void>();
    const load = vi.fn(
      (name: string) => new Promise<unknown>(resolve => pending.set(name, resolve))
    );
    const items = [
      { name: 'house', category: 'navigation', tags: ['home'] },
      { name: 'heart', category: 'shapes', tags: ['love'] },
      { name: 'star', category: 'shapes', tags: ['favorite'] },
    ];
    const controller = initPlayground(root, {
      contract: iconContract,
      content: '',
      labels,
      themes: [],
      referenceCatalogs: {
        IconDefinition: {
          items,
          search: query => searchIconCatalog(items, query),
          load,
        },
      },
      storage: { getItem: () => null, setItem: () => {} },
    });

    controller.set('icon', 'heart');
    pending.get('heart')?.(heart);
    await Promise.resolve();
    pending.get('house')?.(house);
    await Promise.resolve();
    expect(root.querySelector('cosm-icon')?.icon).toBe(heart);
    expect(controller.code('react')).toContain('cosmos-icons/heart');
    const search = root.querySelector<CosmTextField>('[data-icon-search]');
    if (!search) throw new Error('missing search');
    await editTextField(search, 'favorite');
    expect(load).toHaveBeenLastCalledWith('star');
    expect(root.querySelectorAll('[data-prop="icon"] option')).toHaveLength(1);
  });

  it.each(['heart', 'star'])(
    'places exact %s first in the real catalog control',
    async name => {
      const root = document.createElement('div');
      const preview = document.createElement('div');
      const target = document.createElement('cosm-icon');
      preview.setAttribute('data-cosm-preview', '');
      target.setAttribute('data-playground-target', '');
      preview.append(target);
      root.append(preview);
      document.body.append(root);
      const load = vi.fn(async () => house);
      initPlayground(root, {
        contract: iconContract,
        content: '',
        labels,
        themes: [],
        referenceCatalogs: {
          IconDefinition: {
            items: iconCatalog,
            search: query => searchIconCatalog(iconCatalog, query),
            load,
          },
        },
        storage: { getItem: () => null, setItem: () => {} },
      });
      const search = root.querySelector<CosmTextField>('[data-icon-search]');
      if (!search) throw new Error('missing search');
      await editTextField(search, name);
      const results = [...root.querySelectorAll<HTMLOptionElement>('[data-prop="icon"] option')];
      expect(results.length).toBeGreaterThan(10);
      expect(results[0]?.value).toBe(name);
      expect(results.slice(0, 10).map(item => item.value)).toContain(name);
      expect(load).toHaveBeenLastCalledWith(name);
      // Rendering all 2,052 real catalog options in happy-dom is slow under parallel Turbo load.
    },
    20_000
  );

  it('announces a failed icon load without changing the last successful selection', async () => {
    const root = document.createElement('div');
    const preview = document.createElement('div');
    const target = document.createElement('cosm-icon');
    preview.setAttribute('data-cosm-preview', '');
    target.setAttribute('data-playground-target', '');
    preview.append(target);
    root.append(preview);
    document.body.append(root);
    const controller = initPlayground(root, {
      contract: iconContract,
      content: '',
      labels,
      themes: [],
      referenceCatalogs: {
        IconDefinition: {
          items: [
            { name: 'house', category: 'navigation', tags: [] },
            { name: 'heart', category: 'shapes', tags: [] },
          ],
          search: query => searchIconCatalog(iconCatalog, query),
          load: name =>
            name === 'house' ? Promise.resolve(house) : Promise.reject(new Error('offline')),
        },
      },
      storage: { getItem: () => null, setItem: () => {} },
    });
    await vi.waitFor(() => expect(root.querySelector('cosm-icon')?.icon).toBe(house));
    controller.set('icon', 'heart');
    await vi.waitFor(() => expect(root.textContent).toContain('Could not load the selected icon.'));
    expect(root.querySelector('cosm-icon')?.icon).toBe(house);
    expect(controller.code('react')).toContain('cosmos-icons/house');
  });

  it('loads gallery thumbnails in batches and selects them through the existing controls', async () => {
    const root = document.createElement('div');
    root.innerHTML = '<div data-cosm-preview><cosm-icon data-playground-target></cosm-icon></div>';
    document.body.append(root);
    const items = iconCatalog.slice(0, 50);
    const preview = vi.fn(async () => document.createElement('cosm-icon'));
    const load = vi.fn(async () => house);
    const controller = initPlayground(root, {
      contract: iconContract,
      content: '',
      labels,
      themes: [],
      referenceCatalogs: {
        IconDefinition: {
          items,
          search: query => searchIconCatalog(items, query),
          load,
          preview,
        },
      },
      storage: { getItem: () => null, setItem: () => {} },
    });
    expect(preview).toHaveBeenCalledTimes(24);
    expect(root.querySelectorAll('.cosm-icon-choice')).toHaveLength(24);
    const more = root.querySelector<CosmButton>('.cosm-icon-more');
    if (!more) throw new Error('missing more button');
    await more.updateComplete;
    more.click();
    expect(preview).toHaveBeenCalledTimes(48);
    const button = root.querySelector<HTMLButtonElement>('.cosm-icon-choice');
    if (!button) throw new Error('missing gallery choice');
    button.click();
    await vi.waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
    expect(load).toHaveBeenLastCalledWith(button.dataset.iconName);
    expect(controller.code('react')).toContain(`cosmos-icons/${button.dataset.iconName}`);
    expect(root.querySelector<HTMLSelectElement>('[data-prop="icon"]')?.value).toBe(
      button.dataset.iconName
    );
    expect(button.querySelector('[aria-hidden="true"] cosm-icon')).not.toBeNull();

    const search = root.querySelector<CosmTextField>('[data-icon-search]');
    if (!search) throw new Error('missing gallery search');
    await search.updateComplete;
    expect(search.label).toBe('Search icons');
    expect(search.helperText).toBe('50 icons found');
    const input = search.shadowRoot?.querySelector('input');
    expect(
      search.shadowRoot?.getElementById(input?.getAttribute('aria-describedby') ?? '')?.textContent
    ).toBe('50 icons found');
    await editTextField(search, 'no-matching-icons');
    expect(search.helperText).toBe('0 icons found');
    expect(root.querySelectorAll('.cosm-icon-choice')).toHaveLength(0);
    expect(more?.hidden).toBe(true);
    expect(root.textContent).toContain('0 icons found');
  });

  it('shows thumbnail failures without losing the usable icon selection', async () => {
    const root = document.createElement('div');
    root.innerHTML = '<div data-cosm-preview><cosm-icon data-playground-target></cosm-icon></div>';
    document.body.append(root);
    initPlayground(root, {
      contract: iconContract,
      content: '',
      labels,
      themes: [],
      referenceCatalogs: {
        IconDefinition: {
          items: [{ name: 'house', category: 'navigation', tags: [] }],
          search: () => [],
          load: async () => house,
          preview: async () => {
            throw new Error('offline');
          },
        },
      },
      storage: { getItem: () => null, setItem: () => {} },
    });
    await vi.waitFor(() =>
      expect(root.querySelector('.cosm-icon-choice')?.textContent).toContain('Preview unavailable')
    );
    expect(root.querySelector('cosm-icon')?.icon).toBe(house);
    expect(root.querySelector('.cosm-icon-choice')?.getAttribute('aria-pressed')).toBe('true');
  });
});
