---
'@joralvmel/cosmos-core': minor
'@joralvmel/cosmos-elements': minor
'@joralvmel/cosmos-react': minor
'@joralvmel/cosmos-angular': minor
'@joralvmel/cosmos-native': minor
'@joralvmel/cosmos-mcp': patch
---

Simplify the overlay APIs: Popover no longer exposes positioning and focus-policy knobs, and Dialog drops movement and numeric/full-width sizing. Pagination and Calendar were reviewed and keep their APIs unchanged.

Migration:

- Popover: remove `gap` (`gap` in HTML, `[gap]` in Angular). The trigger-to-panel distance is now the theme `space-sm` token (8 CSS pixels or native logical units by default), still measured to the arrow tip when `arrow` is set; `gap="0"` and custom distances are no longer available.
- Popover: remove `flip` and `shift`. Placement always moves to the opposite side when that reduces viewport/safe-area overflow (ties keep the requested side) and then shifts within the available bounds, which was the previous default. `flip={false}` / `shift={false}` no longer disable collision handling.
- Popover: remove `initialFocus` (`initial-focus`) and `restoreFocus` (`restore-focus`). Opening never moves focus (the previous default); if your content needs focus, move it yourself after the panel opens (on React Native, request accessibility focus on your own content). Closing by the trigger, Escape, the close button, `requestClose()` or Android Back always returns focus to the trigger when focus was inside the panel; `restoreFocus={false}` can no longer suppress this. Outside presses and unsolicited owner closes still never move focus.
- Popover keeps `open`, `defaultOpen`, `triggerMode`, `closable`, `closeLabel`, `arrow`, `side`, `align`, `closeOnEscape` and `closeOnOutsidePress`.
- Core: `PopoverScenario.fixture` gains `focusStart` and the `'panel'` focus expectation was removed from the shared Popover scenarios.
- Dialog: remove `movable` and its labels `moveControlsLabel`, `moveUpLabel`, `moveDownLabel`, `moveLeftLabel`, `moveRightLabel` and `moveCenterLabel` (`movable`, `move-controls-label`, `move-up-label`, `move-down-label`, `move-left-label`, `move-right-label`, `move-center-label` in HTML). Dialogs are always centered; header dragging, the movement controls and the `move-trigger`, `move-controls`, `move-up`, `move-down`, `move-left`, `move-right` and `move-center` CSS parts are gone. The core `dialogMovementScenarios` export and `DialogMovementScenario` type were removed, and `dialogLayoutScenarios` no longer covers `maxWidth`/`fullWidth` inputs.
- Dialog: remove `maxWidth` (`max-width`) and `fullWidth` (`full-width`). Use `size` (`sm` 400, `md` 640, `lg` 960) for the standard maximum width. On the web, replace a custom `maxWidth` with the `--cosm-dialog-max-width` custom property (for example `cosm-dialog { --cosm-dialog-max-width: 720px; }`) and `fullWidth` with `cosm-dialog::part(base) { width: 100%; }`. On React Native, use the surface `style`: `style={{ maxWidth: 720 }}` (still clamped to the viewport) or `style={{ width: '100%' }}`.
- Dialog keeps `presentation`, `size`, `responsiveFullscreen`, `closeLabel`, `closeOnEscape`, `closeOnAndroidBack`, `closeOnBackdropPress`, `initialFocusTarget` and `returnFocusTarget`.
- MCP: the bundled component data reflects the new Popover and Dialog contracts.
