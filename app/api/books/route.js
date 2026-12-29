import { connection } from "next/server";
import {
  gatewayFetch,
  readUpstreamError,
  validateBookPayload,
} from "@/lib/gateway";

export async function GET() {
  await connection();

  const result = await gatewayFetch("/api/books");

  if (!result.ok) {
    return Response.json(
      { message: result.message, gatewayUrl: result.gatewayUrl },
      { status: result.status }
    );
  }

  const { response } = result;

  if (!response.ok) {
    const message = await readUpstreamError(
      response,
      "Kitap listesi alınırken servis hatası oluştu."
    );
    return Response.json({ message }, { status: response.status });
  }

  const books = await response.json();
  return Response.json(Array.isArray(books) ? books : []);
}

export async function POST(request) {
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

  const result = await gatewayFetch("/api/books", {
    method: "POST",
    body: JSON.stringify(validation.data),
  });

  if (!result.ok) {
    return Response.json(
      { message: result.message, gatewayUrl: result.gatewayUrl },
      { status: result.status }
    );
  }

  const { response } = result;

  if (!response.ok) {
    const message = await readUpstreamError(
      response,
      "Kitap eklenirken servis hatası oluştu."
    );
    return Response.json({ message }, { status: response.status });
  }

  const created = await response.json();
  const headers = created?.id ? { Location: `/api/books/${created.id}` } : {};

  return Response.json(created, { status: 201, headers });
}
