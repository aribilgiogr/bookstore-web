import { connection } from "next/server";
import {
  gatewayFetch,
  isValidObjectId,
  readUpstreamError,
  validateBookPayload,
} from "@/lib/gateway";

export async function GET(_request, { params }) {
  await connection();
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return Response.json(
      { message: "Geçersiz kitap kimliği (24 karakterli hex ObjectId beklenir)." },
      { status: 400 }
    );
  }

  const result = await gatewayFetch(`/api/books/${id}`);

  if (!result.ok) {
    return Response.json(
      { message: result.message, gatewayUrl: result.gatewayUrl },
      { status: result.status }
    );
  }

  const { response } = result;

  if (response.status === 404) {
    return Response.json({ message: "Kitap bulunamadı." }, { status: 404 });
  }

  if (!response.ok) {
    const message = await readUpstreamError(
      response,
      "Kitap detayı alınırken servis hatası oluştu."
    );
    return Response.json({ message }, { status: response.status });
  }

  const book = await response.json();
  return Response.json(book);
}

export async function PUT(request, { params }) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return Response.json(
      { message: "Geçersiz kitap kimliği (24 karakterli hex ObjectId beklenir)." },
      { status: 400 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "Geçerli bir JSON gövdesi gönderilmelidir." },
      { status: 400 }
    );
  }

  const validation = validateBookPayload(body);
  if (!validation.valid) {
    return Response.json(
      { message: validation.message, errors: validation.errors },
      { status: 400 }
    );
  }

  const result = await gatewayFetch(`/api/books/${id}`, {
    method: "PUT",
    body: JSON.stringify({ id, ...validation.data }),
  });

  if (!result.ok) {
    return Response.json(
      { message: result.message, gatewayUrl: result.gatewayUrl },
      { status: result.status }
    );
  }

  const { response } = result;

  if (response.status === 404) {
    return Response.json({ message: "Güncellenecek kitap bulunamadı." }, { status: 404 });
  }

  if (!response.ok) {
    const message = await readUpstreamError(
      response,
      "Kitap güncellenirken servis hatası oluştu."
    );
    return Response.json({ message }, { status: response.status });
  }

  return new Response(null, { status: 204 });
}

export async function DELETE(_request, { params }) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return Response.json(
      { message: "Geçersiz kitap kimliği (24 karakterli hex ObjectId beklenir)." },
      { status: 400 }
    );
  }

  const result = await gatewayFetch(`/api/books/${id}`, {
    method: "DELETE",
  });

  if (!result.ok) {
    return Response.json(
      { message: result.message, gatewayUrl: result.gatewayUrl },
      { status: result.status }
    );
  }

  const { response } = result;

  if (response.status === 404) {
    return Response.json({ message: "Silinecek kitap bulunamadı." }, { status: 404 });
  }

  if (!response.ok) {
    const message = await readUpstreamError(
      response,
      "Kitap silinirken servis hatası oluştu."
    );
    return Response.json({ message }, { status: response.status });
  }

  return new Response(null, { status: 204 });
}
