"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Button } from "./button";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface Request extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

let current: Request | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function confirm(options: ConfirmOptions): Promise<boolean> {
  current?.resolve(false);
  return new Promise((resolve) => {
    current = { ...options, resolve };
    emit();
  });
}

function settle(ok: boolean) {
  const req = current;
  current = null;
  emit();
  req?.resolve(ok);
}

export function ConfirmHost() {
  const req = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (req && !dialog.open) dialog.showModal();
    if (!req && dialog.open) dialog.close();
  }, [req]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        settle(false);
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) settle(false);
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-md border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-ink/40"
    >
      {req && (
        <div className="flex flex-col gap-6 p-6">
          <div className="flex flex-col gap-2">
            <h2 id="confirm-title" className="text-h2">
              {req.title}
            </h2>
            {req.description && <p className="text-body-sm text-ink-muted">{req.description}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => settle(false)}>
              {req.cancelText ?? "Huỷ"}
            </Button>
            <Button variant={req.danger ? "danger" : "primary"} onClick={() => settle(true)} autoFocus>
              {req.confirmText ?? "Đồng ý"}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}
