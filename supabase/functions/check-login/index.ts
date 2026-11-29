import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const env = (k: string) => Deno.env.get(k)!;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const { request_id, poll_token } = await req.json().catch(() => ({}));
  if (typeof request_id !== "string" || typeof poll_token !== "string") {
    return json({ error: "invalid" }, 400);
  }

  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });
  const { data: row } = await admin
    .from("login_requests")
    .select("id, status, poll_hash, expires_at")
    .eq("id", request_id)
    .maybeSingle();

  if (!row || (await sha256Hex(poll_token)) !== row.poll_hash) {
    return json({ error: "not_found" }, 404);
  }

  if (row.status === "pending") {
    if (new Date(row.expires_at) < new Date()) {
      await admin.from("login_requests").delete().eq("id", request_id);
      return json({ status: "expired" });
    }
    return json({ status: "pending" });
  }

  if (row.status === "rejected") {
    await admin.from("login_requests").delete().eq("id", request_id);
    return json({ status: "rejected" });
  }

  const { data: consumed } = await admin
    .from("login_requests")
    .delete()
    .eq("id", request_id)
    .eq("status", "approved")
    .select("access_token, refresh_token, user_id, email")
    .maybeSingle();

  if (!consumed) return json({ status: "expired" });

  return json({
    status: "approved",
    access_token: consumed.access_token,
    refresh_token: consumed.refresh_token,
    expires_in: 3600,
    user: { id: consumed.user_id, email: consumed.email },
  });
});