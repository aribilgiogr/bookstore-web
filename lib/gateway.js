const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function getGatewayUrl() {
  return (process.env.GATEWAY_URL || "http://localhost:5000").replace(/\/+$/, "");
}

export function isValidObjectId(id) {
  return typeof id === "string" && OBJECT_ID_REGEX.test(id);
}

export function validateBookPayload(body) {
  if (!body || typeof body !== "object") {
    return {
      valid: false,
      message: "Geçersiz istek gövdesi.",
      errors: {},
    };
  }

  const errors = {};

  const bookName = typeof body.bookName === "string" ? body.bookName.trim() : "";
  const author = typeof body.author === "string" ? body.author.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";

  const rawPrice =
    typeof body.price === "string"
      ? Number(body.price.replace(",", ".").trim())
      : Number(body.price);

  if (!bookName) {
    errors.bookName = "Kitap adı zorunludur.";
  } else if (bookName.length > 150) {
    errors.bookName = "Kitap adı en fazla 150 karakter olabilir.";
  }

  if (!author) {
    errors.author = "Yazar adı zorunludur.";
  } else if (author.length > 120) {
    errors.author = "Yazar adı en fazla 120 karakter olabilir.";
  }

  if (!category) {
    errors.category = "Kategori zorunludur.";
  } else if (category.length > 80) {
    errors.category = "Kategori en fazla 80 karakter olabilir.";
  }

  if (body.price === "" || body.price === null || body.price === undefined || !Number.isFinite(rawPrice)) {
    errors.price = "Geçerli bir fiyat giriniz.";
  } else if (rawPrice < 0) {
    errors.price = "Fiyat 0 veya daha büyük olmalıdır.";
  } else if (rawPrice > 1_000_000) {
    errors.price = "Fiyat makul sınırın üzerinde görünüyor.";
  }

  if (Object.keys(errors).length > 0) {
    return {
      valid: false,
      message: "Lütfen form alanlarını kontrol edin.",
      errors,
    };
  }

  return {
    valid: true,
    data: {
      bookName,
      author,
      category,
      price: Math.round(rawPrice * 100) / 100,
    },
  };
}

export async function gatewayFetch(path, options = {}) {
  const gatewayUrl = getGatewayUrl();
  const url = `${gatewayUrl}${path}`;

  try {
    const response = await fetch(url, {
      ...options,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    });

    return { ok: true, response, gatewayUrl };
  } catch (error) {
    const isTimeout = error?.name === "TimeoutError";
    return {
      ok: false,
      gatewayUrl,
      status: isTimeout ? 504 : 503,
      message: isTimeout
        ? `Gateway (${gatewayUrl}) yanıt vermedi (zaman aşımı).`
        : `Gateway (${gatewayUrl}) adresine ulaşılamıyor. Docker servislerinin çalıştığından emin olun.`,
    };
  }
}

export async function readUpstreamError(response, fallbackMessage) {
  try {
    const text = await response.text();
    if (!text) return fallbackMessage;
    try {
      const parsed = JSON.parse(text);
      return parsed.title || parsed.message || parsed.error || fallbackMessage;
    } catch {
      return text.slice(0, 200);
    }
  } catch {
    return fallbackMessage;
  }
}
