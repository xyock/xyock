"""Train XYOCK AI from random initialization; no pretrained weights or APIs."""
import argparse
import os
import random
import time

import torch

from model import DEFAULT_CONFIG, XYOCKLanguageModel
from tokenizer import encode

STARTER_TEXT = """
안녕하세요. 나는 XYOCK AI입니다. 나는 공개된 사전학습 모델을 사용하지 않고 무작위 가중치에서 시작합니다.
인공지능은 데이터를 바탕으로 패턴을 학습하는 컴퓨터 프로그램입니다.
파이썬은 프로그래밍 언어입니다. HTML은 웹 페이지의 구조를 표현합니다.
태양은 지구에 빛과 열을 전달합니다. 물은 수소와 산소로 이루어져 있습니다.
질문을 이해하고 답을 만드는 언어 모델을 직접 실험하고 있습니다.
Hello. I am XYOCK AI, a language model trained from random initialization.
A computer follows instructions written by people. Python is a programming language.
The Earth moves around the Sun. Water is made of hydrogen and oxygen.
Learning from examples changes the model parameters through optimization.
"""


def load_checkpoint(path, device):
    try:
        return torch.load(path, map_location=device, weights_only=True)
    except TypeError:
        # Compatibility with older PyTorch releases.
        return torch.load(path, map_location=device)


def main():
    parser = argparse.ArgumentParser(description="Train XYOCK AI from scratch")
    parser.add_argument("--text-file", help="UTF-8 plain-text training corpus")
    parser.add_argument("--steps", type=int, default=1200, help="Total target step, including resumed steps")
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--save-every", type=int, default=300)
    parser.add_argument("--output", default="checkpoints/xyock-ai.pt")
    parser.add_argument("--resume", action="store_true", help="Continue from the checkpoint at --output")
    args = parser.parse_args()

    if args.steps < 1 or args.batch_size < 1 or args.save_every < 1:
        parser.error("--steps, --batch-size, and --save-every must be positive integers")

    random.seed(42)
    torch.manual_seed(42)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(42)
    device = "cuda" if torch.cuda.is_available() else "cpu"

    if args.text_file:
        with open(args.text_file, "r", encoding="utf-8") as source:
            text = source.read()
    else:
        text = STARTER_TEXT
        print("Using the tiny built-in starter corpus. Add a larger, properly licensed corpus for useful results.")

    tokens = torch.tensor(encode(text), dtype=torch.long)
    context = DEFAULT_CONFIG["context_size"]
    if len(tokens) < context + 2:
        repeats = (context + 2) // max(1, len(tokens)) + 1
        tokens = tokens.repeat(repeats)

    if args.resume and not os.path.isfile(args.output):
        raise FileNotFoundError(f"Cannot resume: checkpoint not found at {args.output}")

    checkpoint = load_checkpoint(args.output, device) if args.resume else None
    config = checkpoint["config"] if checkpoint else DEFAULT_CONFIG

    model = XYOCKLanguageModel(config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    start_step = 0

    if checkpoint:
        model.load_state_dict(checkpoint["model_state"])
        if "optimizer_state" in checkpoint:
            optimizer.load_state_dict(checkpoint["optimizer_state"])
        start_step = int(checkpoint.get("step", 0))
        print(f"Resuming from step {start_step}")

    if args.steps <= start_step:
        print(f"Checkpoint already reached step {start_step}; target is {args.steps}. Nothing to train.")
        return

    os.makedirs(os.path.dirname(args.output) or ".", exist_ok=True)
    print(f"Training on {device}; corpus tokens={len(tokens)}; target step={args.steps}")
    started = time.time()
    model.train()

    for step in range(start_step + 1, args.steps + 1):
        starts = torch.randint(0, len(tokens) - context - 1, (args.batch_size,))
        x = torch.stack([tokens[i:i + context] for i in starts]).to(device)
        y = torch.stack([tokens[i + 1:i + context + 1] for i in starts]).to(device)
        _, loss = model(x, y)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()

        if step == start_step + 1 or step % 50 == 0:
            print(f"step {step}/{args.steps} | loss {loss.item():.4f} | elapsed {time.time()-started:.1f}s")

        if step % args.save_every == 0 or step == args.steps:
            payload = {
                "model_state": model.state_dict(),
                "optimizer_state": optimizer.state_dict(),
                "config": model.config,
                "step": step,
                "loss": float(loss.item()),
            }
            temporary_path = args.output + ".tmp"
            torch.save(payload, temporary_path)
            os.replace(temporary_path, args.output)
            print(f"Checkpoint saved: {args.output} (step {step})")

    print("Training segment finished. This small starter model is an experiment, not a ChatGPT-level system.")


if __name__ == "__main__":
    main()
