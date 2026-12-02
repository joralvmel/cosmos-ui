import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  eventNames,
  type MenuItemActivateDetail,
  type MenuOpenChangeDetail,
  menuContract,
  menuScenarioItems,
  menuScenariosFor,
  propNames,
} from '@joralvmel/cosmos-core';
import type { CosmMenu } from '@joralvmel/cosmos-elements/menu';
import { afterEach, describe, expect, it } from 'vitest';
import { COSMOS_COMPONENTS, CosmMenuComponent } from '../src/index.js';

@Component({
  imports: [CosmMenuComponent],
  template: `
    <cosm-menu
      [items]="items"
      [open]="open"
      [defaultOpen]="defaultOpen"
      [size]="size"
      (openChange)="handleOpenChange($event)"
      (itemActivate)="handleItemActivate($event)"
    >
      <button slot="trigger" type="button">Actions</button>
    </cosm-menu>
  `,
})
class HostComponent {
  items = menuScenarioItems;
  open: boolean | undefined;
  defaultOpen = false;
  size: 'sm' | 'md' | 'lg' = 'md';
  changes: MenuOpenChangeDetail[] = [];
  activations: MenuItemActivateDetail[] = [];
  handleOpenChange(event: CustomEvent<MenuOpenChangeDetail>) {
    this.changes.push(event.detail);
  }
  handleItemActivate(event: CustomEvent<MenuItemActivateDetail>) {
    this.activations.push(event.detail);
  }
}

afterEach(() => TestBed.resetTestingModule());

async function createHost(props: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(HostComponent);
  Object.assign(fixture.componentInstance, props);
  fixture.detectChanges();
  await fixture.whenStable();
  const element = fixture.nativeElement.querySelector('cosm-menu') as CosmMenu;
  await element.updateComplete;
  const popover = element.shadowRoot?.querySelector('cosm-popover') as
    | (HTMLElement & { updateComplete: Promise<unknown> })
    | undefined;
  await popover?.updateComplete;
  // happy-dom cannot resolve activeElement across these sibling shadow trees.
  if (popover?.shadowRoot) {
    Object.defineProperty(popover.shadowRoot, 'activeElement', { get: () => null });
  }
  return { fixture, element, popover };
}

async function settle(
  fixture: ComponentFixture<HostComponent>,
  element: CosmMenu,
  popover?: { updateComplete: Promise<unknown> }
) {
  fixture.detectChanges();
  await fixture.whenStable();
  await element.updateComplete;
  await popover?.updateComplete;
  await element.updateComplete;
}

describe('CosmMenuComponent', () => {
  for (const scenario of menuScenariosFor('angular')) {
    it(scenario.name, async () => {
      const { fixture, element, popover } = await createHost(scenario.props);
      const wrapper = fixture.debugElement.query(By.directive(CosmMenuComponent))
        .componentInstance as CosmMenuComponent;
      const openStates: boolean[] = [];
      for (const action of scenario.actions) {
        if (action.type === 'trigger') {
          (
            fixture.nativeElement.querySelector('[slot="trigger"]') as HTMLButtonElement | null
          )?.click();
        } else if (action.type === 'key') {
          document.dispatchEvent(
            new KeyboardEvent('keydown', { key: action.key, bubbles: true, cancelable: true })
          );
        } else if (action.type === 'activate') {
          (
            element.shadowRoot?.querySelector(`[data-menu-id="${action.id}"]`) as HTMLElement | null
          )?.click();
        } else if (action.type === 'outside') {
          document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        } else if (action.type === 'sync') {
          wrapper.open = action.open;
        }
        await settle(fixture, element, popover);
        openStates.push(element.open);
      }
      expect(element.open).toBe(scenario.expected.open);
      expect(openStates).toEqual(scenario.expected.openAfterEachAction);
      expect(fixture.componentInstance.changes).toEqual(scenario.expected.changes);
      expect(fixture.componentInstance.activations).toEqual(scenario.expected.activations);
    });
  }

  it('forwards item activation and controlled open proposals', async () => {
    const { fixture, element } = await createHost({ open: false, defaultOpen: true });
    expect(element.open).toBe(false);
    (fixture.nativeElement.querySelector('[slot="trigger"]') as HTMLButtonElement | null)?.click();
    await settle(fixture, element);
    expect(fixture.componentInstance.changes).toEqual([{ open: true }]);
    expect(element.open).toBe(false);

    const wrapper = fixture.debugElement.query(By.directive(CosmMenuComponent))
      .componentInstance as CosmMenuComponent;
    wrapper.open = true;
    await settle(fixture, element);
    (element.shadowRoot?.querySelector('[data-menu-id="help"]') as HTMLElement | null)?.click();
    await settle(fixture, element);
    expect(fixture.componentInstance.activations).toEqual([
      { id: 'help', destination: 'https://example.com/help' },
    ]);
    expect(fixture.componentInstance.changes.at(-1)).toEqual({ open: false });
  });

  it('emits one trigger proposal when the controlled owner refuses it', async () => {
    const { fixture, element, popover } = await createHost({ open: false });
    const trigger = fixture.nativeElement.querySelector('[slot="trigger"]') as HTMLButtonElement;
    trigger.click();
    await settle(fixture, element, popover);
    expect(fixture.componentInstance.changes).toEqual([{ open: true }]);
    expect(element.open).toBe(false);
  });

  it('is part of COSMOS_COMPONENTS', () => {
    expect(COSMOS_COMPONENTS).toContain(CosmMenuComponent);
  });
});

describe('CosmMenuComponent: contract drift', () => {
  it('declares exactly the contract inputs and outputs', () => {
    const def = (CosmMenuComponent as unknown as { ɵcmp: { inputs: object; outputs: object } })
      .ɵcmp;
    expect(Object.keys(def.inputs).sort()).toEqual(propNames(menuContract, 'angular').sort());
    expect(Object.keys(def.outputs)).toEqual(eventNames(menuContract, 'angular'));
  });
});
