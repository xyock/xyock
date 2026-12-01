"""A tiny UTF-8 byte tokenizer created for XYOCK AI. No pretrained vocabulary."""
EOS_TOKEN = 256
VOCAB_SIZE = 257

def encode(text):
    return list(text.encode("utf-8")) + [EOS_TOKEN]

def decode(token_ids):
    data = bytes(int(token) for token in token_ids if 0 <= int(token) < 256)
    return data.decode("utf-8", errors="ignore")
