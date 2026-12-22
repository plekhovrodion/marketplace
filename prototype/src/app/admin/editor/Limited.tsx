import type { ComponentProps } from "react";

function Count({ value, maxLength }: { value: unknown; maxLength: number }) {
  return (
    <span className="cab-count" aria-hidden="true">
      {String(value ?? "").length} / {maxLength}
    </span>
  );
}

export function LimitedInput(props: ComponentProps<"input">) {
  if (!props.maxLength) return <input {...props} />;
  return (
    <span className="cab-limited">
      <input {...props} />
      <Count value={props.value} maxLength={props.maxLength} />
    </span>
  );
}

export function LimitedTextarea(
  props: ComponentProps<"textarea"> & { maxLength: number },
) {
  return (
    <span className="cab-limited">
      <textarea {...props} />
      <Count value={props.value} maxLength={props.maxLength} />
    </span>
  );
}
