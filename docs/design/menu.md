# Menu

## Accepted scope

`Menu` presents a structured collection of actions and real links from a consumer-supplied
accessible button trigger. It uses the stable `Popover` component for the anchored web/native
surface and its collision handling; the requested position is always bottom-start and is not
configurable.

Included:

- Stable item IDs, labels, optional disabled state and decorative icons.
- Action entries, web links, and separators. Web links render as real anchors. Native link
  activation emits its destination; the application owns navigation.
- Controlled `open` / initial `defaultOpen` state and an `openChange` proposal.
- Item activation with the item ID and, for links, its destination.
- Semantic `sm | md | lg` size, default `md`, and one token-themed surface.
- Menu/menuitem/separator semantics, trigger expanded state, roving focus, keyboard navigation,
  disabled items that remain focusable but cannot activate on web, and typeahead by label.
- Opening focuses the first item; ArrowUp from the trigger opens at the last item. Escape and
  Tab follow the accepted menu behavior. Committed closure restores focus only when appropriate;
  outside presses keep their target interaction and never steal its focus. Android Back requests
  closure on native Android.
- Empty menus are valid and remain dismissible.
- Targeted web CSS parts and menu-scoped custom properties; targeted React Native style hooks.

Deferred/excluded: checkable items, submenus, context menus, menubars, rich interactive item
contents, configurable placement, consumer-defined placement algorithms, and new dependencies.

## API decisions and rationale

| API | Consumer need | Why existing API is insufficient | Accessibility/platform impact |
| --- | --- | --- | --- |
| `items: MenuItems` | Declare ordered actions and links as data with stable identity, text, disabled state, separators and decorative icons. | Slots alone cannot provide consistent keyboard ordering, typeahead, IDs or link/action distinction across platforms. | Web renders menuitem/menuitem-disabled semantics and real anchors; native exposes accessible pressable menu items and returns link destinations for app navigation. IDs must be unique and nonempty; labels must be nonempty; separators do not activate. |
| `open` | Let an owner synchronize visibility. | A menu has state the consumer may need to coordinate with other controls. | Supplied `false` is controlled; owner updates do not emit proposals. |
| `defaultOpen` | Initialize autonomous visibility without controlling later changes. | `open` alone cannot express initial state while preserving autonomous interaction. | Ignored when `open` is supplied; later changes do not reset state. |
| `openChange({ open })` | Let the owner accept or refuse a proposed visibility transition. | The owner otherwise cannot learn about trigger, keyboard, action, outside or Back dismissal. | Proposal only, not a committed-state notification; DOM bubbles/composes and adapters forward the original event/detail. |
| `itemActivate({ id, destination? })` | Route an activated action or link using stable identity and optional destination. | A generic open event cannot identify which menu entry was used. | Disabled items and separators never activate. Web links retain native anchor navigation; native emits `destination` and leaves navigation to the application. |
| `size: sm | md | lg` (default `md`) | Match menu row density to neighboring controls using established semantic sizes. | Theme tokens alone cannot express a consumer's semantic density choice. | Rows retain usable focus and touch affordances; native rows have at least 44pt touch targets. |
| Web `trigger` slot | Place and name a button using consumer-owned content and styling. | A built-in trigger would constrain the consumer's accessible name and visual treatment. | The consumer supplies an accessible button; Menu adds menu-button state and controls semantics without replacing its name. |
| Native `trigger` render prop | Compose an accessible native button while receiving the press callback and expanded state. | Native cannot slot arbitrary Web Component content or safely clone a consumer button. | Keeps the consumer's label and control semantics, provides `accessibilityState.expanded`, and supplies its stable native ID so Menu can label the popup from the trigger. Consumers forward the render props to their button. |
| Default web content slot | Keep the component's consumer-owned trigger separate from its generated item collection. | A content slot cannot replace the structured items API. | No rich interactive item content is accepted; labels remain the accessible item names. |
| CSS parts `trigger`, `surface`, `item`, `icon`, `separator` | Target the supported trigger wrapper, one surface, menu rows, decorative icons and separators. | Global selectors and internal structure are not stable styling contracts. | Parts expose no extra semantics or focus behavior. |
| `--cosm-menu-*` properties | Tune the menu surface, border, shadow and item spacing within the token-based visual system. | Parts target elements but cannot set reusable component-level values. | Custom properties affect visuals only and cannot alter keyboard or accessibility behavior. |
| Native `triggerStyle`, `surfaceStyle`, `itemStyle`, `iconStyle`, `separatorStyle` | Apply platform-appropriate styles to the same named pieces. | Web parts/custom properties do not apply to React Native styles. | Styles cannot remove accessible names, states or the 44pt touch target. |

No separate placement, variant, tone, action callback, label slot, item-content slot, or styling
algorithm prop is introduced.

## Visual specification

Anatomy: consumer trigger; one anchored surface; vertical menu rows with an optional decorative
icon and text label; separators between groups. The surface is placed bottom-start through
`Popover` and flips/shifts to remain within available viewport or safe-area bounds.

Use the theme background, foreground, border, radius, shadow, spacing and text tokens only. The
menu surface is a single continuous surface. `size` changes row padding and text scale using
`--cosm-control-sm`, `--cosm-control-md`, `--cosm-control-lg`, `--cosm-space-*` and
`--cosm-text-*`. Hover and active feedback use semantic interactive/subtle tokens. Focus-visible
uses the shared focus ring. Disabled entries remain readable and focusable, with disabled
foreground treatment and no activation. Separators use the subtle border token. Decorative icons
inherit the row foreground and never contribute to the accessible name. Respect reduced motion;
no animation is required.

Items follow the Listbox option states: enabled items use `neutral-2` on pointer hover
(hover-capable devices only) and keyboard focus, with the inset `focus-ring` outline of Listbox
options; pressed items use `primary-subtle`. Disabled items get no hover or pressed surface. Native
uses `primary-subtle` for the pressed surface.

On native, obtain all colors, spacing and type values from `useTheme()`. Apply the approved
style hooks without allowing an override to reduce the minimum touch target.

## Acceptance scenarios

1. Closed by default; `defaultOpen` initializes autonomous state, while controlled `open={false}`
   overrides it and prop synchronization makes no proposal.
2. Trigger activation proposes open, then focuses the first menu item after an accepted/committed
   open. ArrowUp on a closed trigger opens at the last item; ArrowDown opens at the first.
3. Arrow keys wrap across actionable menu items, including disabled items; separators are skipped.
   Home/End focus the first/last item. Case-insensitive label typeahead focuses matching items.
4. Enter/Space activates only the focused enabled action/link; activation emits stable ID and
   destination for a link, proposes close, and web links remain real anchors.
5. Disabled items can receive focus on web but cannot activate. Separators and disabled items
   never emit activation.
6. Escape proposes close; Tab/Shift+Tab leave naturally and a committed closure restores focus
   only when focus was in the menu. Outside presses retain their interaction and focus.
7. Empty menus remain openable and can be dismissed by Escape, outside press, Tab or Android Back.
8. Native Back proposes closure on Android. Native link activation emits its destination without
   navigating. Native rows retain at least 44pt touch targets.
9. The menu remains a single token-themed surface at all sizes in light/dark modes and built-in
   themes; bottom-start collision handling is inherited from stable `Popover`.
