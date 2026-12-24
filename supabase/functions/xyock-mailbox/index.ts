import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const ALLOWED_ORIGINS = new Set([
  "https://xyock.com",
  "https://www.xyock.com",
  "https://xyock.github.io",
]);
const RESERVED = new Set([
  "admin", "administrator", "abuse", "contact", "help", "info",
  "mail", "mailer-daemon", "noreply", "no-reply", "postmaster",
  "root", "security", "support", "webmaster", "xyock",
]);

const headers = (origin: string | null): Record<string, string> => ({
  ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
  "Vary": "Origin",
});
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: headers(origin) });

function validLocalPart(value: unknown): value is string {
  return typeof value === "string" &&
    value.length >= 3 && value.length <= 32 &&
    /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])$/.test(value) &&
    !/[._-]{2}/.test(value);
}

function adminClient() {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !key) throw new Error("Server credentials are not configured.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403, headers: headers(null) });
    return new Response(null, { status: 204, headers: headers(origin) });
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "origin_not_allowed" }, 403);
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405, origin);

  try {
    const token = (req.headers.get("Authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1] ?? "";
    if (!token) return reply({ error: "sign_in_required" }, 401, origin);
    const admin = adminClient();
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) return reply({ error: "session_invalid" }, 401, origin);

    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reply({ error: "invalid_request" }, 400, origin);
    }
    const action = typeof body.action === "string" ? body.action : "";
    const localPart = typeof body.localPart === "string" ? body.localPart.trim().toLowerCase() : "";
    if (!validLocalPart(localPart)) return reply({ error: "invalid_address" }, 400, origin);

    if (action === "check") {
      if (RESERVED.has(localPart)) return reply({ available: false, reason: "reserved" }, 200, origin);
      const { data: found, error } = await admin
        .from("xyock_mail_addresses")
        .select("user_id,address")
        .eq("local_part", localPart)
        .maybeSingle();
      if (error) throw error;
      if (!found) return reply({ available: true }, 200, origin);
      if (found.user_id === user.id) return reply({ available: true, owned: true, address: found.address }, 200, origin);
      return reply({ available: false }, 200, origin);
    }

    if (action === "create") {
      if (!user.phone || !user.phone_confirmed_at) {
        return reply({ error: "phone_verification_required" }, 403, origin);
      }
      const { data: existing, error: existingError } = await admin
        .from("xyock_mail_addresses")
        .select("address,local_part,status,created_at")
        .eq("user_id", user.id)
        .maybeSingle();
      if (existingError) throw existingError;
      if (existing) return reply({ already_created: true, mailbox: existing }, 200, origin);

      if (RESERVED.has(localPart)) return reply({ error: "address_reserved" }, 409, origin);
      const { data: created, error: insertError } = await admin
        .from("xyock_mail_addresses")
        .insert({
          user_id: user.id,
          local_part: localPart,
          phone: user.phone,
          phone_verified_at: user.phone_confirmed_at,
          status: "reserved",
        })
        .select("address,local_part,status,created_at")
        .single();

      if (insertError) {
        if (insertError.code === "23505") return reply({ error: "address_taken" }, 409, origin);
        throw insertError;
      }
      return reply({ created: true, mailbox: created, delivery_ready: false }, 201, origin);
    }

    return reply({ error: "unknown_action" }, 400, origin);
  } catch (error) {
    console.error("[xyock-mailbox]", error instanceof Error ? error.message : "Unknown error");
    return reply({ error: "server_error" }, 500, origin);
  }
});
