import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const ALLOWED_ORIGINS = new Set(["https://xyock.com", "https://www.xyock.com", "https://xyock.github.io"]);

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" },
  });
}

function randomHex(bytes = 32) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const env = (k: string) => Deno.env.get(k) ?? "";
const TTL_MS = 5 * 60 * 1000;

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const reply = (body: unknown, status = 200) => json(body, status, origin);
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403, headers: corsHeaders(null) });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "origin_not_allowed" }, 403);
  if (req.method !== "POST") return reply({ error: "method" }, 405);

  const { email, password } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return reply({ error: "invalid" }, 400);
  }

  const anon = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    auth: { persistSession: false },
  });
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error) {
    const authMessage = String(error.message || "").toLowerCase();
    if (authMessage.includes("email not confirmed")) {
      return reply({ error: "email_not_confirmed" }, 403);
    }
    console.warn("AUTH_LOGIN_REJECTED", error.status || "", error.code || "auth_error");
    return reply({ error: "invalid_credentials" }, 401);
  }
  if (!data.session || !data.user?.email) {
    return reply({ error: "invalid_credentials" }, 401);
  }

  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceKey) return reply({ error: "server" }, 503);

  const admin = createClient(env("SUPABASE_URL"), serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const pollToken = randomHex();
  const approveToken = randomHex();
  const rejectToken = randomHex();

  const { data: row, error: insErr } = await admin
    .from("login_requests")
    .insert({
      user_id: data.user.id,
      email: data.user.email,
      poll_hash: await sha256Hex(pollToken),
      approve_hash: await sha256Hex(approveToken),
      reject_hash: await sha256Hex(rejectToken),
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: new Date(Date.now() + TTL_MS).toISOString(),
    })
    .select("id")
    .single();

  if (insErr || !row) {
    console.error("INSERT_ERROR", JSON.stringify(insErr));
    return reply({ error: "server" }, 500);
  }

  const base = env("SUPABASE_URL") + "/functions/v1/decide?id=" + row.id;
  const approveUrl = base + "&a=approve&t=" + approveToken;
  const rejectUrl = base + "&a=reject&t=" + rejectToken;

  const mailResponse = await fetch(env("SUPABASE_URL") + "/functions/v1/xyock-mailer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + serviceKey,
      "apikey": serviceKey,
    },
    body: JSON.stringify({
      template: "login_approval",
      to: data.user.email,
      approveUrl,
      rejectUrl,
    }),
  });
  const mailResult = await mailResponse.json().catch(() => ({}));

  if (!mailResponse.ok || !mailResult.sent) {
    console.error("LOGIN_APPROVAL_MAIL_FAILED", mailResult.error || mailResponse.status);
    await admin.from("login_requests").delete().eq("id", row.id);
    return reply({
      error: mailResult.error === "mail_config" ? "mail_config" : "mail",
    }, 503);
  }

  return reply({ request_id: row.id, poll_token: pollToken, expires_in: 300 });
});
