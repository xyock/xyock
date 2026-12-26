import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = new Set(["https://xyock.com", "https://www.xyock.com", "https://xyock.github.io"]);

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8" },
  });
}

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const env = (k: string) => Deno.env.get(k) ?? "";

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const reply = (body: unknown, status = 200) => json(body, status, origin);
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403, headers: corsHeaders(null) });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "origin_not_allowed" }, 403);
  if (req.method !== "POST") return reply({ error: "method" }, 405);

  const { request_id, poll_token } = await req.json().catch(() => ({}));
  if (typeof request_id !== "string" || typeof poll_token !== "string") {
    return reply({ error: "invalid" }, 400);
  }

  const supabaseUrl = env("SUPABASE_URL");
  const serviceRoleKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return reply({ error: "server" }, 503);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: row } = await admin
    .from("login_requests")
    .select("id, status, poll_hash, expires_at")
    .eq("id", request_id)
    .maybeSingle();

  if (!row || (await sha256Hex(poll_token)) !== row.poll_hash) {
    return reply({ error: "not_found" }, 404);
  }

  if (row.status === "pending") {
    if (new Date(row.expires_at) < new Date()) {
      await admin.from("login_requests").delete().eq("id", request_id);
      return reply({ status: "expired" });
    }
    return reply({ status: "pending" });
  }

  if (row.status === "rejected") {
    await admin.from("login_requests").delete().eq("id", request_id);
    return reply({ status: "rejected" });
  }

  const { data: consumed } = await admin
    .from("login_requests")
    .delete()
    .eq("id", request_id)
    .eq("status", "approved")
    .select("access_token, refresh_token, user_id, email")
    .maybeSingle();

  if (!consumed) return reply({ status: "expired" });

  return reply({
    status: "approved",
    access_token: consumed.access_token,
    refresh_token: consumed.refresh_token,
    expires_in: 3600,
    user: { id: consumed.user_id, email: consumed.email },
  });
});