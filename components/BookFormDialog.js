"use client";

import { useId, useMemo, useRef, useState } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/format";
import { useModalDialog } from "./useModalDialog";

function validateField(name, value) {
  const text = typeof value === "string" ? value.trim() : "";

  if (name === "bookName") {
    if (!text) return "Kitap adı boş bırakılamaz.";
    if (text.length > 150) return "Kitap adı en fazla 150 karakter olabilir.";
    return "";
  }

  if (name === "author") {
    if (!text) return "Yazar adı boş bırakılamaz.";
    if (text.length > 120) return "Yazar adı en fazla 120 karakter olabilir.";
    return "";
  }

  if (name === "category") {
    if (!text) return "Kategori alanı boş bırakılamaz.";
    if (text.length > 80) return "Kategori en fazla 80 karakter olabilir.";
    return "";
  }

  if (name === "price") {
    if (!text) return "Geçerli bir fiyat giriniz.";
    const parsed = Number(text.replace(",", "."));
    if (!Number.isFinite(parsed)) return "Fiyat sayısal bir değer olmalıdır.";
    if (parsed < 0) return "Fiyat 0 veya daha büyük olmalıdır.";
    if (parsed > 1_000_000) return "Fiyat 1.000.000 TL sınırını aşmamalıdır.";
    return "";
  }

  return "";
}

function getInitialValues(book) {
  if (!book) {
    return { bookName: "", author: "", category: "", price: "" };
  }
  return {
    bookName: book.bookName ?? "",
    author: book.author ?? "",
    category: book.category ?? "",
    price: book.price !== undefined && book.price !== null ? String(book.price) : "",
  };
}

