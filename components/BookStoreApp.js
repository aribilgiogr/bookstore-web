"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatPrice } from "@/lib/format";
import BookDetailDialog from "./BookDetailDialog";
import BookFormDialog from "./BookFormDialog";
import BooksTable from "./BooksTable";
import DeleteConfirmDialog from "./DeleteConfirmDialog";
import ThemeToggle from "./ThemeToggle";

const SORT_OPTIONS = [
  { value: "bookName:asc", label: "Kitap Adı (A → Z)" },
  { value: "bookName:desc", label: "Kitap Adı (Z → A)" },
  { value: "author:asc", label: "Yazar (A → Z)" },
  { value: "category:asc", label: "Kategori (A → Z)" },
  { value: "price:asc", label: "Fiyat (Artan)" },
  { value: "price:desc", label: "Fiyat (Azalan)" },
];

export default function BookStoreApp() {
  const [books, setBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [gatewayHealth, setGatewayHealth] = useState({
    checked: false,
    connected: false,
    gatewayUrl: "http://localhost:5000",
  });

  // Filtering & sorting state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [sortField, setSortField] = useState("bookName");
  const [sortDir, setSortDir] = useState("asc");

  // Modal & mutation state
  const [formModal, setFormModal] = useState({ open: false, book: null, key: 0 });
  const [formServerError, setFormServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [detailBook, setDetailBook] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [notice, setNotice] = useState(null);

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text, id: Date.now() });
  }, []);

  const fetchBooksSnapshot = useCallback(async (signal) => {
    const [booksRes, healthRes] = await Promise.all([
      fetch("/api/books", { cache: "no-store", signal }),
      fetch("/api/health", { cache: "no-store", signal }).catch(() => null),
    ]);

    let healthPatch = null;
    if (healthRes?.ok) {
      const healthData = await healthRes.json().catch(() => null);
      if (healthData) {
        healthPatch = {
          checked: true,
          connected: Boolean(healthData.connected),
          gatewayUrl: healthData.gatewayUrl || "http://localhost:5000",
        };
      }
    }

    const data = await booksRes.json().catch(() => null);
    if (!booksRes.ok) {
      return {
        ok: false,
        error: data?.message || "Kitaplar yüklenirken hata oluştu.",
        healthPatch: healthPatch || {
          checked: true,
          connected: booksRes.status < 500,
          gatewayUrl: data?.gatewayUrl || "http://localhost:5000",
        },
      };
    }

    return {
      ok: true,
      books: Array.isArray(data) ? data : [],
      healthPatch: {
        ...(healthPatch || { gatewayUrl: "http://localhost:5000" }),
        checked: true,
        connected: true,
      },
    };
  }, []);

  const applySnapshot = useCallback((snapshot) => {
    if (snapshot.healthPatch) {
      setGatewayHealth((prev) => ({ ...prev, ...snapshot.healthPatch }));
    }
    if (snapshot.ok) {
      setBooks(snapshot.books);
      setLoadError("");
    } else {
      setLoadError(snapshot.error);
    }
    setIsLoading(false);
  }, []);

  const loadBooks = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const snapshot = await fetchBooksSnapshot();
      applySnapshot(snapshot);
    } catch (error) {
      setLoadError(error?.message || "Bağlantı hatası oluştu.");
      setIsLoading(false);
    }
  }, [fetchBooksSnapshot, applySnapshot]);

  useEffect(() => {
    const controller = new AbortController();

    fetchBooksSnapshot(controller.signal)
      .then((snapshot) => {
        if (!controller.signal.aborted) {
          applySnapshot(snapshot);
        }
      })
      .catch((error) => {
        if (error?.name !== "AbortError") {
          setLoadError(error?.message || "Bağlantı hatası oluştu.");
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [fetchBooksSnapshot, applySnapshot]);

  const categoryCounts = useMemo(() => {
    const map = new Map();
    for (const book of books) {
      const cat = book.category?.trim() || "Diğer";
      map.set(cat, (map.get(cat) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "tr")
    );
  }, [books]);

  const categories = useMemo(
    () => categoryCounts.map(([name]) => name),
    [categoryCounts]
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr");

    const filtered = books.filter((book) => {
      if (selectedCategory !== "ALL" && book.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        (book.bookName || "").toLocaleLowerCase("tr").includes(q) ||
        (book.author || "").toLocaleLowerCase("tr").includes(q) ||
        (book.category || "").toLocaleLowerCase("tr").includes(q) ||
        (book.id || "").toLowerCase().includes(q)
      );
    });

    const direction = sortDir === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (sortField === "price") {
        return (Number(a.price || 0) - Number(b.price || 0)) * direction;
      }
      const left = String(a[sortField] || "");
      const right = String(b[sortField] || "");
      return left.localeCompare(right, "tr", { sensitivity: "base" }) * direction;
    });
  }, [books, searchQuery, selectedCategory, sortField, sortDir]);

  const stats = useMemo(() => {
    const source = filteredBooks;
    const totalValue = source.reduce(
      (sum, item) => sum + (Number(item.price) || 0),
      0
    );
    const avgPrice = source.length > 0 ? totalValue / source.length : 0;
    const uniqueCats = new Set(source.map((item) => item.category)).size;
    return {
      count: source.length,
      totalCount: books.length,
      uniqueCats,
      avgPrice,
      totalValue,
    };
  }, [filteredBooks, books.length]);

  const hasActiveFilter = Boolean(searchQuery.trim() || selectedCategory !== "ALL");

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const openCreateModal = () => {
    setFormServerError("");
    setFormModal((prev) => ({ open: true, book: null, key: prev.key + 1 }));
  };

  const openEditModal = (book) => {
    setFormServerError("");
    setFormModal((prev) => ({ open: true, book, key: prev.key + 1 }));
  };

  const closeFormModal = useCallback(() => {
    setFormModal((prev) => ({ ...prev, open: false }));
    setFormServerError("");
  }, []);

  const handleSaveBook = async (payload) => {
    setIsSubmitting(true);
    setFormServerError("");

    const isEdit = Boolean(formModal.book?.id);
    const targetUrl = isEdit
      ? `/api/books/${formModal.book.id}`
      : "/api/books";

    try {
      const response = await fetch(targetUrl, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setFormServerError(data?.message || "İşlem tamamlanamadı.");
        return { fieldErrors: data?.errors || null };
      }

      if (isEdit) {
        const updatedBook = { ...formModal.book, ...payload };
        setBooks((prev) =>
          prev.map((item) => (item.id === updatedBook.id ? updatedBook : item))
        );
        showNotice("success", `"${payload.bookName}" güncellendi.`);
      } else {
        const created = await response.json();
        setBooks((prev) => [created, ...prev]);
        showNotice("success", `"${created.bookName}" kataloğa eklendi.`);
      }

      setFormModal((prev) => ({ ...prev, open: false }));
      return { ok: true };
    } catch {
      setFormServerError("Sunucuya bağlanılamadı. Lütfen tekrar deneyin.");
      return { ok: false };
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (book) => {
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/books/${book.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        showNotice("error", data?.message || "Kitap silinemedi.");
        return;
      }

      setBooks((prev) => prev.filter((item) => item.id !== book.id));
      setDeleteTarget(null);
      showNotice("success", `"${book.bookName}" silindi.`);
    } catch {
      showNotice("error", "Silme isteği sırasında bağlantı hatası oluştu.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("ALL");
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              BookStore
            </h1>
            {gatewayHealth.checked ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  gatewayHealth.connected
                    ? "border-sage-line bg-sage-soft text-sage-ink"
                    : "border-amber-line bg-amber-soft text-amber-ink"
                }`}
              >
                <span aria-hidden="true">
                  {gatewayHealth.connected ? "●" : "▲"}
                </span>
                {gatewayHealth.connected ? "Gateway Bağlı" : "Gateway Kapalı"}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Kitap envanteri yönetimi · Gateway proxy ({gatewayHealth.gatewayUrl})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadBooks()}
            disabled={isLoading}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16 10a6 6 0 1 1-1.76-4.24M16 4v3.5h-3.5"
              />
            </svg>
            <span>Yenile</span>
          </button>

          <ThemeToggle />

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-on transition-colors hover:bg-accent-hover cursor-pointer"
          >
            <span aria-hidden="true" className="text-base leading-none">
              +
            </span>
            <span>Yeni Kitap</span>
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="mt-6 flex-1 space-y-5">
        {/* Live status feedback */}
        <div role="status" aria-live="polite" className="empty:hidden">
          {notice ? (
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                notice.type === "error"
                  ? "border-rose-line bg-rose-soft text-rose-ink"
                  : "border-sage-line bg-sage-soft text-sage-ink"
              }`}
            >
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="font-semibold">
                  {notice.type === "error" ? "⚠" : "✓"}
                </span>
                <span>{notice.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Bildirimi kapat"
                className="rounded-md px-2 py-0.5 text-xs font-medium opacity-80 hover:opacity-100 cursor-pointer"
              >
                Kapat
              </button>
            </div>
          ) : null}
        </div>

        {/* Summary metrics */}
        <section
          aria-label="Katalog özeti"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-xs text-ink-muted">
              {hasActiveFilter ? "Eşleşen / Toplam" : "Toplam Kitap"}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
              {hasActiveFilter
                ? `${stats.count} / ${stats.totalCount}`
                : stats.totalCount}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-xs text-ink-muted">Kategori</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-accent-ink">
              {stats.uniqueCats}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-xs text-ink-muted">Ortalama Fiyat</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-sage-ink">
              {formatPrice(stats.avgPrice)}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <p className="text-xs text-ink-muted">Toplam Değer</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-ink">
              {formatPrice(stats.totalValue)}
            </p>
          </div>
        </section>

        {/* Search & Filter Controls */}
        <search aria-label="Kitap arama ve filtreleme">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-line bg-surface p-3.5 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <label htmlFor="book-search" className="sr-only">
                Kitap, yazar, kategori veya kimlik ara
              </label>
              <input
                id="book-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kitap adı, yazar, kategori veya ID ara..."
                autoCorrect="off"
                spellCheck={false}
                className="min-h-10 w-full rounded-lg border border-line-strong bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-muted/75 focus:border-accent"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="category-filter" className="sr-only">
                Kategoriye göre filtrele
              </label>
              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="min-h-10 w-full rounded-lg border border-line-strong bg-bg px-3 py-2 text-sm text-ink focus:border-accent"
              >
                <option value="ALL">Tüm Kategoriler ({books.length})</option>
                {categoryCounts.map(([category, count]) => (
                  <option key={category} value={category}>
                    {category} ({count})
                  </option>
                ))}
              </select>
            </div>

            <div className={hasActiveFilter ? "sm:col-span-3" : "sm:col-span-4"}>
              <label htmlFor="sort-select" className="sr-only">
                Sıralama ölçütü
              </label>
              <select
                id="sort-select"
                value={`${sortField}:${sortDir}`}
                onChange={(e) => {
                  const [nextField, nextDir] = e.target.value.split(":");
                  setSortField(nextField);
                  setSortDir(nextDir);
                }}
                className="min-h-10 w-full rounded-lg border border-line-strong bg-bg px-3 py-2 text-sm text-ink focus:border-accent"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilter ? (
              <div className="sm:col-span-1">
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="min-h-10 w-full rounded-lg border border-line bg-surface-muted px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-line cursor-pointer"
                >
                  Temizle
                </button>
              </div>
            ) : null}
          </div>
        </search>

        {/* Data Area: Loading / Error / Empty / Table */}
        {isLoading ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
            Kitaplar yükleniyor...
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-line bg-rose-soft p-6 text-rose-ink"
          >
            <h2 className="text-base font-semibold">
              ⚠ Kitap listesi alınamadı
            </h2>
            <p className="mt-1.5 text-sm">{loadError}</p>
            <p className="mt-2 text-xs opacity-90">
              İpucu: <code className="font-mono">Microservices771</code> dizininde{" "}
              <code className="font-mono">docker compose up</code> çalıştırarak
              Gateway (<code className="font-mono">{gatewayHealth.gatewayUrl}</code>) ve
              BookStoreAPI servislerini ayağa kaldırabilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => loadBooks()}
              className="mt-4 min-h-10 rounded-lg bg-rose px-4 py-2 text-sm font-medium text-rose-on transition-colors hover:bg-rose-hover cursor-pointer"
            >
              Tekrar Dene
            </button>
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <h2 className="text-base font-semibold text-ink">
              Katalogda henüz kitap yok
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              İlk kitabınızı ekleyerek BookStoreAPI veritabanını doldurmaya başlayabilirsiniz.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 min-h-10 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-on transition-colors hover:bg-accent-hover cursor-pointer"
            >
              + İlk Kitabı Ekle
            </button>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <h2 className="text-base font-semibold text-ink">
              Arama kriterlerine uygun kitap bulunamadı
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Farklı bir arama kelimesi deneyebilir veya filtreleri temizleyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-4 min-h-10 rounded-lg border border-line bg-bg px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted cursor-pointer"
            >
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <BooksTable
            books={filteredBooks}
            sortField={sortField}
            sortDir={sortDir}
            onSort={handleSort}
            onView={(book) => setDetailBook(book)}
            onEdit={openEditModal}
            onDelete={(book) => setDeleteTarget(book)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-line pt-4 text-xs text-ink-muted">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>BookStore Web · Next.js App Router</span>
          <span className="font-mono">API: /api/books → {gatewayHealth.gatewayUrl}/api/books</span>
        </div>
      </footer>

      {/* Native <dialog> Modals */}
      <BookFormDialog
        key={formModal.key}
        isOpen={formModal.open}
        book={formModal.book}
        categories={categories}
        isSubmitting={isSubmitting}
        serverError={formServerError}
        onSubmit={handleSaveBook}
        onClose={closeFormModal}
      />

      <BookDetailDialog
        book={detailBook}
        onClose={() => setDetailBook(null)}
        onEdit={openEditModal}
        onDelete={(book) => setDeleteTarget(book)}
      />

      <DeleteConfirmDialog
        book={deleteTarget}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
