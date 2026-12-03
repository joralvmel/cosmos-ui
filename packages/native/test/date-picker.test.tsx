import {
  type DatePickerChangeDetail,
  datePickerContract,
  datePickerScenariosFor,
  formatCalendarDate,
  propNames,
} from '@joralvmel/cosmos-core';
import { defaultThemeName, getNativeTheme } from '@joralvmel/cosmos-tokens/native';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Platform } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CosmosThemeProvider,
  DatePicker,
  datePickerPropNames,
  PopoverProvider,
} from '../src/index.js';
import { BackHandler } from './react-native.mock.js';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let container: HTMLElement | undefined;

async function render(node: ReactNode) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root?.render(node));
  return container.querySelector<HTMLElement>('[data-testid="subject"]');
}

function target(id: string) {
  const element = container?.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!element) throw new Error(`Missing date picker target: ${id}`);
  return element;
}

async function openCalendar() {
  if (container?.querySelector('[data-testid="subject-popup"]')) return;
  await act(async () => target('subject-trigger').click());
}

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  Platform.OS = 'web';
  BackHandler.__reset();
});

describe('DatePicker (native): shared scenarios', () => {
  for (const scenario of datePickerScenariosFor('native')) {
    it(scenario.name, async () => {
      if (scenario.expected.error) {
        const ErrorType = scenario.expected.error === 'TypeError' ? TypeError : RangeError;
        await expect(
          render(
            <PopoverProvider>
              <DatePicker {...scenario.props} testID="subject" />
            </PopoverProvider>
          )
        ).rejects.toThrow(ErrorType);
        return;
      }

      Platform.OS = 'android';
      const onValueChange = vi.fn<(detail: DatePickerChangeDetail) => void>();
      const subject = await render(
        <PopoverProvider>
          <DatePicker {...scenario.props} onValueChange={onValueChange} testID="subject" />
        </PopoverProvider>
      );

      for (const action of scenario.actions) {
        if (action.type === 'select') {
          if (scenario.expected.disabled) continue;
          await openCalendar();
          await act(async () => target(`subject-calendar-day-${action.value}`).click());
        } else if (action.type === 'sync') {
          await act(async () =>
            root?.render(
              <PopoverProvider>
                <DatePicker
                  {...scenario.props}
                  value={action.value}
                  onValueChange={onValueChange}
                  testID="subject"
                />
              </PopoverProvider>
            )
          );
        } else if (action.type === 'navigate') {
          await openCalendar();
          const buttonId =
            action.months < 0 ? 'subject-calendar-previous' : 'subject-calendar-next';
          const button = target(buttonId);
          for (let month = 0; month < Math.abs(action.months); month++)
            await act(async () => button.click());
        } else if (action.type === 'select-month') {
          await openCalendar();
          await act(async () => target('subject-calendar-choose-month').click());
          const month = action.month.slice(5, 7);
          await act(async () => target(`subject-calendar-month-${month}`).click());
        } else if (action.type === 'select-year') {
          await openCalendar();
          await act(async () => target('subject-calendar-choose-year').click());
          await act(async () => target(`subject-calendar-year-${action.year}`).click());
        }
      }

      const locale = scenario.props.locale ?? 'en-US';
      const trigger = target('subject-trigger');
      expect(trigger.getAttribute('aria-disabled') === 'true').toBe(scenario.expected.disabled);
      if (scenario.expected.readOnly)
        expect(trigger.getAttribute('aria-description')).toContain('read only');
      expect(onValueChange.mock.calls.map(([detail]) => detail.value)).toEqual(
        scenario.expected.changes
      );
      if (scenario.expected.value) {
        expect(trigger.textContent).toContain(formatCalendarDate(scenario.expected.value, locale));
      }
      if (scenario.expected.invalid)
        expect(trigger.getAttribute('aria-description')).toContain(
          scenario.props.errorText ?? 'Invalid'
        );
      if (scenario.expected.labelHidden) {
        expect(subject?.textContent).not.toContain(scenario.props.label);
        expect(trigger.getAttribute('aria-label')).toContain(scenario.props.label);
      }
    });
  }
});

describe('DatePicker (native): contract drift', () => {
  it('handles exactly the native contract props', async () => {
    expect([...datePickerPropNames].sort()).toEqual(propNames(datePickerContract, 'native').sort());
    Platform.OS = 'android';
    await render(
      <PopoverProvider>
        <DatePicker label="Date" testID="subject" />
      </PopoverProvider>
    );
  });
});

