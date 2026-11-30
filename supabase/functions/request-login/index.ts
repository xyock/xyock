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
  if (error || !data.session || !data.user?.email) {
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

  // 3) 계정 이메일로 승인/거절 메일 발송
  const base = `${env("SUPABASE_URL")}/functions/v1/decide?id=${row.id}`;
  const approveUrl = `${base}&a=approve&t=${approveToken}`;
  const rejectUrl = `${base}&a=reject&t=${rejectToken}`;

  const smtp = new SMTPClient({
    connection: {
      hostname: "smtp.naver.com",
      port: 465,
      tls: true,
      auth: { username: env("SMTP_USER"), password: env("SMTP_PASS") },
    },
  });
  try {
    await smtp.send({
      from: `xyock <${FROM_ADDRESS}>`,
      to: data.user.email,
      subject: "[xyock] 로그인 승인 요청",
      content: "auto",
      html: `
        <h2>로그인 요청이 들어왔습니다</h2>
        <p>5분 안에 선택해 주세요. 본인이 시도한 로그인이 아니라면 거절을 누르세요.</p>
        <p><a href="${approveUrl}">승인</a></p>
        <p><a href="${rejectUrl}">거절</a></p>
      `,
    });
  } catch (e) {
    console.error("MAIL_ERROR", String(e));
    return json({ error: "mail" }, 500);
  } finally {
    try { await smtp.close(); } catch { /* ignore */ }
  }

  return json({ request_id: row.id, poll_token: pollToken, expires_in: 300 });
});