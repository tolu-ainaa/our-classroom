/** Finds an element that must be on the page. */
export function find<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Nothing on the page matches ${selector}`);
  return element;
}
