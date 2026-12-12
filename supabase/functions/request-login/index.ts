import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const CORS = {
  "Access-Control-Allow-Origin": "https://xyock.github.io",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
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

// 메일 발신 주소 (네이버 계정 주소와 같아야 합니다)
const FROM_ADDRESS = "unknown675@naver.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const { email, password } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return json({ error: "invalid" }, 400);
  }

  // 1) 비밀번호 확인
  const anon = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    auth: { persistSession: false },
  });
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error) {
    const authMessage = String(error.message || "").toLowerCase();
    if (authMessage.includes("email not confirmed")) {
      return json({ error: "email_not_confirmed" }, 403);
    }
    console.warn("AUTH_LOGIN_REJECTED", error.status || "", error.code || "auth_error");
    return json({ error: "invalid_credentials" }, 401);
  }
  if (!data.session || !data.user?.email) {
    return json({ error: "invalid_credentials" }, 401);
  }

  // 2) 대기 요청 기록
  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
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
    return json({ error: "server" }, 500);
  }

  // 3) Send the decision email to the verified address returned by Supabase Auth.
  // This supports common providers (Gmail, Naver, Outlook, etc.) without a domain allow-list.
  const base = `${env("SUPABASE_URL")}/functions/v1/decide?id=${row.id}`;
  const approveUrl = `${base}&a=approve&t=${approveToken}`;
  const rejectUrl = `${base}&a=reject&t=${rejectToken}`;

  const smtpUser = env("SMTP_USER");
  const smtpPass = env("SMTP_PASS");
  if (!smtpUser || !smtpPass) {
    console.error("SMTP_CONFIG_MISSING");
    await admin.from("login_requests").delete().eq("id", row.id);
    return json({ error: "mail_config" }, 503);
  }

  const smtp = new SMTPClient({
    connection: {
      hostname: "smtp.naver.com",
      port: 465,
      tls: true,
      auth: { username: smtpUser, password: smtpPass },
    },
  });
  try {
    await smtp.send({
      from: `xyock <${FROM_ADDRESS}>`,
      to: data.user.email,
      subject: "[xyock] New login attempt",
      content: "There was a login attempt with your email in XYOCK. If it was you, press Yes. If it wasn't, press No. This request expires in 5 minutes.",
      html: `
        <div style="margin:0;padding:32px 16px;background:#080b09;color:#f4f7f5;font-family:Arial,sans-serif">
          <div style="max-width:480px;margin:0 auto;padding:28px;border:1px solid #29352e;border-radius:18px;background:#121916">
            <div style="font-size:12px;letter-spacing:3px;color:#8fe6b8;font-weight:700">XYOCK SECURITY</div>
            <h2 style="margin:18px 0 12px;font-size:22px">New login attempt</h2>
            <p style="font-size:15px;line-height:1.65;color:#d4ded8">There was a login attempt with your email in XYOCK. If it was you, press Yes. If it wasn't, press No.</p>
            <p style="font-size:12px;color:#9aa79f">This request expires in 5 minutes. The login will only continue after you confirm.</p>
            <div style="margin:24px 0 12px">
              <a href="${approveUrl}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 25px;border-radius:999px;background:#a7f3d0;color:#06120c;text-decoration:none;font-size:15px;font-weight:700">YES</a>
              <a href="${rejectUrl}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 25px;border:1px solid #68756e;border-radius:999px;background:#202a25;color:#f4f7f5;text-decoration:none;font-size:15px;font-weight:700">NO</a>
            </div>
            <p style="font-size:11px;color:#78867e">If this wasn't you, choose NO. Never forward this email or its links.</p>
          </div>
        </div>
      `,
    });
  } catch (e) {
    console.error("MAIL_ERROR", String(e));
    await admin.from("login_requests").delete().eq("id", row.id);
    return json({ error: "mail" }, 503);
  } finally {
    try { await smtp.close(); } catch { /* ignore */ }
  }

  return json({ request_id: row.id, poll_token: pollToken, expires_in: 300 });
});