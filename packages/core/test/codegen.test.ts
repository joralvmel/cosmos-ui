import { describe, expect, it } from 'vitest';
import {
  activeProps,
  badgeContract,
  buttonContract,
  type ComponentContract,
  comboboxContract,
  datePickerContract,
  defineContract,
  dialogContract,
  generateSnippets,
  iconButtonContract,
  listboxContract,
  menuContract,
  paginationContract,
  popoverContract,
  radioGroupContract,
  selectContract,
  supportsTarget,
  switchContract,
  textFieldContract,
  toAttribute,
} from '../src/index.js';

const defaults = Object.fromEntries(
  Object.entries(buttonContract.props as ComponentContract['props']).map(([name, spec]) => [
    name,
    'default' in spec ? spec.default : undefined,
  ])
);

describe('codegen', () => {
  it('generates openable, named Dialog examples with controlled state across platforms', () => {
    const snippets = generateSnippets(
      dialogContract,
      {
        open: false,
        presentation: 'fullscreen',
        size: 'lg',
        responsiveFullscreen: true,
      },
      'Details <carefully>'
    );
    for (const source of Object.values(snippets)) {
      expect(source).toContain('Review details');
      expect(source).toContain('requestOpen()');
      expect(source).toContain('requestClose()');
      expect(source).toContain('fullscreen');
      expect(source).not.toContain('movable');
      expect(source).not.toMatch(/max-?width|full-?width/i);
    }
    expect(snippets.html).toContain('slot="title"');
    expect(snippets.html).toContain('<cosm-button');
    expect(snippets.html).toContain("addEventListener('cosm-press'");
    expect(snippets.html).toContain('dialog.open = false;');
    expect(snippets.html).toContain('dialog.open = event.detail.open;');
    expect(snippets.html).toContain('Details &lt;carefully>');
    expect(snippets.react).toContain('open={open}');
    expect(snippets.react).toContain('size="lg"');
    expect(snippets.react).toContain('responsiveFullscreen');
    expect(snippets.react).toContain('setOpen(detail.open)');
    expect(snippets.angular).toContain('[open]="isOpen"');
    expect(snippets.angular).toContain('this.isOpen = event.detail.open');
    expect(snippets.native).toContain('title="Review details"');
    expect(snippets.native).toContain('returnFocusTarget={opener}');
    expect(snippets.native).toContain('<Button ref={opener}');
    expect(snippets.native).toContain('<Text>{"Details <carefully>"}</Text>');
    expect(snippets.native).toContain('setOpen(detail.open)');

    const autonomous = generateSnippets(dialogContract, {}, 'Content');
    expect(autonomous.react).not.toContain('open={open}');
    expect(autonomous.native).not.toContain('open={open}');
    expect(autonomous.angular).not.toContain('[open]="isOpen"');
  });

  it('generates usable pagination numbers, localization templates and events without slot content', () => {
    const snippets = generateSnippets(
      paginationContract,
      {
        totalPages: 20,
        defaultPage: 5,
        label: 'Results',
        summaryLabel: 'Page {page} / {total}',
        presentation: 'compact',
      },
      'Not pagination content'
    );
    expect(snippets.html).toContain('total-pages="20"');
    expect(snippets.react).toContain('totalPages={20}');
    expect(snippets.angular).toContain('[totalPages]="20"');
    expect(snippets.native).toContain('totalPages={20}');
    expect(snippets.native).toContain('onPageChange=');
    for (const source of Object.values(snippets)) {
      expect(source).not.toContain('Not pagination content');
      expect(source).toContain('Page {page} / {total}');
    }
  });
  it('declares listbox collections and selection arrays on every platform', () => {
    const snippets = generateSnippets(
      listboxContract,
      { selectionMode: 'multiple', selectedValues: 'apple-cherry', size: 'lg' },
      ''
    );
    for (const source of Object.values(snippets)) {
      expect(source).toContain('const grouped =');
      expect(source).toContain('"options":[');
      expect(source).toContain('const appleCherry = ["apple","cherry"]');
      expect(source).not.toContain('cosmos-icons/grouped');
      expect(source).not.toContain('cosmos-icons/apple-cherry');
    }
    expect(snippets.html).toContain('element.items = grouped;');
    expect(snippets.html).toContain('element.selectedValues = appleCherry;');
    expect(snippets.html).not.toContain('as const');
    expect(snippets.react).toContain('selectedValues={appleCherry}');
    expect(snippets.angular).toContain('[items]="grouped"');
    expect(snippets.native).toContain('size="lg"');
  });

  it('generates typed Radio Group options and nullable values on every platform', () => {
    const snippets = generateSnippets(
      radioGroupContract,
      {
        label: 'Contact method',
        options: 'contact-methods',
        value: 'none',
        orientation: 'horizontal',
      },
      ''
    );
    expect(snippets.html).toContain('const contactMethods = [{"value":"email"');
    expect(snippets.html).toContain('const none = null;');
    expect(snippets.html).toContain('element.options = contactMethods;');
    expect(snippets.html).toContain('element.value = none;');
    expect(snippets.react).toContain('options={contactMethods}');
    expect(snippets.react).toContain('value={none}');
    expect(snippets.angular).toContain('[options]="contactMethods"');
    expect(snippets.angular).toContain('[value]="none"');
    expect(snippets.native).toContain('options={contactMethods}');
    expect(snippets.native).toContain('value={none}');
    for (const source of Object.values(snippets)) {
      expect(source).not.toContain('cosmos-icons/contact-methods');
      expect(source).not.toContain('cosmos-icons/none');
    }
  });

  it('generates controlled string state as an HTML property', () => {
    const snippets = generateSnippets(
      datePickerContract,
      { label: 'Appointment', value: '2024-05-15' },
      ''
    );

    expect(snippets.html).toContain('<cosm-date-picker label="Appointment"></cosm-date-picker>');
    expect(snippets.html).toContain('element.value = "2024-05-15";');
    expect(snippets.html).not.toContain('value="2024-05-15"');
  });

  it('generates Select item collections and nullable values on every platform', () => {
    const snippets = generateSnippets(
      selectContract,
      {
        label: 'Fruit',
        items: 'flat',
        value: 'none',
        placeholder: 'Choose a fruit',
      },
      ''
    );
    expect(snippets.html).toContain('const flat =');
    expect(snippets.html).toContain('const none = null;');
    expect(snippets.html).toContain('element.items = flat;');
    expect(snippets.html).toContain('element.value = none;');
    expect(snippets.react).toContain('items={flat}');
    expect(snippets.react).toContain('value={none}');
    expect(snippets.angular).toContain('[items]="flat"');
    expect(snippets.angular).toContain('[value]="none"');
    expect(snippets.native).toContain('items={flat}');
    expect(snippets.native).toContain('value={none}');
    for (const source of Object.values(snippets)) {
      expect(source).not.toContain('cosmos-icons/flat');
      expect(source).not.toContain('cosmos-icons/none');
    }
  });
  it('generates Combobox option collections, nullable values, and separate query events', () => {
    const snippets = generateSnippets(
      comboboxContract,
      {
        label: 'Fruit',
        items: 'flat',
        value: 'none',
        inputValue: 'ap',
        placeholder: 'Search fruit',
        noResultsText: 'No fruits found.',
      },
      'ignored child content'
    );
    expect(snippets.html).toContain('const flat =');
    expect(snippets.html).toContain('const none = null;');
    expect(snippets.html).toContain('element.items = flat;');
    expect(snippets.html).toContain('element.value = none;');
    expect(snippets.html).toContain("addEventListener('cosm-value-change'");
    expect(snippets.html).toContain("addEventListener('cosm-input-value-change'");
    expect(snippets.react).toContain('items={flat}');
    expect(snippets.react).toContain('value={none}');
    expect(snippets.react).toContain('inputValue="ap"');
    expect(snippets.react).toContain('onValueChange={event => console.log(event.detail)}');
    expect(snippets.react).toContain('onInputValueChange={event => console.log(event.detail)}');
    expect(snippets.angular).toContain('[items]="flat"');
    expect(snippets.angular).toContain('[value]="none"');
    expect(snippets.angular).toContain('(valueChange)="onValueChange($event.detail)"');
    expect(snippets.angular).toContain('(inputValueChange)="onInputValueChange($event.detail)"');
    expect(snippets.native).toContain('items={flat}');
    expect(snippets.native).toContain('value={none}');
    expect(snippets.native).toContain('onValueChange={detail => console.log(detail)}');
    expect(snippets.native).toContain('onInputValueChange={detail => console.log(detail)}');
    for (const source of Object.values(snippets)) {
      expect(source).not.toContain('ignored child content');
      expect(source).not.toContain('cosmos-icons/flat');
      expect(source).not.toContain('cosmos-icons/none');
    }
  });
  it('omits props that keep their default value', () => {
    expect(activeProps(buttonContract, defaults, 'web')).toEqual([]);
    const snippets = generateSnippets(buttonContract, defaults, 'Save');
    expect(snippets.html?.split('\n')[0]).toBe('<cosm-button>Save</cosm-button>');
    expect(snippets.react).toContain(
      '<Button onPress={event => console.log(event.detail)}>Save</Button>'
    );
  });

  it('maps props and events to every platform (ADR 0003)', () => {
    const values = { ...defaults, variant: 'soft', fullWidth: true, type: 'submit' };
    const snippets = generateSnippets(buttonContract, values, 'Save');
    expect(snippets.html).toContain(
      '<cosm-button variant="soft" full-width type="submit">Save</cosm-button>'
    );
    expect(snippets.html).toContain(
      "element.addEventListener('cosm-press', event => console.log(event.detail));"
    );
    expect(snippets.html).toContain("import '@joralvmel/cosmos-elements/button';");
    expect(snippets.react).toContain("import { Button } from '@joralvmel/cosmos-react';");
    expect(snippets.react).toMatch(/variant="soft"\s+fullWidth\s+type="submit"/);
    expect(snippets.angular).toContain(
      "import { CosmButtonComponent } from '@joralvmel/cosmos-angular';"
    );
    expect(snippets.angular).toContain(
      '<cosm-button variant="soft" fullWidth type="submit" (press)="onPress($event.detail)">Save</cosm-button>'
    );
    expect(snippets.angular).toContain('onPress(detail: ButtonPressDetail) {');
    expect(snippets.native).toContain("import { Button } from '@joralvmel/cosmos-native';");
    expect(snippets.native).toContain('onPress={detail => console.log(detail)}');
  });

  it('generates Switch snippets with required labels and web-only form and size props', () => {
    const snippets = generateSnippets(
      switchContract,
      {
        label: 'Enable notifications',
        size: 'lg',
        checked: false,
        name: 'notifications',
        value: 'yes',
      },
      'ignored child content'
    );
    expect(snippets.html).toContain(
      '<cosm-switch label="Enable notifications" size="lg" name="notifications" value="yes"></cosm-switch>'
    );
    expect(snippets.html).toContain('element.checked = false;');
    expect(snippets.react).toContain('label="Enable notifications"');
    expect(snippets.react).toContain('checked={false}');
    expect(snippets.react).toContain('size="lg"');
    expect(snippets.angular).toContain('[checked]="false"');
    expect(snippets.angular).toContain('size="lg"');
    expect(snippets.native).toContain('label="Enable notifications"');
    expect(snippets.native).toContain('checked={false}');
    expect(snippets.native).not.toMatch(/\b(?:size|name|value)=/);
    for (const source of Object.values(snippets)) {
      expect(source).not.toContain('ignored child content');
    }
    expect(snippets.html).toContain("addEventListener('cosm-checked-change'");
    expect(snippets.react).toContain('onCheckedChange={event => console.log(event.detail)}');
    expect(snippets.angular).toContain('(checkedChange)="onCheckedChange($event.detail)"');
    expect(snippets.native).toContain('onCheckedChange={detail => console.log(detail)}');
  });

  it('only emits props available on each platform', () => {
    const snippets = generateSnippets(buttonContract, { ...defaults, type: 'submit' }, 'Go');
    expect(snippets.react).toContain('type="submit"');
    expect(snippets.native).not.toContain('type=');
  });

  it('preserves explicit controlled toggle values, including the default false', () => {
    for (const pressed of [false, true]) {
      const snippets = generateSnippets(iconButtonContract, { label: 'Favorite', pressed }, '');
      expect(snippets.angular).toContain(`[pressed]="${pressed}"`);
      expect(snippets.react).toContain(pressed ? ' pressed' : 'pressed={false}');
      expect(snippets.native).toContain(pressed ? ' pressed' : 'pressed={false}');
      if (pressed) expect(snippets.html).toContain(' pressed');
      else expect(snippets.html).toContain('element.pressed = false;');
    }
    const autonomous = generateSnippets(iconButtonContract, { label: 'Favorite' }, '');
    for (const source of Object.values(autonomous)) {
      expect(source).not.toMatch(/(?:\s|\.)pressed(?:[= >])/);
    }
  });

  it('includes an accessible trigger in named-trigger web examples', () => {
    const snippets = generateSnippets(popoverContract, { open: false }, 'More information');
    for (const source of [snippets.html, snippets.react, snippets.angular]) {
      expect(source).toContain('slot="trigger" label="Details"');
      expect(source).toContain('@joralvmel/cosmos-icons/info');
      expect(source).toContain('More information');
    }
    expect(snippets.html).toContain('element.open = false;');
    expect(snippets.react).toContain('open={false}');
    expect(snippets.angular).toContain('[open]="false"');
    expect(snippets.native).toContain('import { Popover, PopoverProvider, IconButton, Icon }');
    expect(snippets.native).toContain("import { Text } from 'react-native';");
    expect(snippets.native).toContain('trigger={props => <IconButton {...props}');
    expect(snippets.native).toContain('<Text>More information</Text>');
    expect(snippets.native).toContain('<PopoverProvider>');
  });

  it('generates Menu collection and trigger examples across all four platforms', () => {
    const snippets = generateSnippets(menuContract, { items: 'actions' }, '');
    expect(snippets.html).toContain('<button slot="trigger" type="button">Details</button>');
    expect(snippets.html).toContain('element.items = actions;');
    expect(snippets.html).toContain('https://example.com/help');
    expect(snippets.react).toContain('items={actions}');
    expect(snippets.react).toContain("import { Menu, Button } from '@joralvmel/cosmos-react';");
    expect(snippets.react).toContain('<Button slot="trigger">Details</Button>');
    expect(snippets.angular).toContain('[items]="actions"');
    expect(snippets.angular).toContain('(itemActivate)="onItemActivate($event.detail)"');
    expect(snippets.native).toContain('<PopoverProvider>');
    expect(snippets.native).toContain(
      'trigger={props => <Pressable {...props} accessibilityRole="button">'
    );
    expect(snippets.native).toContain('items={actions}');
    expect(snippets.native).toContain('onItemActivate={detail => console.log(detail)}');
  });

  it('wraps Date Picker in the anchored native Popover provider', () => {
    const snippets = generateSnippets(datePickerContract, { label: 'Appointment date' }, '');

    expect(snippets.native).toContain(
      "import { DatePicker, PopoverProvider } from '@joralvmel/cosmos-native';"
    );
    expect(snippets.native).toContain('<PopoverProvider>');
    expect(snippets.native).toContain('<DatePicker\n');
    expect(snippets.native).toContain('label="Appointment date"');
  });

  it('generates the optional popover interactions across adapters', () => {
    const snippets = generateSnippets(
      popoverContract,
      { closable: true, arrow: true, triggerMode: 'hover', closeLabel: 'Dismiss' },
      'Details'
    );
    for (const source of Object.values(snippets)) {
      expect(source).not.toMatch(/gap|flip|shift|initialFocus|initial-focus|restoreFocus/);
      expect(source).toContain('closable');
      expect(source).toContain('arrow');
      expect(source).toContain('Dismiss');
    }
  });

  it('escapes user text in HTML and JSX', () => {
    const values = { ...defaults, label: 'Say "hi" <now>' };
    const snippets = generateSnippets(buttonContract, values, '<b>{x}</b>');
    expect(snippets.html).toContain('label="Say &quot;hi&quot; &lt;now>"');
    expect(snippets.html).toContain('>&lt;b>{x}&lt;/b></cosm-button>');
    expect(snippets.react).toContain('label={"Say \\"hi\\" <now>"}');
    expect(snippets.react).toContain('{"<b>{x}</b>"}');
  });

  it('skips web tabs for native-only components and handles components without events', () => {
    const sheet: ComponentContract = defineContract({
      name: 'bottom-sheet',
      tag: 'cosm-bottom-sheet',
      description: 'Sheet.',
      platforms: ['native'],
      role: 'dialog',
      pattern: 'https://example.com',
      props: { open: { type: 'boolean', default: false, description: 'Open.' } },
      events: {},
      states: [],
      slots: { '': 'Sheet content.' },
      parts: {},
      cssProperties: {},
      keyboard: [],
    });
    expect(supportsTarget(sheet, 'html')).toBe(false);
    const snippets = generateSnippets(sheet, { open: true }, 'Content');
    expect(Object.keys(snippets)).toEqual(['native']);
    expect(snippets.native).toContain('<BottomSheet open>Content</BottomSheet>');
  });

  it('converts prop names to attributes', () => {
    expect(toAttribute('fullWidth')).toBe('full-width');
  });

  it('generates usable text-field examples without duplicate icon bindings or blank children', () => {
    const snippets = generateSnippets(textFieldContract, {}, '');
    for (const snippet of Object.values(snippets)) {
      expect(snippet).toContain('label="TextField"');
      expect(snippet.match(/import \{ search \} from/g)).toHaveLength(1);
      expect(snippet).not.toMatch(/^[ \t]+$/m);
    }
    expect(snippets.angular?.match(/readonly search = search;/g)).toHaveLength(1);
    expect(generateSnippets(textFieldContract, { label: 'Account name' }, '').react).toContain(
      'label="Account name"'
    );
    const undecorated = generateSnippets(
      textFieldContract,
      { startIcon: undefined, endIcon: undefined },
      ''
    );
    for (const snippet of Object.values(undecorated)) {
      expect(snippet).not.toContain('cosmos-icons/');
      expect(snippet).not.toContain('startIcon');
      expect(snippet).not.toContain('endIcon');
    }
  });

  it('generates Badge default-slot text and optional icon references for every platform', () => {
    const plain = generateSnippets(
      badgeContract,
      { variant: 'outline', tone: 'warning', startIcon: undefined },
      '0'
    );
    expect(plain.html).toContain('<cosm-badge variant="outline" tone="warning">0</cosm-badge>');
    expect(plain.react).toContain('<Badge variant="outline" tone="warning">0</Badge>');
    expect(plain.angular).toContain('<cosm-badge variant="outline" tone="warning">0</cosm-badge>');
    expect(plain.native).toContain('<Badge variant="outline" tone="warning">0</Badge>');
    for (const source of Object.values(plain)) {
      expect(source).not.toContain('cosmos-icons/');
      expect(source).not.toContain('startIcon');
      expect(source).toContain('>0</');
    }

    const withIcon = generateSnippets(badgeContract, { startIcon: 'heart' }, 'Ready');
    expect(withIcon.html).toContain("import { heart } from '@joralvmel/cosmos-icons/heart';");
    expect(withIcon.html).toContain('element.startIcon = heart;');
    expect(withIcon.react).toContain('startIcon={heart}');
    expect(withIcon.angular).toContain('[startIcon]="heart"');
    expect(withIcon.native).toContain('startIcon={heart}');
    expect(withIcon.native).not.toContain('<Text>Ready</Text>');
    for (const source of Object.values(withIcon)) {
      expect(source).toContain('>Ready</');
      expect(source).toContain('@joralvmel/cosmos-icons/heart');
    }
  });
});
