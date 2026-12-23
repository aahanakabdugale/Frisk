export interface Env {
  GROQ_API_KEY: string;
}

const GROQ_BASE = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

// Simple per-isolate sliding-window rate limiter (requests per minute per IP)
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipHits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
  return false;
}

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");

    if (path === "/health") {
      return new Response(JSON.stringify({ ok: true, provider: "groq" }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders() },
      });
    }

    if (!env.GROQ_API_KEY) {
      return new Response("GROQ_API_KEY is not configured on the Worker.", {
        status: 500,
        headers: { "Content-Type": "text/plain", ...corsHeaders() },
      });
    }

    const clientIp = request.headers.get("CF-Connecting-IP") || "local";
    if (isRateLimited(clientIp)) {
      return new Response("Rate limit exceeded on Frisk Groq proxy. Please wait a minute or connect OpenRouter.", {
        status: 429,
        headers: { "Content-Type": "text/plain", ...corsHeaders() },
      });
    }

    if (request.method === "GET" && (path === "/v1/models" || path === "/models")) {
      const upstream = await fetch(`${GROQ_BASE}/models`, {
        headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
      });
      const body = await upstream.text();
      return new Response(body, {
        status: upstream.status,
        headers: { "Content-Type": "application/json", ...corsHeaders() },
      });
    }

    if (request.method === "POST" && (path === "/v1/chat/completions" || path === "/chat/completions")) {
      let payload: Record<string, unknown>;
      try {
        payload = (await request.json()) as Record<string, unknown>;
      } catch {
        return new Response("Invalid JSON request body.", {
          status: 400,
          headers: { "Content-Type": "text/plain", ...corsHeaders() },
        });
      }

      if (!payload.model) {
        payload.model = DEFAULT_MODEL;
      }

      const upstream = await fetch(`${GROQ_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.GROQ_API_KEY}`,
        },
        body: JSON.stringify(payload),
      });

      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          "Content-Type": upstream.headers.get("Content-Type") || "application/json",
          ...corsHeaders(),
        },
      });
    }

    return new Response("Not found. Supported routes: /health, /v1/models, /v1/chat/completions", {
      status: 404,
      headers: { "Content-Type": "text/plain", ...corsHeaders() },
    });
  },
};
