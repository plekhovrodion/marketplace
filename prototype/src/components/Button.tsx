import Link from "next/link";
import type { ComponentPropsWithRef, RefObject } from "react";
import { asset } from "@/lib/base";
import { IChevron, IClose } from "./icons";

type NativeProps = ComponentPropsWithRef<"button">;
type Style = {
  variant?: "primary" | "gray" | "outline" | "white" | "link" | "plain";
  large?: boolean;
  block?: boolean;
  className?: string;
};

function buttonClasses({ variant = "primary", large, block, className }: Style) {
  if (variant === "plain") return className;
  if (variant === "link") return ["link", className].filter(Boolean).join(" ");
  return ["btn", `btn-${variant}`, large && "btn-lg", block && "btn-block", className].filter(Boolean).join(" ");
}

export function Button({ variant, large, block, className, type = "button", ...props }: NativeProps & Style) {
  return <button type={type} className={buttonClasses({ variant, large, block, className })} {...props} />;
}

export function SubmitApplicationButton({ sending, ...props }: NativeProps & { sending: boolean }) {
  return <Button {...props} large block className="booking-submit" disabled={sending} aria-busy={sending}>Отправить заявку</Button>;
}

export function ButtonLink({ variant, large, block, className, ...props }: ComponentPropsWithRef<typeof Link> & Style) {
  return <Link className={buttonClasses({ variant, large, block, className })} {...props} />;
}

export function AddressButton(props: Omit<NativeProps & Style, "children">) {
  return <Button {...props}>Указать свой адрес</Button>;
}

export function CloseButton({ onClick, label = "Закрыть" }: {
  onClick?: () => void;
  label?: string;
}) {
  return (
    <Button variant="plain" className="modal-close" aria-label={label}
      onClick={onClick ?? ((e) => e.currentTarget.closest("dialog")?.close())}>
      <img src={asset("/club/close.svg")} width={24} height={24} alt="" />
    </Button>
  );
}

export function ClearButton({ input, onClear }: { input: RefObject<HTMLInputElement | null>; onClear: () => void }) {
  const clear = () => {
    onClear();
    input.current?.focus();
  };
  return (
    <Button variant="plain" className="field-clear" aria-label="Очистить" onClick={clear}>
      <IClose />
    </Button>
  );
}

export function BackButton({ label, ...props }: Pick<NativeProps, "onClick" | "className"> & { label: string }) {
  return (
    <Button variant="plain" aria-label={label} {...props}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
    </Button>
  );
}

export function ArrowButton({ direction, label, ...props }: Pick<NativeProps, "onClick" | "className" | "disabled"> & {
  direction: "left" | "right";
  label: string;
}) {
  return (
    <Button variant="plain" aria-label={label} {...props}>
      <IChevron dir={direction} />
    </Button>
  );
}

export function Chip({ selected, active, className, ...props }: NativeProps & { selected?: boolean; active?: boolean }) {
  const expanded = props["aria-expanded"] === true || props["aria-expanded"] === "true";
  const classes = ["chip", selected && "chip-on", active && "chip-out", expanded && "chip-open", className];
  return <Button variant="plain" className={classes.filter(Boolean).join(" ")} aria-pressed={selected} {...props} />;
}

export function ChipLink({ className, ...props }: ComponentPropsWithRef<typeof Link>) {
  return <ButtonLink variant="plain" className={["chip", className].filter(Boolean).join(" ")} {...props} />;
}
