import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const root = resolve(process.cwd());
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".onnx": "application/octet-stream",
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    const target = resolve(root, "." + pathname);
    if (target !== root && !target.startsWith(root + sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const details = await stat(target);
    if (!details.isFile()) {
      response.writeHead(404).end("Not found");
      return;
    }
    const content = await readFile(target);
    response.writeHead(200, {
      "Content-Type": mimeTypes[extname(target)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(content);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const address = server.address();
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });

try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto(
    `http://127.0.0.1:${address.port}/xyock-ai/browser-inference-smoke.html`,
    { waitUntil: "domcontentloaded", timeout: 30000 },
  );

  await page.waitForFunction(
    () => document.querySelector("#result")?.dataset.status !== "pending",
    { timeout: 150000 },
  );

  const status = await page.locator("#result").getAttribute("data-status");
  const resultText = await page.locator("#result").textContent();
  process.stdout.write(resultText + "\n");

  if (status !== "success") {
    throw new Error("Browser ONNX inference failed: " + resultText);
  }

  const result = JSON.parse(resultText);
  if (result.runtime !== "browser-wasm" ||
      !Number.isInteger(result.generated_tokens) ||
      result.generated_tokens < 1) {
    throw new Error("Browser ONNX inference returned an invalid result.");
  }

  if (errors.length) {
    throw new Error("Browser console errors: " + errors.join(" | "));
  }

  console.log("PASS: XYOCK AI generated tokens directly in Chromium.");
} finally {
  await browser.close();
  await new Promise((resolveClose, rejectClose) =>
    server.close((error) => error ? rejectClose(error) : resolveClose())
  );
}
