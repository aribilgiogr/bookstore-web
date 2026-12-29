import { connection } from "next/server";
import { gatewayFetch } from "@/lib/gateway";

export async function GET() {
  await connection();

  const result = await gatewayFetch("/", {
    headers: { Accept: "text/plain, */*" },
  });

  if (!result.ok) {
    return Response.json(
      {
        connected: false,
        gatewayUrl: result.gatewayUrl,
        message: result.message,
      },
      { status: 200 }
    );
  }

  const text = await result.response.text().catch(() => "");

  return Response.json({
    connected: result.response.ok,
    status: result.response.status,
    gatewayUrl: result.gatewayUrl,
    message: text.trim() || "Gateway aktif",
  });
}
