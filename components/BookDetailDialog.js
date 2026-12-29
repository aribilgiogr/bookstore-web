"use client";

import { useEffect, useId, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { useModalDialog } from "./useModalDialog";

export default function BookDetailDialog({
  book,
  onClose,
  onEdit,
  onDelete,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(book);

  const [fetched, setFetched] = useState({ id: null, data: null, error: "" });
  const [copiedId, setCopiedId] = useState(null);

  useModalDialog(dialogRef, isOpen, onClose, { allowBackdropDismiss: true });

  useEffect(() => {
    const bookId = book?.id;
    if (!bookId) return;

    const controller = new AbortController();

    fetch(`/api/books/${bookId}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.message || "Kitap detayı alınamadı.");
        }
        setFetched({ id: bookId, data, error: "" });
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setFetched({
            id: bookId,
            data: null,
            error: error.message || "Güncel kayıt okunamadı.",
          });
        }
      });

    return () => controller.abort();
  }, [book?.id]);

  const hasResultForCurrent = Boolean(book?.id && fetched.id === book.id);
  const isLoading = Boolean(book?.id) && !hasResultForCurrent;
  const activeBook =
    hasResultForCurrent && fetched.data ? fetched.data : book;
  const fetchError = hasResultForCurrent ? fetched.error : "";
  const copied = Boolean(activeBook?.id && copiedId === activeBook.id);

  const handleCopyId = async () => {
    if (!activeBook?.id) return;
    try {
      await navigator.clipboard.writeText(activeBook.id);
      setCopiedId(activeBook.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === activeBook.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl"
    >
      {activeBook ? (
        <>
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-muted">Kitap Detayı</p>
              <h1 id={titleId} className="mt-0.5 break-words text-lg font-semibold text-ink">
                {activeBook.bookName}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Detay penceresini kapat"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                className="h-4 w-4"
              >
                <path strokeLinecap="round" d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
          </div>

          <div className="space-y-4 px-5 py-5">
            {fetchError ? (
              <div
                role="alert"
                className="rounded-lg border border-amber-line bg-amber-soft px-3 py-2 text-xs text-amber-ink"
              >
                Sunucudan güncel veri çekilemedi: {fetchError}
              </div>
            ) : null}

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-bg px-3.5 py-2.5">
                <dt className="text-xs text-ink-muted">Yazar</dt>
                <dd className="mt-0.5 text-sm font-medium text-ink">
                  {activeBook.author}
                </dd>
              </div>

              <div className="rounded-xl border border-line bg-bg px-3.5 py-2.5">
                <dt className="text-xs text-ink-muted">Kategori</dt>
                <dd className="mt-1">
                  <span className="inline-block rounded-md border border-accent-soft bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-ink">
                    {activeBook.category}
                  </span>
                </dd>
              </div>

              <div className="rounded-xl border border-line bg-bg px-3.5 py-2.5">
                <dt className="text-xs text-ink-muted">Fiyat</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-sage-ink">
                  {formatPrice(activeBook.price)}
                </dd>
              </div>

              <div className="rounded-xl border border-line bg-bg px-3.5 py-2.5">
                <dt className="text-xs text-ink-muted">Kaynak Durumu</dt>
                <dd className="mt-0.5 text-xs font-medium text-ink">
                  {isLoading ? "Sunucudan doğrulanıyor..." : "Güncel (GET /api/books/{id})"}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-line bg-bg px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-ink-muted">Kayıt Kimliği (ObjectId)</span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
                >
                  {copied ? "Kopyalandı ✓" : "Kopyala"}
                </button>
              </div>
              <p className="mt-1 break-all font-mono text-xs text-ink">
                {activeBook.id}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => {
                  dialogRef.current?.close();
                  onDelete(activeBook);
                }}
                className="min-h-10 rounded-lg border border-rose-line bg-rose-soft px-3.5 py-2 text-sm font-medium text-rose-ink transition-colors hover:opacity-90 cursor-pointer"
              >
                Sil
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="min-h-10 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted cursor-pointer"
                >
                  Kapat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dialogRef.current?.close();
                    onEdit(activeBook);
                  }}
                  className="min-h-10 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-on transition-colors hover:bg-accent-hover cursor-pointer"
                >
                  Düzenle
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
