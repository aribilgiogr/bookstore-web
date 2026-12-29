const currencyFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return currencyFormatter.format(num);
}

export const DEFAULT_CATEGORIES = [
  "Roman",
  "Bilim Kurgu",
  "Tarih",
  "Teknoloji",
  "Felsefe",
  "Kişisel Gelişim",
  "Biyografi",
  "Şiir",
];
