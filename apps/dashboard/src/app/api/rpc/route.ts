//! JSON-RPC pass-through, so the provider URL (with its API key) stays in a server-only
//! env var instead of the client bundle. Set NEXT_PUBLIC_RPC_URL=/api/rpc to use it.

const MAX_BODY_BYTES = 256 * 1024;

export async function POST(request: Request): Promise<Response> {
  const upstream = process.env.SOLANA_RPC_URL;
  if (!upstream) return Response.json({ error: "The RPC proxy is not configured." }, { status: 503 });

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return Response.json({ error: "Request too large." }, { status: 413 });

  const response = await fetch(upstream, { method: "POST", headers: { "content-type": "application/json" }, body, cache: "no-store" });
  return new Response(response.body, { status: response.status, headers: { "content-type": "application/json" } });
}
