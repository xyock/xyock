import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const ALLOWED_ORIGINS = new Set(["https://xyock.com", "https://www.xyock.com", "https://xyock.github.io"]);

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  };
}

const env = (key: string) => Deno.env.get(key) ?? "";
const FROM_ADDRESS = "unknown675@naver.com";
const REPORT_ADDRESS = "unknown675@naver.com";

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json; charset=utf-8" },
  });
}

function safeEqual(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}

function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function safeProjectLink(raw: unknown, expectedPath: string) {
  if (typeof raw !== "string" || raw.length > 2500) return null;
  try {
    const candidate = new URL(raw);
    const base = new URL(env("SUPABASE_URL"));
    if (candidate.protocol !== "https:" || candidate.origin !== base.origin ||
        candidate.pathname !== expectedPath) return null;
    return candidate.toString();
  } catch {
    return null;
  }
}

function layout(title: string, body: string) {
  return "<div style=\"margin:0;padding:32px 16px;background:#080b09;color:#f4f7f5;font-family:Arial,sans-serif\">" +
    "<div style=\"max-width:500px;margin:0 auto;padding:28px;border:1px solid #29352e;border-radius:18px;background:#121916\">" +
    "<div style=\"font-size:12px;letter-spacing:3px;color:#8fe6b8;font-weight:700\">XYOCK</div>" +
    "<h2 style=\"margin:18px 0 12px;font-size:22px\">" + escapeHtml(title) + "</h2>" +
    body +
    "<p style=\"margin-top:24px;color:#78867e;font-size:11px\">This message was sent automatically by XYOCK.</p>" +
    "</div></div>";
}

