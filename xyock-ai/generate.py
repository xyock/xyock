"""Load only XYOCK AI checkpoints created by train.py."""
import os
import torch

from model import XYOCKLanguageModel
from tokenizer import encode, decode

ROOT = os.path.dirname(os.path.abspath(__file__))
CHECKPOINT_PATH = os.environ.get(
    "XYOCK_AI_CHECKPOINT", os.path.join(ROOT, "checkpoints", "xyock-ai.pt")
)

def answer(prompt, max_new_tokens=180):
    if not os.path.isfile(CHECKPOINT_PATH):
        raise FileNotFoundError("학습된 체크포인트가 없습니다. 먼저 train.py를 실행하세요.")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    try:
        checkpoint = torch.load(CHECKPOINT_PATH, map_location=device, weights_only=True)
    except TypeError:
        checkpoint = torch.load(CHECKPOINT_PATH, map_location=device)
    model = XYOCKLanguageModel(checkpoint["config"]).to(device)
    model.load_state_dict(checkpoint["model_state"])
    model.eval()
    prompt_ids = encode(prompt, add_eos=False)
    context = model.config["context_size"]
    prompt_ids = prompt_ids[-context:] or [256]
    input_ids = torch.tensor([prompt_ids], dtype=torch.long, device=device)
    output = model.generate(input_ids, max_new_tokens=max_new_tokens)
    generated = output[0, len(prompt_ids):].tolist()
    return decode(generated).strip()
