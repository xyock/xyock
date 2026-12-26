import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import * as ort from "npm:onnxruntime-web@1.18.0/wasm";

const MODEL_URL = "https://raw.githubusercontent.com/xyock/xyock/c8c74a0afd409ab5b39126edbfbd93f98016f8c7/xyock-ai/models/xyock-ai.onnx";
const WASM_URL = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/ort-wasm-simd.wasm";
const ALLOWED_ORIGINS = new Set(["https://xyock.github.io"]);
const EOS = 256;
const MAX_PROMPT = 500;
const MAX_TOKENS = 48;
const encoder = new TextEncoder();
// ONNX Runtime Web 1.18.x references the Node.js __dirname global in its ESM WASM loader.
// Supabase runs Deno, so provide a harmless path fallback; wasmBinary below supplies the actual bytes.
(globalThis as Record<string, unknown>).__dirname ??= "/";
let sessionPromise: Promise<ort.InferenceSession> | null = null;
let bytesPromise: Promise<ArrayBuffer> | null = null;
let wasmBytesPromise: Promise<Uint8Array> | null = null;

function json(data: Record<string, unknown>, status: number, origin: string | null) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(data), { status, headers });
}

function publicKeys(): Set<string> {
  const keys = new Set<string>();
  for (const name of ["SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY"]) {
    const value = Deno.env.get(name);
    if (value) keys.add(value);
  }
  try {
    const values = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
    if (values && typeof values === "object") {
      for (const value of Object.values(values)) if (typeof value === "string") keys.add(value);
    }
  } catch { /* use environment fallbacks */ }
  return keys;
}

function adminKey(): string | null {
  const direct = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (direct) return direct;
  try {
    const values = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (typeof values.default === "string") return values.default;
    const first = Object.values(values).find((value) => typeof value === "string");
    return typeof first === "string" ? first : null;
  } catch { return null; }
}

function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip")?.trim()
    || req.headers.get("x-real-ip")?.trim()
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
}

async function isAuthenticated(token: string): Promise<boolean> {
  const base = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY");
  if (!base || !key || !token) return false;
  try {
    const response = await fetch(base + "/auth/v1/user", {
      headers: { apikey: key, Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch { return false; }
}

async function guestQuota(ip: string, key: string) {
  const base = Deno.env.get("SUPABASE_URL");
  if (!base) return null;
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode("xyock-guest-daily-limit:" + ip));
  const hash = Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, "0")).join("");
  const response = await fetch(base + "/rest/v1/rpc/xyock_consume_guest_request", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: "Bearer " + key },
    body: JSON.stringify({ p_ip_hash: hash }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const result = await response.json();
  const row = Array.isArray(result) ? result[0] : result;
  if (!row || typeof row.allowed !== "boolean") return null;
  return { allowed: row.allowed, remaining: Number(row.remaining) || 0 };
}

async function modelBytes(): Promise<ArrayBuffer> {
  if (!bytesPromise) {
    bytesPromise = (async () => {
      const response = await fetch(MODEL_URL, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error("Model download HTTP " + response.status);
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength < 100_000 || bytes.byteLength > 20_000_000) throw new Error("Unexpected model size");
      return bytes;
    })().catch((error) => { bytesPromise = null; throw error; });
  }
  return await bytesPromise;
}

async function wasmBytes(): Promise<Uint8Array> {
  if (!wasmBytesPromise) {
    wasmBytesPromise = (async () => {
      const response = await fetch(WASM_URL, {
        headers: { Accept: "application/wasm, application/octet-stream" },
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error("ONNX WASM download HTTP " + response.status);
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength < 100_000 || buffer.byteLength > 20_000_000) {
        throw new Error("Unexpected ONNX WASM binary size: " + buffer.byteLength);
      }
      return new Uint8Array(buffer);
    })().catch((error) => {
      wasmBytesPromise = null;
      throw error;
    });
  }
  return await wasmBytesPromise;
}

async function getSession(): Promise<ort.InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      // Deno's ESM loader cannot dynamically import an HTTPS .mjs loader.
      // Supply the WASM bytes directly so ONNX Runtime does not resolve remote loader URLs.
      Object.assign(ort.env.wasm, { wasmBinary: await wasmBytes() });
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      const session = await ort.InferenceSession.create(await modelBytes(), {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      });
      if (!session.inputNames.includes("input_ids") || !session.outputNames.includes("logits")) {
        throw new Error("Unexpected ONNX input/output signature");
      }
      return session;
    })().catch((error) => { sessionPromise = null; throw error; });
  }
  return await sessionPromise;
}

