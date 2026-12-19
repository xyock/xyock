import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const ALLOWED_ORIGINS = new Set(["https://xyock.com", "https://www.xyock.com", "https://xyock.github.io"]);
const PREFIX = "xyock_";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const VALID_EXPIRATION_DAYS = new Set([30, 90, 180, 365]);
const MAX_ACTIVE_KEYS = 5;

const cors = (origin: string | null): Record<string, string> => ({
  ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
  "Vary": "Origin",
});

const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8" },
  });

function getAdminClient() {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !serviceKey) throw new Error("Server authentication is not configured.");
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function makeRandomSuffix(length = 32): string {
  const chars: string[] = [];
  while (chars.length < length) {
    const bytes = new Uint8Array(64);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      // 248 is the largest multiple of 62 below 256; reject the rest to avoid modulo bias.
      if (byte >= 248) continue;
      chars.push(ALPHABET[byte % ALPHABET.length]);
      if (chars.length === length) break;
    }
  }
  return chars.join("");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function safeName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 64);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return new Response(null, { status: 403, headers: cors(null) });
    }
    return new Response(null, { status: 204, headers: cors(origin) });
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin is not allowed." }, 403, null);
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405, origin);

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return reply({ error: "Sign in to manage API keys." }, 401, origin);

    const admin = getAdminClient();
    const { data: userData, error: authError } = await admin.auth.getUser(tokenMatch[1]);
    const user = userData?.user;
    if (authError || !user) {
      return reply({ error: "Your session is invalid or expired. Please sign in again." }, 401, origin);
    }

    const contentLength = Number(req.headers.get("Content-Length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > 16_384) {
      return reply({ error: "Request is too large." }, 413, origin);
    }
    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return reply({ error: "Invalid request body." }, 400, origin);
    const action = typeof body.action === "string" ? body.action : "";

    if (action === "list") {
      const { data, error } = await admin
        .from("xyock_api_keys")
        .select("id,name,key_last_four,status,created_at,expires_at,last_used_at,revoked_at")
        .eq("user_id", user.id)
        .neq("status", "revoked")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      const now = Date.now();
      const keys = (data ?? []).map(row => ({
        ...row,
        display_status: row.expires_at === null
          ? "active"
          : new Date(row.expires_at).getTime() <= now ? "expired" : "active",
      }));
      return reply({ keys, max_active_keys: MAX_ACTIVE_KEYS }, 200, origin);
    }

    if (action === "create") {
      const name = safeName(body.name);
      const expirationDays = body.expirationDays === "never" || body.expirationDays === null
        ? null
        : Number(body.expirationDays);
      if (!name) return reply({ error: "Enter a name for this API key." }, 400, origin);
      if (expirationDays !== null && !VALID_EXPIRATION_DAYS.has(expirationDays)) {
        return reply({ error: "Choose 30, 90, 180, 365 days, or no expiration." }, 400, origin);
      }

      const apiKey = PREFIX + makeRandomSuffix(32);
      const keyHash = await sha256Hex(apiKey);
      const expiresAt = expirationDays === null
        ? null
        : new Date(Date.now() + expirationDays * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await admin
        .from("xyock_api_keys")
        .insert({
          user_id: user.id,
          name,
          key_hash: keyHash,
          key_last_four: apiKey.slice(-4),
          status: "active",
          expires_at: expiresAt,
        })
        .select("id,name,key_last_four,status,created_at,expires_at")
        .single();

      if (error) {
        if (error.code === "23514" || String(error.message ?? "").includes("maximum of 5 active API keys")) {
          return reply({ error: "You can have up to 5 active API keys. Revoke an old key before creating another." }, 409, origin);
        }
        throw error;
      }

      // The cleartext key is returned once and is never written to the database or logs.
      return reply({ key: data, api_key: apiKey, max_active_keys: MAX_ACTIVE_KEYS }, 201, origin);
    }

    if (action === "revoke") {
      const keyId = typeof body.keyId === "string" ? body.keyId : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(keyId)) {
        return reply({ error: "Invalid API key identifier." }, 400, origin);
      }
      const { data, error } = await admin
        .from("xyock_api_keys")
        .update({ status: "revoked", revoked_at: new Date().toISOString() })
        .eq("id", keyId)
        .eq("user_id", user.id)
        .eq("status", "active")
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) return reply({ error: "API key not found or already revoked." }, 404, origin);
      return reply({ success: true, id: data.id }, 200, origin);
    }

    return reply({ error: "Unknown action." }, 400, origin);
  } catch (error) {
    console.error("[xyock-api-keys]", error instanceof Error ? error.message : "Unknown error");
    return reply({ error: "Unable to process API key request. Please try again." }, 500, origin);
  }
});
