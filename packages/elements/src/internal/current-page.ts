/**
 * Private composition channel used by `cosm-pagination` to mark its current page button with
 * `aria-current="page"`. It is not exported from the package: Button has no public current-page API.
 */
const currentPages = new WeakSet<Element>();

/** Whether a composed button represents the current page. */
export const isCurrentPage = (element: Element): boolean => currentPages.has(element);

/** Marks or unmarks a composed button as the current page and schedules its update. */
export function setCurrentPage(
  element: Element & { requestUpdate(): void },
  current: boolean
): void {
  if (currentPages.has(element) === current) return;
  if (current) currentPages.add(element);
  else currentPages.delete(element);
  element.requestUpdate();
}