function sample(scores: Float32Array): number {
  const candidates = Array.from({ length: scores.length }, (_, i) => i)
    .sort((a, b) => scores[b] - scores[a]).slice(0, 16);
  const max = scores[candidates[0]];
  const weights = candidates.map((i) => Math.exp((scores[i] - max) / 0.85));
  const total = weights.reduce((a, b) => a + b, 0);
  let value = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    value -= weights[i];
    if (value <= 0) return candidates[i];
  }
  return candidates[0];
}

async function generate(prompt: string, count: number) {
  const session = await getSession();
  const contextSize = 128;
  const vocabSize = 257;
  const tokens = Array.from(encoder.encode(prompt)).slice(-contextSize);
  if (!tokens.length) tokens.push(32);
  const generated: number[] = [];

  for (let step = 0; step < count; step++) {
    const context = tokens.slice(-contextSize);
    const ids = new BigInt64Array(contextSize);
    for (let i = 0; i < context.length; i++) ids[i] = BigInt(context[i]);
    const result = await session.run({
      input_ids: new ort.Tensor("int64", ids, [1, contextSize]),
    });
    const logitsTensor = result.logits;
    if (!logitsTensor || logitsTensor.dims.join(",") !== "1,128,257") {
      throw new Error("Unexpected logits tensor shape");
    }
    const all = logitsTensor.data as Float32Array;
    const offset = (context.length - 1) * vocabSize;
    const scores = all.slice(offset, offset + vocabSize);
    if (scores.length !== vocabSize || !scores.every(Number.isFinite)) {
      throw new Error("Invalid model logits");
    }
    const next = sample(scores);
    if (next === EOS) break;
    tokens.push(next);
    generated.push(next);
  }

  return {
    answer: new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(generated)).trim(),
    generated_tokens: generated.length,
  };
}

export default {
  async fetch(req: Request): Promise<Response> {
    const origin = req.headers.get("origin");
    if (req.method === "OPTIONS") return json({}, 204, origin);
    if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403, origin);

    if (req.method === "GET") {
      return json({ service: "xyock-inference", model: "xyock/xyock-ai", status: "online", runtime: "onnxruntime-web-wasm" }, 200, origin);
    }
    if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);

    const suppliedKey = req.headers.get("apikey") || "";
    if (!suppliedKey || !publicKeys().has(suppliedKey)) {
      return json({ error: "A valid Supabase publishable key is required." }, 401, origin);
    }
    const size = Number(req.headers.get("content-length") || "0");
    if (size > 12000) return json({ error: "Request body is too large." }, 413, origin);

    let body: Record<string, unknown>;
    try { body = await req.json(); }
    catch { return json({ error: "Invalid JSON request." }, 400, origin); }

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > MAX_PROMPT) {
      return json({ error: "prompt must contain 1 to " + MAX_PROMPT + " characters." }, 400, origin);
    }
    const requested = Number(body.max_new_tokens);
    const count = Number.isFinite(requested) ? Math.max(1, Math.min(MAX_TOKENS, Math.floor(requested))) : 24;

    const bearer = req.headers.get("authorization") || "";
    const token = bearer.replace(/^Bearer\s+/i, "").trim();
    const authenticated = await isAuthenticated(token);
    const key = adminKey();
    if (!key) return json({ error: "Inference quota configuration is unavailable." }, 503, origin);

    let remaining: number | null = null;
    if (!authenticated) {
      try {
        const quota = await guestQuota(clientIp(req), key);
        if (!quota) return json({ error: "Guest quota service is unavailable." }, 503, origin);
        if (!quota.allowed) return json({ error: "Daily guest request limit reached." }, 429, origin);
        remaining = quota.remaining;
      } catch (error) {
        console.error("Guest quota check failed:", error);
        return json({ error: "Guest quota service is unavailable." }, 503, origin);
      }
    }

    try {
      const result = await generate(prompt, count);
      return json({ ok: true, model: "xyock/xyock-ai", ...result, remaining }, 200, origin);
    } catch (error) {
      console.error("XYOCK ONNX inference failed:", error);
      return json({ error: "XYOCK AI 추론에 실패했습니다. 잠시 후 다시 시도해 주세요." }, 503, origin);
    }
  },
};
