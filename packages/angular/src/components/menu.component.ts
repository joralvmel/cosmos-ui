import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  inject,
  Output,
} from '@angular/core';
import type {
  ContractProps,
  MenuItemActivateDetail,
  MenuOpenChangeDetail,
  MenuReferences,
  menuContract,
} from '@joralvmel/cosmos-core';
import type { CosmMenu } from '@joralvmel/cosmos-elements/menu';
import type { IconDefinition } from '@joralvmel/cosmos-icons';
import '@joralvmel/cosmos-elements/menu';

type Props = ContractProps<typeof menuContract, 'angular', MenuReferences<IconDefinition>>;

function optionalBooleanAttribute(value: unknown): boolean | undefined {
  return value === undefined ? undefined : booleanAttribute(value);
}

/**
 * Angular proxy of `<cosm-menu>`. Inputs are forwarded to the element and outputs re-emit the
 * original `cosm-*` `CustomEvent`s.
 *
 * ```html
 * <cosm-menu [items]="items" (itemActivate)="activate($event.detail.id)">
 *   <button slot="trigger" type="button">Actions</button>
 * </cosm-menu>
 * ```
 */
@Component({
  selector: 'cosm-menu',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(cosm-open-change)': 'openChange.emit($event)',
    '(cosm-item-activate)': 'itemActivate.emit($event)',
  },
})
export class CosmMenuComponent {
  /** The underlying custom element. */
  readonly element: CosmMenu = inject<ElementRef<CosmMenu>>(ElementRef).nativeElement;

  @Input() set items(value: Props['items']) {
    if (value !== undefined) this.element.items = value;
  }
  @Input({ transform: optionalBooleanAttribute }) set open(value: boolean | undefined) {
    this.element.open = value;
  }
  @Input({ transform: booleanAttribute }) set defaultOpen(value: boolean) {
    this.element.defaultOpen = value;
  }
  @Input() set size(value: Props['size']) {
    if (value !== undefined) this.element.size = value;
  }

  @Output() readonly openChange = new EventEmitter<CustomEvent<MenuOpenChangeDetail>>();
  @Output() readonly itemActivate = new EventEmitter<CustomEvent<MenuItemActivateDetail>>();
}
