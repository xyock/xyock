import { createClient } from "npm:@supabase/supabase-js@2";

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const env = (k: string) => Deno.env.get(k) ?? "";

function html(title: string, message: string, status = 200, form = "") {
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>XYOCK login confirmation</title>
</head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#080b09;color:#f4f7f5;font-family:Arial,sans-serif">
<main style="width:min(440px,100%);padding:30px;box-sizing:border-box;border:1px solid #29352e;border-radius:18px;background:#121916;text-align:center">
<div style="font-size:12px;letter-spacing:3px;color:#8fe6b8;font-weight:700">XYOCK SECURITY</div>
<h2 style="margin:18px 0 12px;font-size:22px">${title}</h2>
<p style="color:#d4ded8;font-size:15px;line-height:1.65">${message}</p>
${form}
<p style="margin-top:24px;color:#829087;font-size:12px">This page can be closed after your choice.</p>
</main>
</body>
</html>`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method !== "GET" && req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, POST" } });
  }

  let id = "", action = "", token = "";
  if (req.method === "GET") {
    id = url.searchParams.get("id") ?? "";
    action = url.searchParams.get("a") ?? "";
    token = url.searchParams.get("t") ?? "";
  } else {
    const body = await req.formData().catch(() => null);
    if (!body) return html("Invalid request", "The request could not be read.", 400);
    id = String(body.get("id") ?? "");
    action = String(body.get("a") ?? "");
    token = String(body.get("t") ?? "");
  }

  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[a-f0-9]{64}$/i.test(token) || !["approve", "reject"].includes(action)) {
    return html("Invalid link", "This login confirmation link is invalid.", 400);
  }

  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });
  const { data: row, error } = await admin
    .from("login_requests")
    .select("id,status,expires_at,approve_hash,reject_hash")
    .eq("id", id)
    .maybeSingle();

  if (error || !row || row.status !== "pending" || new Date(row.expires_at).getTime() < Date.now()) {
    return html("Request expired", "This login request has expired or has already been handled.", 410);
  }

  const expected = action === "approve" ? row.approve_hash : row.reject_hash;
  if (!expected || (await sha256Hex(token)) !== expected) {
    return html("Invalid link", "This login confirmation link is invalid.", 403);
  }

  if (req.method === "GET") {
    const approve = action === "approve";
    const title = approve ? "There was a login attempt with your email in XYOCK." : "Reject this login attempt?";
    const message = approve
      ? "If this was you, press YES to continue signing in. If this wasn't you, close this page and choose NO in the email."
      : "If this wasn't you, press NO to reject the login request.";
    const label = approve ? "YES, IT WAS ME" : "NO, IT WASN'T ME";
    const color = approve ? "#a7f3d0" : "#fca5a5";
    const foreground = approve ? "#06120c" : "#260909";
    const form = `<form method="POST" style="margin-top:24px">
      <input type="hidden" name="id" value="${id}">
      <input type="hidden" name="a" value="${action}">
      <input type="hidden" name="t" value="${token}">
      <button type="submit" style="width:100%;padding:14px 20px;border:0;border-radius:999px;background:${color};color:${foreground};font-size:15px;font-weight:700;cursor:pointer">${label}</button>
    </form>`;
    return html("Confirm your choice", message, 200, form);
  }

  const nextStatus = action === "approve" ? "approved" : "rejected";
  const { data: updated, error: updateError } = await admin
    .from("login_requests")
    .update({ status: nextStatus })
    .eq("id", id)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    return html("Request already handled", "This login request has already been handled or has expired.", 409);
  }

  return action === "approve"
    ? html("Login approved", "Your login has been approved. Return to XYOCK to finish signing in.")
    : html("Login rejected", "The login request was rejected. No login session will be issued.");
});
