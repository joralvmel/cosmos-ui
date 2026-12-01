---
'@joralvmel/cosmos-core': minor
'@joralvmel/cosmos-elements': minor
'@joralvmel/cosmos-react': minor
'@joralvmel/cosmos-angular': minor
'@joralvmel/cosmos-native': minor
'@joralvmel/cosmos-mcp': patch
---

Simplify the Button and Icon APIs: Icon gets one `color` prop, a semantic `variant` (`outline` or `filled`) and becomes informative only with a nonempty `label`, and Button no longer exposes Pagination's current-page semantics.

Migration:

- Icon: remove `decorative`. An icon is decorative unless it has a nonempty trimmed `label`; keep `label` only on icons that convey meaning (`<Icon icon={house} label="Home" />`). Empty or whitespace-only labels no longer throw; they leave the icon decorative.
- Icon: replace `stroke` with `color` (default `currentColor`). `color` paints the outline and nodes whose fill is `currentColor`; it accepts a platform-supported color and rejects URLs, `javascript:`, declarations, backslashes and control characters. On native, `currentColor` follows the parent control or `theme.colors.fg`.
- Icon: new `variant` prop, `outline` (default, current look) or `filled`, reflected as the `variant` attribute on `<cosm-icon>` and available as an Angular input. `filled` fills the icon shapes with the same resolved `color` as the outline, for example a favorite star or heart (`<Icon icon={heart} variant="filled" />`); explicit node fills in the definition, such as `none` cut-outs, still win.
- Icon: remove `fill` and `strokeWidth` (`fill`/`stroke-width` attributes on `<cosm-icon>`). Replace `fill="currentColor"` (or a fill matching the icon color) with `variant="filled"`, and drop `fill="none"`, which is the default `outline`. A fill color different from the outline is no longer supported. Icons always use the standard outline width of 2.
- Button: remove `currentPage` (`current-page` in HTML, `[currentPage]` in Angular). Use Pagination, which keeps `aria-current="page"` on the web and selected state on native for its current page.
- MCP: the bundled component data reflects the new Button and Icon contracts, including the Icon `variant`.
