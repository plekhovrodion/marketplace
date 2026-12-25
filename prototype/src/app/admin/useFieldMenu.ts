import { useLayoutEffect, type RefObject } from "react";

export function useFieldMenu(
  trigger: RefObject<HTMLElement | null>,
  menu: RefObject<HTMLElement | null>,
  open: boolean,
  setOpen: (value: boolean) => void,
) {
  useLayoutEffect(() => {
    const list = menu.current,
      button = trigger.current;
    if (!open || !list || !button) return;
    const place = () => {
      const r = button.getBoundingClientRect();
      const below = window.innerHeight - r.bottom - 16;
      const above = r.top - 16;
      list.style.width = r.width + "px";
      const option = list.querySelector<HTMLElement>('[role="option"]');
      const rowHeight = option?.offsetHeight || 56;
      const padding = 2 * parseFloat(getComputedStyle(list).paddingTop);
      const up =
        below < Math.min(list.scrollHeight, 5 * rowHeight + padding) &&
        above > below;
      const available = up ? above : below;
      const rows = Math.max(
        1,
        Math.min(5, Math.floor((available - padding) / rowHeight)),
      );
      Object.assign(list.style, {
        left: r.left + "px",
        top: up ? "auto" : r.bottom + 8 + "px",
        bottom: up ? window.innerHeight - r.top + 8 + "px" : "auto",
        maxHeight:
          Math.min(rows * rowHeight + padding, Math.max(60, available)) + "px",
      });
    };
    list.showPopover();
    place();
    const outside = (e: Event) => {
      if (
        e.target instanceof Node &&
        !list.contains(e.target) &&
        !button.contains(e.target)
      )
        setOpen(false);
    };
    const scrolled = (event: Event) => {
      const target = event.target;
      if (
        target === document ||
        (target instanceof Element &&
          target.contains(button) &&
          !list.contains(target))
      )
        setOpen(false);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("scroll", scrolled, true);
    window.addEventListener("resize", place);
    return () => {
      if (list.matches(":popover-open")) list.hidePopover();
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", place);
    };
  }, [open, trigger, menu, setOpen]);
}
