import { defineContract } from '../contract.js';

/** Source of a request to close the modal. */
export type DialogCloseReason = 'close-button' | 'escape' | 'back' | 'backdrop' | 'action';

/** Opening is not cancelable. Closing can be vetoed synchronously. */
export type DialogOpenChangeDetail =
  | { open: true; reason: 'action' }
  | {
      open: false;
      reason: DialogCloseReason;
      readonly defaultPrevented: boolean;
      preventDefault(): void;
    };

/** Platform adapters supply their own focus-target type, never a DOM type in core. */
export type DialogReferences<T> = { DialogFocusTarget: T };

/** Named standard maximum widths, in CSS pixels or native logical points. */
export type DialogSize = 'sm' | 'md' | 'lg';

/** Imperative proposals; neither method forces controlled state. */
export interface DialogHandle {
  requestOpen(): void;
  requestClose(): void;
}

/**
 * Modal dialog. A bound open prop (including false) controls visibility; otherwise defaultOpen
 * initializes autonomous state once. Open-change events are proposals, not notifications of
 * committed changes. Closing is synchronously cancelable using the event or detail on web and
 * detail on native; a canceled request leaves the modal and focus intact.
 *
 * A committed opening moves focus inside; a committed close restores it to returnFocusTarget,
 * the invoking control, or an available logical fallback. initialFocusTarget, if supplied and
 * usable, takes precedence over the first focusable content. Targets are platform-specific.
 * The title provides the accessible name; an optional short description describes the modal.
 * Escape is web-only, Android Back is native-only, and backdrop dismissal defaults to off.
 * Guaranteed nested-modal coordination and iOS swipe dismissal are excluded.
 *
 * Standard sizes cap width at sm=400, md=640, lg=960. Responsive fullscreen activates below 640
 * viewport CSS pixels/native logical points; explicit fullscreen always wins. The dialog is
 * always centered. Web consumers customize the standard maximum with --cosm-dialog-max-width and
 * fill width through ::part(base); native consumers override the surface style.
 */
export const dialogContract = defineContract({
  name: 'dialog',
  tag: 'cosm-dialog',
  description: 'Modal content with a title, actions and cancelable close requests.',
  role: 'dialog',
  pattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/',
  props: {
    open: {
      type: 'boolean',
      default: false,
      reflect: true,
      description: 'Committed visibility; supplying this prop, including false, controls state.',
    },
    defaultOpen: {
      type: 'boolean',
      default: false,
      description: 'Initial autonomous visibility; subsequent changes do not reset state.',
    },
    presentation: {
      type: 'enum',
      values: ['standard', 'fullscreen'],
      default: 'standard',
      reflect: true,
      description: 'Centered standard surface or fullscreen surface.',
    },
    size: {
      type: 'enum',
      values: ['sm', 'md', 'lg'],
      default: 'md',
      reflect: true,
      description: 'Maximum standard width: sm 400, md 640, lg 960 pixels or logical points.',
    },
    responsiveFullscreen: {
      type: 'boolean',
      default: false,
      description:
        'Use fullscreen when available viewport width is below 640 pixels or logical points.',
    },
    closeLabel: {
      type: 'string',
      default: 'Close',
      description: 'Non-empty localized accessible name of the built-in close button.',
    },
    closeOnEscape: {
      type: 'boolean',
      default: true,
      platforms: ['web', 'react', 'angular'],
      description: 'Request closure on unhandled Escape on web.',
    },
    closeOnAndroidBack: {
      type: 'boolean',
      default: true,
      platforms: ['native'],
      description: 'Request closure on Android Back; consume Back even if the request is canceled.',
    },
    closeOnBackdropPress: {
      type: 'boolean',
      default: false,
      description: 'Request closure when the backdrop itself is pressed.',
    },
    initialFocusTarget: {
      type: 'reference',
      reference: 'DialogFocusTarget',
      description:
        'Optional platform focus target used on committed opening; it must be inside the dialog.',
    },
    returnFocusTarget: {
      type: 'reference',
      reference: 'DialogFocusTarget',
      description: 'Optional platform focus target used after committed closure.',
    },
  },
  events: {
    openChange: {
      description: 'Proposes opening or closing; only closing is synchronously cancelable.',
      detail: 'DialogOpenChangeDetail',
      cancelable: true,
      names: {
        dom: 'cosm-open-change',
        react: 'onOpenChange',
        angular: 'openChange',
        native: 'onOpenChange',
      },
    },
  },
  states: [{ prop: 'open', event: 'openChange', defaultProp: 'defaultOpen' }],
  slots: {
    title: 'Required accessible title content.',
    description: 'Optional short accessible description.',
    '': 'Scrollable body content.',
    actions: 'Consumer-supplied actions.',
  },
  parts: {
    backdrop: 'Modal backdrop.',
    base: 'Dialog surface.',
    header: 'Title and close control area.',
    title: 'Title container.',
    description: 'Description container.',
    body: 'Scrollable body.',
    actions: 'Actions container.',
    close: 'Close IconButton.',
  },
  cssProperties: {
    '--cosm-dialog-z-index': 'Modal stacking level.',
    '--cosm-dialog-max-width': 'Standard surface maximum width.',
    '--cosm-dialog-backdrop': 'Backdrop background.',
    '--cosm-dialog-surface': 'Surface background.',
    '--cosm-dialog-border': 'Surface border.',
    '--cosm-dialog-radius': 'Surface radius.',
    '--cosm-dialog-shadow': 'Surface shadow.',
    '--cosm-dialog-padding': 'Section spacing.',
  },
  keyboard: [
    { keys: ['Escape'], action: 'On web request close unless handled by a child or disabled.' },
    { keys: ['Tab', 'Shift+Tab'], action: 'Keep keyboard focus inside the modal.' },
    { keys: ['Android Back'], action: 'On Android request close unless disabled.' },
  ],
});
