"use client";

import { formatPrice } from "@/lib/format";

function SortHeader({ label, field, sortField, sortDir, onSort, align = "left" }) {
  const isActive = sortField === field;
  const ariaSort = isActive
    ? sortDir === "asc"
      ? "ascending"
      : "descending"
    : "none";

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={`border-b border-line bg-surface-muted px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1.5 transition-colors hover:text-ink cursor-pointer ${
          align === "right" ? "flex-row-reverse" : ""
        }`}
      >
        <span>{label}</span>
        <span aria-hidden="true" className="text-[11px] opacity-80">
          {isActive ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
        </span>
      </button>
    </th>
  );
}

export default function BooksTable({
  books,
  sortField,
  sortDir,
  onSort,
  onView,
  onEdit,
  onDelete,
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="books-table-caption"
      className="books-table-wrap overflow-x-auto rounded-2xl border border-line bg-surface"
    >
      <table className="books-table w-full border-separate border-spacing-0 text-sm">
        <caption id="books-table-caption" className="sr-only">
          BookStore kitap listesi
        </caption>

        <thead>
          <tr>
            <SortHeader
              label="Kitap Adı"
              field="bookName"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              label="Yazar"
              field="author"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              label="Kategori"
              field="category"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
            />
            <SortHeader
              label="Fiyat"
              field="price"
              sortField={sortField}
              sortDir={sortDir}
              onSort={onSort}
              align="right"
            />
            <th
              scope="col"
              className="border-b border-line bg-surface-muted px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-ink-muted"
            >
              İşlemler
            </th>
          </tr>
        </thead>

        <tbody>
          {books.map((book) => (
            <tr
              key={book.id}
              className="transition-colors hover:bg-surface-muted/60"
            >
              <th
                scope="row"
                className="border-b border-line px-4 py-3.5 text-left font-medium text-ink"
              >
                <button
                  type="button"
                  onClick={() => onView(book)}
                  className="text-left font-medium text-ink underline-offset-4 hover:text-accent hover:underline cursor-pointer"
                >
                  {book.bookName}
                </button>
              </th>

              <td
                data-label="Yazar"
                className="border-b border-line px-4 py-3.5 text-ink-muted"
              >
                {book.author}
              </td>

              <td
                data-label="Kategori"
                className="border-b border-line px-4 py-3.5"
              >
                <span className="inline-block rounded-md bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-ink">
                  {book.category}
                </span>
              </td>

              <td
                data-label="Fiyat"
                className="border-b border-line px-4 py-3.5 text-right font-medium tabular-nums text-sage-ink"
              >
                {formatPrice(book.price)}
              </td>

              <td
                data-label="İşlemler"
                className="border-b border-line px-4 py-3 text-right"
              >
                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onView(book)}
                    className="min-h-8 rounded-md border border-line bg-bg px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer"
                  >
                    Detay
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(book)}
                    className="min-h-8 rounded-md border border-line bg-bg px-2.5 py-1 text-xs font-medium text-accent-ink transition-colors hover:bg-accent-soft cursor-pointer"
                  >
                    Düzenle
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(book)}
                    className="min-h-8 rounded-md border border-rose-line bg-rose-soft px-2.5 py-1 text-xs font-medium text-rose-ink transition-colors hover:opacity-90 cursor-pointer"
                  >
                    Sil
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
