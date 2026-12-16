"use client";

import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from "react";

type Props = Omit<ComponentPropsWithoutRef<"input">, "value" | "onChange" | "type"> & {
  value: string;
  onValueChange: (value: string) => void;
};

function format(digits: string) {
  if (!digits) return "";
  const number = digits.slice(1, 11);
  let out = "+7";
  if (number.length) out += " (" + number.slice(0, 3);
  if (number.length >= 3) out += ")";
  if (number.length > 3) out += " " + number.slice(3, 6);
  if (number.length > 6) out += "-" + number.slice(6, 8);
  if (number.length > 8) out += "-" + number.slice(8, 10);
  return out;
}

function caretAfterDigits(value: string, count: number) {
  if (count <= 1) return Math.min(2, value.length);
  let seen = 0;
  for (let i = 0; i < value.length; i++) {
    if (/\d/.test(value[i]) && ++seen === count) {
      return value[i + 1] === ")" ? i + 2 : i + 1;
    }
  }
  return value.length;
}

/** Russian phone mask with digit-aware editing, paste and autofill. */
export function PhoneInput({ value, onValueChange, onFocus, onBlur, ...props }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    const field = input.current;
    if (caret.current != null && field && field === document.activeElement) {
      field.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  });

  return <input {...props} ref={input} type="tel" inputMode="tel" value={value}
    onFocus={(event) => {
      if (!value) onValueChange("+7");
      onFocus?.(event);
    }}
    onBlur={(event) => {
      if (value === "+7") onValueChange("");
      onBlur?.(event);
    }}
    onChange={(event) => {
      const raw = event.target.value;
      const end = event.target.selectionStart ?? raw.length;
      let digits = raw.replace(/\D/g, "");
      let count = raw.slice(0, end).replace(/\D/g, "").length;
      if (digits && !/^[78]/.test(digits)) {
        digits = "7" + digits;
        count++;
      }
      const next = format(digits);
      const pos = caretAfterDigits(next, count);
      // Restore the caret even when non-digit input leaves the value unchanged.
      event.target.value = next;
      event.target.setSelectionRange(pos, pos);
      caret.current = pos;
      onValueChange(next);
    }}
    onKeyDown={(event) => {
      if (event.key !== "Backspace" && event.key !== "Delete") return;
      const field = event.currentTarget;
      const start = field.selectionStart ?? 0;
      const end = field.selectionEnd ?? start;
      if (start !== end) return; // Let normal selection replacement run through onChange.
      event.preventDefault();
      const digits = value.replace(/\D/g, "");
      const count = value.slice(0, start).replace(/\D/g, "").length;
      const index = event.key === "Backspace" ? count - 1 : count;
      if (index < 1) {
        if (digits.length <= 1) onValueChange("");
        return;
      }
      if (index >= digits.length) return;
      const next = format(digits.slice(0, index) + digits.slice(index + 1));
      caret.current = caretAfterDigits(next, event.key === "Backspace" ? count - 1 : count);
      onValueChange(next);
    }}
  />;
}
