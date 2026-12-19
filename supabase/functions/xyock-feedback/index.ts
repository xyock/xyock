import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const ALLOWED_ORIGINS = new Set(["https://xyock.com", "https://www.xyock.com", "https://xyock.github.io"]);

function corsHeaders(origin: string | null): Record<string, string> {
  return {
    ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  };
}

const validCategories = new Set(["incorrect", "unsafe", "harassment", "privacy", "spam", "other"]);
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders(origin) });

function getAdminClient() {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !key) throw new Error("Supabase server configuration is incomplete.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function getStats(admin: ReturnType<typeof getAdminClient>) {
  const [up, down, reports] = await Promise.all([
    admin.from("xyock_answer_votes").select("id", { count: "exact", head: true }).eq("vote", "up"),
    admin.from("xyock_answer_votes").select("id", { count: "exact", head: true }).eq("vote", "down"),
    admin.from("xyock_answer_reports").select("id", { count: "exact", head: true }),
  ]);
  const error = up.error ?? down.error ?? reports.error;
  if (error) throw error;
  return {
    thumbsUp: up.count ?? 0,
    thumbsDown: down.count ?? 0,
    reports: reports.count ?? 0,
  };
}

async function deliverReport(report: {
  id: string;
  answer_id: string;
  answer_text: string;
  category: string;
  reason: string;
  created_at: string;
}) {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  if (!serviceKey || !supabaseUrl) return { sent: false, status: "pending_config", error: null };

  const response = await fetch(supabaseUrl + "/functions/v1/xyock-mailer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + serviceKey,
      "apikey": serviceKey,
    },
    body: JSON.stringify({
      template: "report_notice",
      reportId: report.id,
      answerId: report.answer_id,
      answerText: report.answer_text,
      category: report.category,
      reason: report.reason,
      createdAt: report.created_at,
    }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.sent) {
    const status = result.error === "mail_config" ? "pending_config" : "failed";
    return { sent: false, status, error: String(result.error || "SMTP delivery failed").slice(0, 300) };
  }
  return { sent: true, status: "sent", error: null };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const reply = (body: unknown, status = 200) => json(body, status, origin);
  if (request.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403, headers: corsHeaders(null) });
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "origin_not_allowed" }, 403);
  if (request.method !== "POST") return reply({ error: "Method Not Allowed" }, 405);

  try {
    const authorization = request.headers.get("Authorization") ?? "";
    const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply({ error: "로그인이 필요합니다." }, 401);

    const admin = getAdminClient();
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) return reply({ error: "인증이 만료되었습니다. 다시 로그인해 주세요." }, 401);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return reply({ error: "요청 형식이 올바르지 않습니다." }, 400);
    const action = String(body.action ?? "");
    if (action === "stats") {
      return reply({ ok: true, counts: await getStats(admin) });
    }

    const answerId = String(body.answerId ?? "").trim();
    if (!answerId || answerId.length > 160) return reply({ error: "답변 식별자가 올바르지 않습니다." }, 400);

    if (action === "vote") {
      const vote = body.vote;
      if (vote !== null && vote !== "up" && vote !== "down") return reply({ error: "평가 값이 올바르지 않습니다." }, 400);
      if (vote === null) {
        const { error } = await admin.from("xyock_answer_votes")
          .delete().eq("user_id", user.id).eq("answer_id", answerId);
        if (error) throw error;
      } else {
        const { error } = await admin.from("xyock_answer_votes").upsert({
          user_id: user.id,
          answer_id: answerId,
          vote,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,answer_id" });
        if (error) throw error;
      }
      return reply({ ok: true, counts: await getStats(admin) });
    }

    if (action === "report") {
      const category = String(body.category ?? "other");
      const reason = String(body.reason ?? "").trim().slice(0, 1500);
      const answerText = String(body.answerText ?? "").slice(0, 4000);
      if (!validCategories.has(category)) return reply({ error: "신고 사유가 올바르지 않습니다." }, 400);

      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const recent = await admin.from("xyock_answer_reports")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", hourAgo);
      if (recent.error) throw recent.error;
      if ((recent.count ?? 0) >= 10) return reply({ error: "신고는 한 시간에 최대 10건까지 접수할 수 있습니다." }, 429);

      const inserted = await admin.from("xyock_answer_reports").insert({
        user_id: user.id,
        answer_id: answerId,
        answer_text: answerText,
        category,
        reason,
        email_status: "pending",
      }).select("id,answer_id,answer_text,category,reason,created_at").single();
      if (inserted.error || !inserted.data) throw inserted.error ?? new Error("신고를 저장하지 못했습니다.");

      const delivery = await deliverReport(inserted.data);
      await admin.from("xyock_answer_reports").update({
        email_status: delivery.status,
        email_sent_at: delivery.sent ? new Date().toISOString() : null,
        email_error: delivery.error,
      }).eq("id", inserted.data.id);

      return reply({
        ok: true,
        saved: true,
        emailSent: delivery.sent,
        emailStatus: delivery.status,
        message: delivery.sent
          ? "신고가 접수되어 관리자 이메일로 전달되었습니다."
          : delivery.status === "pending_config"
            ? "신고는 저장됐지만 이메일 발송 설정이 아직 완료되지 않았습니다."
            : "신고는 저장됐지만 이메일 발송에 실패했습니다.",
        counts: await getStats(admin),
      });
    }

    return reply({ error: "지원하지 않는 요청입니다." }, 400);
  } catch (error) {
    console.error("xyock-feedback error", error);
    return reply({ error: error instanceof Error ? error.message : "서버 오류가 발생했습니다." }, 500);
  }
});