async function buildMessage(body: Record<string, unknown>) {
  const template = String(body.template ?? "");
  const recipient = body.to;
  if (template !== "report_notice" && !validEmail(recipient)) return null;
  const to: string = validEmail(recipient) ? recipient : REPORT_ADDRESS;

  if (template === "signup_confirmation") {
    const actionLink = safeProjectLink(body.actionLink, "/auth/v1/verify");
    if (!actionLink) return null;
    return {
      to,
      subject: "[xyock] Confirm your email address",
      content: "Welcome to XYOCK. Confirm your email address using this link: " + actionLink,
      html: layout("Confirm your email address",
        "<p style=\"font-size:15px;line-height:1.65;color:#d4ded8\">Thanks for creating a XYOCK account. Confirm this email address to finish creating your account.</p>" +
        "<p style=\"margin:26px 0\"><a href=\"" + escapeHtml(actionLink) + "\" style=\"display:inline-block;padding:13px 24px;border-radius:999px;background:#a7f3d0;color:#06120c;text-decoration:none;font-size:15px;font-weight:700\">CONFIRM EMAIL</a></p>" +
        "<p style=\"font-size:12px;color:#9aa79f\">After confirming, return to XYOCK and sign in. Your first login will send a separate YES/NO approval email.</p>"),
    };
  }

  if (template === "login_approval") {
    const approveUrl = safeProjectLink(body.approveUrl, "/functions/v1/decide");
    const rejectUrl = safeProjectLink(body.rejectUrl, "/functions/v1/decide");
    if (!approveUrl || !rejectUrl) return null;
    const approve = new URL(approveUrl);
    const reject = new URL(rejectUrl);
    if (approve.searchParams.get("a") !== "approve" ||
        reject.searchParams.get("a") !== "reject" ||
        approve.searchParams.get("id") !== reject.searchParams.get("id") ||
        !approve.searchParams.get("t") || !reject.searchParams.get("t")) return null;
    return {
      to,
      subject: "[xyock] New login attempt",
      content: "There was a login attempt with your email in XYOCK. If it was you, press Yes. If it wasn't, press No. This request expires in 5 minutes.",
      html: layout("New login attempt",
        "<p style=\"font-size:15px;line-height:1.65;color:#d4ded8\">There was a login attempt with your email in XYOCK. If it was you, press Yes. If it wasn't, press No.</p>" +
        "<p style=\"font-size:12px;color:#9aa79f\">This request expires in 5 minutes. The login will only continue after you confirm.</p>" +
        "<div style=\"margin:24px 0 12px\">" +
        "<a href=\"" + escapeHtml(approveUrl) + "\" style=\"display:inline-block;margin:0 8px 8px 0;padding:13px 25px;border-radius:999px;background:#a7f3d0;color:#06120c;text-decoration:none;font-size:15px;font-weight:700\">YES</a>" +
        "<a href=\"" + escapeHtml(rejectUrl) + "\" style=\"display:inline-block;margin:0 8px 8px 0;padding:13px 25px;border:1px solid #68756e;border-radius:999px;background:#202a25;color:#f4f7f5;text-decoration:none;font-size:15px;font-weight:700\">NO</a>" +
        "</div><p style=\"font-size:11px;color:#78867e\">If this wasn't you, choose NO. Never forward this email or its links.</p>"),
    };
  }

  if (template === "report_notice") {
    const category = String(body.category ?? "other").slice(0, 40);
    const reportId = String(body.reportId ?? "").slice(0, 80);
    const answerId = String(body.answerId ?? "").slice(0, 160);
    const reason = String(body.reason ?? "(추가 설명 없음)").slice(0, 1500);
    const answerText = String(body.answerText ?? "(답변 내용 없음)").slice(0, 4000);
    const createdAt = String(body.createdAt ?? "").slice(0, 80);
    const textBody = [
      "XYOCK 답변 신고",
      "신고 ID: " + reportId,
      "답변 ID: " + answerId,
      "신고 사유: " + category,
      "접수 시각: " + createdAt,
      "신고 설명: " + reason,
      "신고된 답변: " + answerText,
    ].join("\n\n");
    return {
      to: REPORT_ADDRESS,
      subject: "[xyock] 답변 신고 · " + category.replace(/[\r\n]/g, " "),
      content: textBody,
      html: layout("XYOCK 답변 신고",
        "<p><b>신고 ID:</b> " + escapeHtml(reportId) + "</p>" +
        "<p><b>답변 ID:</b> " + escapeHtml(answerId) + "</p>" +
        "<p><b>신고 사유:</b> " + escapeHtml(category) + "</p>" +
        "<p><b>접수 시각:</b> " + escapeHtml(createdAt) + "</p>" +
        "<h3>신고 설명</h3><pre style=\"white-space:pre-wrap;font-family:inherit;color:#d4ded8\">" + escapeHtml(reason) + "</pre>" +
        "<h3>신고된 답변</h3><pre style=\"white-space:pre-wrap;font-family:inherit;color:#d4ded8\">" + escapeHtml(answerText) + "</pre>"),
    };
  }

  if (template === "transactional_notice") {
    const subject = String(body.subject ?? "").replace(/[\r\n]/g, " ").trim().slice(0, 120);
    const title = String(body.title ?? "XYOCK notification").trim().slice(0, 100);
    const message = String(body.message ?? "").trim().slice(0, 4000);
    if (!subject || !message) return null;
    return {
      to,
      subject,
      content: title + "\n\n" + message,
      html: layout(title, "<p style=\"font-size:15px;line-height:1.7;color:#d4ded8;white-space:pre-wrap\">" + escapeHtml(message) + "</p>"),
    };
  }

  return null;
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

  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  const bearer = (req.headers.get("Authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1] ?? "";
  const apiKey = req.headers.get("apikey") ?? "";
  if (!safeEqual(bearer, serviceKey) || !safeEqual(apiKey, serviceKey)) {
    return reply({ error: "unauthorized" }, 401);
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return reply({ error: "invalid_request" }, 400);
  }

  const message = await buildMessage(body as Record<string, unknown>);
  if (!message) return reply({ error: "invalid_template_or_fields" }, 400);

  const smtpUser = env("SMTP_USER");
  const smtpPass = env("SMTP_PASS");
  if (!smtpUser || !smtpPass) {
    console.error("XYOCK_SMTP_CONFIG_MISSING");
    return reply({ error: "mail_config" }, 503);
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
      from: "xyock <" + FROM_ADDRESS + ">",
      to: message.to,
      subject: message.subject,
      content: message.content,
      html: message.html,
    });
    return reply({ ok: true, sent: true });
  } catch (error) {
    console.error("XYOCK_SMTP_SEND_FAILED", String(error).slice(0, 350));
    return reply({ error: "mail" }, 503);
  } finally {
    try { await smtp.close(); } catch { /* ignore */ }
  }
});