export default function BookFormDialog({
  isOpen,
  book,
  categories,
  isSubmitting,
  serverError,
  onSubmit,
  onClose,
}) {
  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const titleId = useId();
  const categoryListId = useId();
  const fieldPrefix = useId();

  const isEditMode = Boolean(book?.id);
  const [values, setValues] = useState(() => getInitialValues(book));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  useModalDialog(dialogRef, isOpen, onClose, {
    allowBackdropDismiss: !isSubmitting,
    preventClose: isSubmitting,
  });

  const categorySuggestions = useMemo(() => {
    const merged = new Set([...categories, ...DEFAULT_CATEGORIES]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b, "tr"));
  }, [categories]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));

    // Clear existing errors as soon as the field becomes valid (never nag while typing)
    if (errors[name]) {
      const nextError = validateField(name, value);
      if (!nextError) {
        setErrors((prev) => {
          const copy = { ...prev };
          delete copy[name];
          return copy;
        });
      }
    }
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextError = validateField(name, value);
    setErrors((prev) => {
      if (!nextError) {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      }
      return { ...prev, [name]: nextError };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const fieldNames = ["bookName", "author", "category", "price"];
    const nextErrors = {};
    for (const name of fieldNames) {
      const message = validateField(name, values[name]);
      if (message) nextErrors[name] = message;
    }

    setTouched({ bookName: true, author: true, category: true, price: true });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      const firstInvalidName = fieldNames.find((name) => nextErrors[name]);
      const firstField = formRef.current?.elements.namedItem(firstInvalidName);
      if (firstField && typeof firstField.focus === "function") {
        firstField.focus();
      }
      return;
    }

    const payload = {
      bookName: values.bookName.trim(),
      author: values.author.trim(),
      category: values.category.trim(),
      price: Math.round(Number(values.price.replace(",", ".")) * 100) / 100,
    };

    const result = await onSubmit(payload);
    if (result?.fieldErrors) {
      setErrors(result.fieldErrors);
      const firstServerInvalid = fieldNames.find(
        (name) => result.fieldErrors[name]
      );
      const firstField =
        formRef.current?.elements.namedItem(firstServerInvalid);
      if (firstField && typeof firstField.focus === "function") {
        firstField.focus();
      }
    }
  };

  const handleRequestClose = () => {
    if (isSubmitting) return;
    dialogRef.current?.close();
  };

  const inputBaseClass =
    "w-full min-h-11 rounded-lg border border-line-strong bg-bg px-3 py-2 text-ink placeholder:text-ink-muted/75 transition-colors focus:border-accent";

  return (
    <dialog
      ref={dialogRef}
      closedby={isSubmitting ? "none" : "any"}
      aria-labelledby={titleId}
      className="w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h1 id={titleId} className="text-lg font-semibold text-ink">
          {isEditMode ? "Kitabı Düzenle" : "Yeni Kitap Ekle"}
        </h1>
        <button
          type="button"
          onClick={handleRequestClose}
          disabled={isSubmitting}
          aria-label="Pencereyi kapat"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50 cursor-pointer"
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

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 px-5 py-5"
      >
        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-line bg-rose-soft px-3 py-2.5 text-sm text-rose-ink"
          >
            <span aria-hidden="true" className="mt-0.5 font-bold">
              !
            </span>
            <span>{serverError}</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${fieldPrefix}-bookName`} className="text-sm font-medium text-ink">
            Kitap Adı <span aria-hidden="true" className="text-rose">*</span>
          </label>
          <input
            id={`${fieldPrefix}-bookName`}
            name="bookName"
            type="text"
            required
            maxLength={150}
            autoFocus
            enterKeyHint="next"
            placeholder="Örn. İnce Memed"
            value={values.bookName}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={touched.bookName && errors.bookName ? "true" : "false"}
            aria-describedby={
              touched.bookName && errors.bookName
                ? `${fieldPrefix}-bookName-error`
                : undefined
            }
            className={inputBaseClass}
          />
          {touched.bookName && errors.bookName ? (
            <p
              id={`${fieldPrefix}-bookName-error`}
              className="text-xs font-medium text-rose-ink"
            >
              <span aria-hidden="true">⚠ </span>
              {errors.bookName}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${fieldPrefix}-author`} className="text-sm font-medium text-ink">
            Yazar <span aria-hidden="true" className="text-rose">*</span>
          </label>
          <input
            id={`${fieldPrefix}-author`}
            name="author"
            type="text"
            required
            maxLength={120}
            enterKeyHint="next"
            placeholder="Örn. Yaşar Kemal"
            value={values.author}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={touched.author && errors.author ? "true" : "false"}
            aria-describedby={
              touched.author && errors.author
                ? `${fieldPrefix}-author-error`
                : undefined
            }
            className={inputBaseClass}
          />
          {touched.author && errors.author ? (
            <p
              id={`${fieldPrefix}-author-error`}
              className="text-xs font-medium text-rose-ink"
            >
              <span aria-hidden="true">⚠ </span>
              {errors.author}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldPrefix}-category`} className="text-sm font-medium text-ink">
              Kategori <span aria-hidden="true" className="text-rose">*</span>
            </label>
            <input
              id={`${fieldPrefix}-category`}
              name="category"
              type="text"
              required
              maxLength={80}
              list={categoryListId}
              enterKeyHint="next"
              placeholder="Örn. Roman"
              value={values.category}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={touched.category && errors.category ? "true" : "false"}
              aria-describedby={
                touched.category && errors.category
                  ? `${fieldPrefix}-category-error`
                  : undefined
              }
              className={inputBaseClass}
            />
            <datalist id={categoryListId}>
              {categorySuggestions.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
            {touched.category && errors.category ? (
              <p
                id={`${fieldPrefix}-category-error`}
                className="text-xs font-medium text-rose-ink"
              >
                <span aria-hidden="true">⚠ </span>
                {errors.category}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldPrefix}-price`} className="text-sm font-medium text-ink">
              Fiyat (₺) <span aria-hidden="true" className="text-rose">*</span>
            </label>
            <input
              id={`${fieldPrefix}-price`}
              name="price"
              type="number"
              inputMode="decimal"
              required
              min="0"
              step="0.01"
              enterKeyHint="done"
              placeholder="Örn. 249.90"
              value={values.price}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={touched.price && errors.price ? "true" : "false"}
              aria-describedby={
                touched.price && errors.price
                  ? `${fieldPrefix}-price-error`
                  : undefined
              }
              className={inputBaseClass}
            />
            {touched.price && errors.price ? (
              <p
                id={`${fieldPrefix}-price-error`}
                className="text-xs font-medium text-rose-ink"
              >
                <span aria-hidden="true">⚠ </span>
                {errors.price}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={handleRequestClose}
            disabled={isSubmitting}
            className="min-h-10 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-10 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-on transition-colors hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting
              ? "Kaydediliyor..."
              : isEditMode
                ? "Değişiklikleri Kaydet"
                : "Kitabı Ekle"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
