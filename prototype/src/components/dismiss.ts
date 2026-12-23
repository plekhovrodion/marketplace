/** Keep the dialog mounted until its exit transition finishes. */
export function dismiss(element: HTMLElement | null, close?: () => void) {
  if (!element || element.dataset.closing) return;
  if (element.classList.contains("sheet-host")) {
    element.dispatchEvent(new Event("sheet-close"));
    return;
  }
  const finish = close ?? (() => {
    if (element instanceof HTMLDialogElement && element.open) element.close();
  });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
  element.dataset.closing = "true";
  const animation = element.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 150, easing: "ease-in", fill: "forwards",
  });
  animation.onfinish = finish;
}
