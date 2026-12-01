"""Small decoder-only Transformer initialized from random weights."""
import torch
from torch import nn

DEFAULT_CONFIG = {
    "vocab_size": 257,
    "context_size": 128,
    "width": 128,
    "heads": 4,
    "layers": 3,
    "dropout": 0.1,
}

class XYOCKLanguageModel(nn.Module):
    def __init__(self, config=None):
        super().__init__()
        cfg = dict(DEFAULT_CONFIG)
        if config:
            cfg.update(config)
        self.config = cfg
        self.token_embedding = nn.Embedding(cfg["vocab_size"], cfg["width"])
        self.position_embedding = nn.Embedding(cfg["context_size"], cfg["width"])
        layer = nn.TransformerEncoderLayer(
            d_model=cfg["width"],
            nhead=cfg["heads"],
            dim_feedforward=cfg["width"] * 4,
            dropout=cfg["dropout"],
            activation="gelu",
            batch_first=True,
            norm_first=True,
        )
        self.blocks = nn.TransformerEncoder(layer, num_layers=cfg["layers"])
        self.norm = nn.LayerNorm(cfg["width"])
        self.output = nn.Linear(cfg["width"], cfg["vocab_size"], bias=False)
        self.output.weight = self.token_embedding.weight

    def forward(self, token_ids, targets=None):
        batch, length = token_ids.shape
        if length > self.config["context_size"]:
            raise ValueError("Input exceeds context_size")
        positions = torch.arange(length, device=token_ids.device).unsqueeze(0)
        x = self.token_embedding(token_ids) + self.position_embedding(positions)
        causal_mask = torch.triu(
            torch.ones(length, length, device=token_ids.device, dtype=torch.bool),
            diagonal=1,
        )
        x = self.blocks(x, mask=causal_mask)
        logits = self.output(self.norm(x))
        loss = None
        if targets is not None:
            loss = nn.functional.cross_entropy(
                logits.reshape(-1, logits.size(-1)), targets.reshape(-1)
            )
        return logits, loss

    @torch.no_grad()
    def generate(self, token_ids, max_new_tokens=160, temperature=0.85, top_k=40):
        self.eval()
        for _ in range(max_new_tokens):
            window = token_ids[:, -self.config["context_size"]:]
            logits, _ = self(window)
            logits = logits[:, -1, :] / max(temperature, 1e-5)
            if top_k:
                values, _ = torch.topk(logits, min(top_k, logits.size(-1)))
                logits[logits < values[:, [-1]]] = -float("inf")
            probabilities = torch.softmax(logits, dim=-1)
            next_token = torch.multinomial(probabilities, num_samples=1)
            token_ids = torch.cat((token_ids, next_token), dim=1)
            if next_token.item() == 256:
                break
        return token_ids
