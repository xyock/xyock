import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const ALLOWED_ORIGINS = new Set(["https://xyock.com", "https://www.xyock.com", "https://xyock.github.io"]);

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
    "Vary": "Origin",
  };
}

const env = (key: string) => Deno.env.get(key) ?? "";
const APP_REDIRECT = "https://xyock.com/xyock.html";
const HOUR_MS = 60 * 60 * 1000;

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8" },
  });
}

async function hash(value: string) {
  const input = new TextEncoder().encode(env("SUPABASE_SERVICE_ROLE_KEY") + ":" + value);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getClientIp(req: Request) {
  const raw = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  return raw && raw.length <= 80 ? raw : "";
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const reply = (body: unknown, status = 200) => json(body, status, origin);
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403, headers: corsHeaders(null) });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "origin_not_allowed" }, 403);
  if (req.method !== "POST") return reply({ error: "method" }, 405);

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return reply({ error: "invalid_request" }, 400);
  }

  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username)) {
    return reply({ error: "invalid_username" }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return reply({ error: "invalid_email" }, 400);
  }
  if (password.length < 8 || password.length > 128) {
    return reply({ error: "weak_password" }, 400);
  }

  const supabaseUrl = env("SUPABASE_URL");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    console.error("CREATE_ACCOUNT_SERVER_CONFIG_MISSING");
    return reply({ error: "server" }, 503);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: usernameMatch, error: usernameLookupError } = await admin
    .from("profiles")
    .select("id")
    .eq("username", username)
    .limit(1)
    .maybeSingle();
  if (usernameLookupError) {
    console.error("CREATE_ACCOUNT_USERNAME_LOOKUP_FAILED", usernameLookupError.code || "db_error");
    return reply({ error: "server" }, 500);
  }
  if (usernameMatch) return reply({ error: "username_unavailable" }, 409);

  const emailHash = await hash("email:" + email);
  const ip = getClientIp(req);
  const ipHash = ip ? await hash("ip:" + ip) : null;
  const since = new Date(Date.now() - HOUR_MS).toISOString();

  try {
    const emailAttempts = await admin.from("xyock_signup_attempts")
      .select("id", { count: "exact", head: true })
      .eq("email_hash", emailHash)
      .gte("created_at", since);
    if (emailAttempts.error) throw emailAttempts.error;

    if (ipHash) {
      const ipAttempts = await admin.from("xyock_signup_attempts")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", since);
      if (ipAttempts.error) throw ipAttempts.error;
      if ((ipAttempts.count ?? 0) >= 25) {
        return reply({ error: "rate_limited" }, 429);
      }
    }

    if ((emailAttempts.count ?? 0) >= 5) {
      return reply({ error: "rate_limited" }, 429);
    }

    const { error: rateInsertError } = await admin.from("xyock_signup_attempts").insert({
      email_hash: emailHash,
      ip_hash: ipHash,
    });
    if (rateInsertError) throw rateInsertError;

    await admin.from("xyock_signup_attempts")
      .delete()
      .lt("created_at", new Date(Date.now() - 48 * HOUR_MS).toISOString());

    const { data, error } = await admin.auth.admin.generateLink({
      type: "signup",
      email,
      password,
      options: { redirectTo: APP_REDIRECT },
    });

    if (error || !data?.user?.id || !data?.properties?.action_link) {
      const message = String(error?.message ?? "").toLowerCase();
      if (message.includes("password") || message.includes("weak")) {
        return reply({ error: "weak_password" }, 400);
      }
      if (message.includes("already") || message.includes("exists") || message.includes("registered")) {
        return reply({ error: "account_unavailable" }, 409);
      }
      console.error("CREATE_ACCOUNT_AUTH_FAILED", error?.code || "auth_error");
      return reply({ error: "account_create_failed" }, 400);
    }

    const userId = data.user.id;
    const userEmail = data.user.email || email;
    const { error: metadataError } = await admin.auth.admin.updateUserById(userId, {
      user_metadata: { ...(data.user.user_metadata ?? {}), username },
    });
    if (metadataError) {
      console.error("CREATE_ACCOUNT_USERNAME_METADATA_FAILED", metadataError.code || "auth_error");
      await admin.auth.admin.deleteUser(userId);
      return reply({ error: "profile_save_failed" }, 500);
    }

    const { error: profileError } = await admin.from("profiles").upsert({
      id: userId,
      email: userEmail,
      username,
    }, { onConflict: "id" });

    if (profileError) {
      console.error("CREATE_ACCOUNT_PROFILE_SAVE_FAILED", profileError.code || "db_error");
      await admin.from("profiles").delete().eq("id", userId);
      await admin.auth.admin.deleteUser(userId);
      if (profileError.code === "23505") return reply({ error: "username_unavailable" }, 409);
      return reply({ error: "profile_save_failed" }, 500);
    }

    const mailResponse = await fetch(supabaseUrl + "/functions/v1/xyock-mailer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + serviceKey,
        "apikey": serviceKey,
      },
      body: JSON.stringify({
        template: "signup_confirmation",
        to: userEmail,
        actionLink: data.properties.action_link,
      }),
    });
    const mailResult = await mailResponse.json().catch(() => ({}));

    if (!mailResponse.ok || !mailResult.sent) {
      console.error("CREATE_ACCOUNT_CONFIRMATION_MAIL_FAILED", mailResult.error || mailResponse.status);
      await admin.from("profiles").delete().eq("id", userId);
      await admin.auth.admin.deleteUser(userId);
      return reply({ error: mailResult.error === "mail_config" ? "mail_config" : "mail" }, 503);
    }

    return reply({
      ok: true,
      created: true,
      emailSent: true,
      message: "계정 정보가 저장되었고 이메일 확인 링크를 보냈습니다.",
    });
  } catch (error) {
    console.error("CREATE_ACCOUNT_FAILED", error instanceof Error ? error.message : "unknown");
    return reply({ error: "server" }, 500);
  }
});
