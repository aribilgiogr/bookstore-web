"use client";

import { useId, useRef } from "react";
import { useModalDialog } from "./useModalDialog";

export default function DeleteConfirmDialog({
  book,
  isDeleting,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(book);

  useModalDialog(dialogRef, isOpen, onClose, {
    allowBackdropDismiss: !isDeleting,
    preventClose: isDeleting,
  });

  return (
    <dialog
      ref={dialogRef}
      closedby={isDeleting ? "none" : "any"}
      aria-labelledby={titleId}
      className="w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl"
    >
      {book ? (
        <div className="p-5">
          <h1 id={titleId} className="text-lg font-semibold text-ink">
            Kitabı silmek istiyor musunuz?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            <strong className="font-semibold text-ink">{book.bookName}</strong>{" "}
            ({book.author}) kaydı MongoDB veritabanından kalıcı olarak silinecektir.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              disabled={isDeleting}
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onConfirm(book)}
              className="min-h-10 rounded-lg bg-rose px-4 py-2 text-sm font-medium text-rose-on transition-colors hover:bg-rose-hover disabled:opacity-60 cursor-pointer"
            >
              {isDeleting ? "Siliniyor..." : "Evet, Sil"}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
