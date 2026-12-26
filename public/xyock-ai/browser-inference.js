/* XYOCK AI browser-local ONNX inference. No hosted AI API is used. */
(() => {
  "use strict";

  const MODEL_URL =
    "https://raw.githubusercontent.com/xyock/xyock/c8c74a0afd409ab5b39126edbfbd93f98016f8c7/xyock-ai/models/xyock-ai.onnx";
  const ORT_SCRIPT_URL =
    "https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/ort.wasm-core.min.js";
  const ORT_WASM_BASE =
    "https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/";
  const CONTEXT_SIZE = 128;
  const VOCAB_SIZE = 257;
  const EOS_TOKEN = 256;
  const MAX_PROMPT_CHARS = 500;
  const MAX_GENERATION_TOKENS = 48;

  let ortPromise = null;
  let sessionPromise = null;

  function loadOrtRuntime() {
    if (window.ort && window.ort.InferenceSession) {
      return Promise.resolve(window.ort);
    }
    if (ortPromise) return ortPromise;

    ortPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = ORT_SCRIPT_URL;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.onload = () => {
        if (window.ort && window.ort.InferenceSession) {
          resolve(window.ort);
        } else {
          ortPromise = null;
          reject(new Error("ONNX Runtime Web을 초기화하지 못했습니다."));
        }
      };
      script.onerror = () => {
        ortPromise = null;
        reject(new Error("ONNX Runtime Web 파일을 불러오지 못했습니다."));
      };
      document.head.appendChild(script);
    });
    return ortPromise;
  }

  async function loadSession() {
    if (!sessionPromise) {
      sessionPromise = (async () => {
        const ort = await loadOrtRuntime();

        // wasm-core has no worker proxy or multi-thread dependency.
        ort.env.wasm.wasmPaths = ORT_WASM_BASE;
        if (ort.env.wasm.numThreads !== undefined) ort.env.wasm.numThreads = 1;
        if (ort.env.wasm.proxy !== undefined) ort.env.wasm.proxy = false;

        const response = await fetch(MODEL_URL, {
          mode: "cors",
          cache: "force-cache",
          credentials: "omit",
        });
        if (!response.ok) {
          throw new Error("XYOCK AI 모델 다운로드 실패 (HTTP " + response.status + ").");
        }

        const modelBytes = await response.arrayBuffer();
        if (modelBytes.byteLength < 100_000 || modelBytes.byteLength > 20_000_000) {
          throw new Error("다운로드한 모델 파일의 크기가 올바르지 않습니다.");
        }

        const session = await ort.InferenceSession.create(modelBytes, {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "all",
        });

        if (!session.inputNames.includes("input_ids") ||
            !session.outputNames.includes("logits")) {
          throw new Error("XYOCK AI 모델의 입력 또는 출력 구조가 예상과 다릅니다.");
        }
        return session;
      })().catch((error) => {
        sessionPromise = null;
        throw error;
      });
    }
    return await sessionPromise;
  }

  function chooseNextToken(scores) {
    // Greedy decoding keeps the small starter model's output reproducible.
    let bestIndex = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < scores.length; i++) {
      const score = scores[i];
      if (Number.isFinite(score) && score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    return bestIndex;
  }

  async function generate(prompt, maxNewTokens = 24) {
    const cleanPrompt = String(prompt ?? "").trim().slice(0, MAX_PROMPT_CHARS);
    if (!cleanPrompt) throw new Error("질문을 입력해 주세요.");

    const requested = Number(maxNewTokens);
    const tokenLimit = Number.isFinite(requested)
      ? Math.max(1, Math.min(MAX_GENERATION_TOKENS, Math.floor(requested)))
      : 24;

    const session = await loadSession();
    const encoder = new TextEncoder();
    const decoder = new TextDecoder("utf-8", { fatal: false });
    const tokens = Array.from(encoder.encode(cleanPrompt)).slice(-CONTEXT_SIZE);
    const generated = [];

    for (let step = 0; step < tokenLimit; step++) {
      const context = tokens.slice(-CONTEXT_SIZE);
      const inputData = new BigInt64Array(CONTEXT_SIZE);
      for (let i = 0; i < context.length; i++) {
        inputData[i] = BigInt(context[i]);
      }

      const inputTensor = new window.ort.Tensor(
        "int64",
        inputData,
        [1, CONTEXT_SIZE],
      );
      const outputs = await session.run({ input_ids: inputTensor });
      const output = outputs.logits;

      if (!output || output.dims.join(",") !== "1,128,257") {
        throw new Error("XYOCK AI 추론 결과의 텐서 구조가 올바르지 않습니다.");
      }

      const values = output.data;
      const offset = (context.length - 1) * VOCAB_SIZE;
      const scores = values.slice(offset, offset + VOCAB_SIZE);
      if (scores.length !== VOCAB_SIZE ||
          !Array.from(scores).every(Number.isFinite)) {
        throw new Error("XYOCK AI가 유효하지 않은 값을 반환했습니다.");
      }

      const nextToken = chooseNextToken(scores);
      if (nextToken === EOS_TOKEN) break;

      tokens.push(nextToken);
      generated.push(nextToken);
    }

    return {
      answer: decoder.decode(new Uint8Array(generated)).trim(),
      generated_tokens: generated.length,
      runtime: "browser-wasm",
    };
  }

  window.XYOCKAI = Object.freeze({ generate });
})();
