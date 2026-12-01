import { ChangeDetectionStrategy, Component, ElementRef, Input, inject } from '@angular/core';
import type { CosmIcon, CosmIconSize, CosmIconVariant } from '@joralvmel/cosmos-elements/icon';
import type { IconDefinition } from '@joralvmel/cosmos-icons';
import '@joralvmel/cosmos-elements/icon';

/**
 * Angular proxy of `<cosm-icon>`.
 *
 * ```html
 * <cosm-icon [icon]="house" size="md" label="Home" />
 * <cosm-icon [icon]="heart" variant="filled" />
 * ```
 */
@Component({
  selector: 'cosm-icon',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CosmIconComponent {
  readonly element: CosmIcon = inject<ElementRef<CosmIcon>>(ElementRef).nativeElement;

  @Input({ required: true }) set icon(value: IconDefinition) {
    this.element.icon = value;
  }

  @Input() set size(value: CosmIconSize) {
    this.element.size = value;
  }

  @Input() set variant(value: CosmIconVariant) {
    this.element.variant = value;
  }

  @Input() set color(value: string) {
    this.element.color = value;
  }

  @Input() set label(value: string | undefined) {
    this.element.label = value;
  }
}
