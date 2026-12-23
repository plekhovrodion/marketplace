/** Keep focus trapped and the backdrop visible until the exit animation ends. */
export function closeDialog(dialog: HTMLDialogElement | null) {
  if (!dialog?.open || dialog.dataset.leaving) return;
  if (dialog.classList.contains("sheet-host")) {
    dialog.dispatchEvent(new Event("sheet-close"));
    return;
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dialog.close();
    return;
  }
  dialog.dataset.leaving = "true";
  const finish = () => {
    dialog.close();
    delete dialog.dataset.leaving;
  };
  const exit = dialog
    .getAnimations()
    .find(
      (a) =>
        a instanceof CSSAnimation && a.animationName.startsWith("cab-exit"),
    );
  if (exit) exit.finished.then(finish, finish);
  else finish();
}
