"""Minimal standard-library HTTP server for the XYOCK AI HTML interface."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs
from html import escape

ROOT = Path(__file__).resolve().parent
PAGE = (ROOT / "index.html").read_text(encoding="utf-8")

class Handler(BaseHTTPRequestHandler):
    def send_page(self, question="", output="", status=""):
        rendered = PAGE.replace("{{QUESTION}}", escape(question))
        rendered = rendered.replace("{{OUTPUT}}", output or '<div class="empty">메시지를 보내면 모델의 생성 결과가 여기에 표시됩니다.</div>')
        rendered = rendered.replace("{{STATUS}}", escape(status))
        payload = rendered.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        self.send_page(status="모델 상태: 체크포인트가 준비되어 있는지 확인한 뒤 질문을 보내세요.")

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length < 0 or length > 12000:
            self.send_error(413, "Request too large")
            return
        form = parse_qs(self.rfile.read(length).decode("utf-8", errors="replace"))
        question = form.get("prompt", [""])[0].strip()[:2000]
        if not question:
            self.send_page(status="질문을 입력해 주세요.")
            return
        try:
            from generate import answer
            result = answer(question)
            output = (
                '<p class="question"><strong>나</strong><br>' + escape(question) + '</p>'
                '<p class="answer"><strong>XYOCK AI</strong><br>' + escape(result or "(생성된 텍스트가 없습니다.)") + '</p>'
            )
            self.send_page(question=question, output=output, status="모델 상태: 자체 학습 체크포인트로 생성 완료")
        except FileNotFoundError as error:
            self.send_page(question=question, status=str(error))
        except Exception as error:
            self.send_page(question=question, status="생성 중 오류: " + str(error)[:300])

    def log_message(self, fmt, *args):
        print("[XYOCK AI]", fmt % args)

if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8001), Handler)
    print("XYOCK AI: http://127.0.0.1:8001")
    print("Stop with Ctrl+C")
    server.serve_forever()
