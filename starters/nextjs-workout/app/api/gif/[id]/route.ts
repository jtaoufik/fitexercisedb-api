import { ApiProblem, gif } from "@/lib/fed";

// Proxies the GIF with the server-side key. Cached for 24 hours, the maximum the terms allow.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{4}$/.test(id)) return new Response("Bad id", { status: 400 });
  try {
    const res = await gif(id);
    return new Response(res.body, {
      headers: { "Content-Type": "image/gif", "Cache-Control": "public, max-age=86400" },
    });
  } catch (e) {
    const status = e instanceof ApiProblem ? e.status : 502;
    return new Response("GIF unavailable", { status });
  }
}
