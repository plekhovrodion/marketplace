"use client";

import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { useMobile, useTouchControls } from "@/lib/useMobile";
import { dismiss } from "./dismiss";
import { Drawer, DrawerContent, DrawerTitle } from "./ui/drawer";

type Props = ComponentPropsWithRef<"dialog"> & {
  touchSheet?: boolean;
  dismissible?: boolean;
  showOnMount?: boolean;
};

// Keep showModal(), focus restoration and nested dialogs on the same DOM node.
export function ResponsiveDialog({
  ref,
  children,
  className,
  touchSheet = false,
  dismissible = true,
  showOnMount,
  ...props
}: Props) {
  const host = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => host.current!, []);
  const touch = useTouchControls();
  const mobile = useMobile() || (touchSheet && touch);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const dialog = host.current!;
    if (showOnMount && !dialog.open) dialog.showModal();
    if (!mobile) return;
    const sync = () => setOpen(dialog.open);
    const hide = () => setOpen(false);
    sync();
    // Older mobile browsers support showModal but not the dialog toggle event.
    const observer = new MutationObserver(sync);
    observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    dialog.addEventListener("sheet-close", hide);
    return () => {
      observer.disconnect();
      dialog.removeEventListener("sheet-close", hide);
    };
  }, [mobile, showOnMount]);

  useLayoutEffect(() => {
    if (!mobile || open || !host.current?.open) return;
    const dialog = host.current;
    let cancelled = false;
    // Wait for Vaul's exit animation before removing the native focus trap.
    const frame = requestAnimationFrame(() => {
      const panel = dialog.querySelector(
        '[data-slot="drawer-content"][data-state="closed"]',
      );
      Promise.allSettled(
        (panel?.getAnimations() ?? []).map((animation) => animation.finished),
      ).then(() => {
        if (!cancelled && dialog.open) dialog.close();
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [mobile, open]);

  return (
    <dialog {...props} ref={host} className={mobile ? "sheet-host" : className}>
      {mobile ? (
        <Drawer
          open={open}
          // Native dialog owns focus trapping and scroll locking.
          modal={false}
          onOpenChange={setOpen}
          handleOnly
          dismissible={dismissible}
          noBodyStyles
          repositionInputs={false}
        >
          <DrawerContent
            aria-describedby={props["aria-describedby"]}
            {...(props["aria-labelledby"]
              ? { "aria-labelledby": props["aria-labelledby"] }
              : {})}
            onEscapeKeyDown={(event) => {
              event.preventDefault();
              if (
                dismissible &&
                host.current?.dispatchEvent(
                  new Event("cancel", { cancelable: true }),
                )
              )
                setOpen(false);
            }}
          >
            <DrawerTitle asChild>
              <span className="sheet-title">
                {props["aria-label"] || "Диалог"}
              </span>
            </DrawerTitle>
            <div className={className} data-sheet-panel="">
              {children}
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        children
      )}
    </dialog>
  );
}

export function ResponsivePopup({
  children,
  className,
  label,
  onClose,
  backdrop,
}: {
  children: ReactNode;
  className: string;
  label: string;
  onClose: () => void;
  backdrop?: React.RefObject<HTMLDivElement | HTMLDialogElement | null> | true;
}) {
  const mobile = useMobile();
  const setBackdrop = (element: HTMLDialogElement | HTMLDivElement | null) => {
    if (backdrop && backdrop !== true) backdrop.current = element;
  };
  if (mobile)
    return (
      <ResponsiveDialog
        ref={setBackdrop}
        showOnMount
        className={className}
        aria-label={label}
        onClose={onClose}
      >
        {children}
      </ResponsiveDialog>
    );
  const panel = (
    <div
      className={className}
      role="dialog"
      aria-modal={backdrop ? true : undefined}
      aria-label={label}
    >
      {children}
    </div>
  );
  if (!backdrop) return panel;
  return (
    <div
      ref={setBackdrop}
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          if (backdrop === true) onClose();
          else dismiss(event.currentTarget, onClose);
        }
      }}
    >
      {panel}
    </div>
  );
}
