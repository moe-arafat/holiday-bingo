"use client";

import { useEffect, useRef } from "react";

export function ResetDialog({
  open,
  pending,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="pixel-dialog" onClose={onCancel} aria-labelledby="reset-title">
      <h3 id="reset-title">Reset your card?</h3>
      <p>
        This clears every goal, every mark, and the shuffle. You can write a new
        card. There is no reshuffle.
      </p>
      <p>
        <a className="pixel-btn gold" href="/api/export" download>
          Download a backup first
        </a>
      </p>
      <div className="actions">
        <button type="button" className="pixel-btn ghost" onClick={onCancel} disabled={pending}>
          Keep card
        </button>
        <button type="button" className="pixel-btn red" onClick={onConfirm} disabled={pending}>
          Reset card
        </button>
      </div>
    </dialog>
  );
}