describe('DatePicker (native)', () => {
  it('renders themed field treatments and retains a 44-point target at every size', async () => {
    Platform.OS = 'android';
    const subject = await render(
      <CosmosThemeProvider theme={defaultThemeName} mode="dark">
        <PopoverProvider>
          <DatePicker
            label="Appointment"
            locale="es-ES"
            variant="filled"
            size="sm"
            helperText="Choose a day."
            errorText="Date required."
            required
            testID="subject"
          />
        </PopoverProvider>
      </CosmosThemeProvider>
    );
    const trigger = target('subject-trigger');
    const style = JSON.parse(trigger.getAttribute('data-style') ?? '{}') as Record<string, unknown>;
    const theme = getNativeTheme(defaultThemeName, 'dark');

    expect(style.minHeight).toBe(44);
    expect(style.backgroundColor).toBe(theme.colors['surface-raised']);
    expect(style.borderColor).toBe(theme.colors.danger);
    expect(trigger.getAttribute('aria-label')).toBe('Appointment, Elegir fecha');
    expect(trigger.getAttribute('aria-description')).toContain('Obligatorio');
    expect(trigger.getAttribute('aria-description')).toContain('Date required.');
    expect(subject?.textContent).toContain('Choose a day.');
    expect(subject?.textContent).toContain('Date required.');
  });

  it('keeps defaultValue as the initial value and does not reset when the prop changes', async () => {
    const renderPicker = (defaultValue: string) => (
      <PopoverProvider>
        <DatePicker label="Appointment" defaultValue={defaultValue} testID="subject" />
      </PopoverProvider>
    );
    const subject = await render(renderPicker('2024-05-15'));
    expect(target('subject-trigger').textContent).toContain('May 15, 2024');

    await act(async () => root?.render(renderPicker('2024-05-20')));
    expect(subject?.querySelector('[data-testid="subject-trigger"]')?.textContent).toContain(
      'May 15, 2024'
    );
  });

  it('does not retain an unaccepted selection when controlled value is undefined', async () => {
    Platform.OS = 'web';
    const onValueChange = vi.fn<(detail: DatePickerChangeDetail) => void>();
    await render(
      <PopoverProvider>
        <DatePicker
          label="Appointment"
          value={undefined}
          onValueChange={onValueChange}
          testID="subject"
        />
      </PopoverProvider>
    );
    await openCalendar();
    const enabledDay = Array.from(
      container?.querySelectorAll<HTMLElement>('[data-testid^="subject-calendar-day-"]') ?? []
    ).find(day => !day.hasAttribute('disabled') && day.getAttribute('aria-disabled') !== 'true');
    const proposedDate = enabledDay?.dataset.testid?.replace('subject-calendar-day-', '');
    if (!enabledDay || !proposedDate) throw new Error('No enabled calendar date was rendered.');

    await act(async () => enabledDay.click());

    expect(onValueChange.mock.calls[0]?.[0].value).toBe(proposedDate);
    expect(target('subject-trigger').textContent).toContain('Choose date');
    await openCalendar();
    const proposedDay = target(`subject-calendar-day-${proposedDate}`);
    expect(proposedDay.getAttribute('aria-selected')).not.toBe('true');
  });

  it('disables selection while read-only but keeps the trigger focusable', async () => {
    Platform.OS = 'android';
    await render(
      <PopoverProvider>
        <DatePicker label="Appointment" defaultValue="2024-05-15" readOnly testID="subject" />
      </PopoverProvider>
    );
    const trigger = target('subject-trigger') as HTMLButtonElement;
    expect(trigger.disabled).toBe(false);
    expect(trigger.getAttribute('aria-description')).toContain('read only');
    await openCalendar();
    expect(target('subject-calendar-day-2024-05-16').getAttribute('aria-disabled')).toBe('true');
    await act(async () => target('subject-calendar-day-2024-05-16').click());
    expect(trigger.textContent).toContain('May 15, 2024');
  });

  it('uses the anchored Popover Android Back behavior to dismiss the calendar', async () => {
    Platform.OS = 'android';
    await render(
      <PopoverProvider>
        <DatePicker label="Appointment" testID="subject" />
      </PopoverProvider>
    );
    await openCalendar();
    expect(container?.querySelector('[data-testid="subject-popup"]')).not.toBeNull();
    await act(async () => {
      expect(BackHandler.__dispatch()).toBe(true);
    });
    expect(container?.querySelector('[data-testid="subject-popup"]')).toBeNull();
  });

  it('uses the shared English fallback for unsupported message locales', async () => {
    Platform.OS = 'android';
    await render(
      <PopoverProvider>
        <DatePicker label="Appointment" locale="fr-FR" testID="subject" />
      </PopoverProvider>
    );
    expect(target('subject-trigger').getAttribute('aria-label')).toBe('Appointment, Choose date');
  });
});
