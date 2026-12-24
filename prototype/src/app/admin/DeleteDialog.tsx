import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { useEffect, useRef, useState } from "react";
import { Button, CloseButton } from "@/components/Button";
import { closeDialog } from "./motion";

type Props = {
  title: string;
  description: string;
  onDelete: () => void | Promise<void>;
  onClose: () => void;
};

export default function DeleteDialog({
  title,
  description,
  onDelete,
  onClose,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const cancel = () => {
    if (!busy) closeDialog(ref.current);
  };
  return (
    <ResponsiveDialog
      dismissible={!busy}
      ref={ref}
      className="cab-dialog cab-confirm"
      aria-labelledby="delete-title"
      aria-describedby="delete-description"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
    >
      <CloseButton onClick={cancel} />
      <h2 id="delete-title">{title}</h2>
      <p id="delete-description">{description}</p>
      <div className="cab-confirm-buttons">
        <Button variant="gray" disabled={busy} onClick={cancel}>
          Отменить
        </Button>
        <Button
          variant="gray"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onDelete();
            } finally {
              closeDialog(ref.current);
            }
          }}
        >
          Удалить
        </Button>
      </div>
    </ResponsiveDialog>
  );
}
