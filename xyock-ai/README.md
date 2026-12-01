# XYOCK AI

A small language-model experiment built from scratch with Python and HTML.

## Principles

- No pretrained model, pretrained weights, hosted model, or external AI API.
- The tokenizer is implemented here as UTF-8 byte encoding.
- The decoder-only Transformer is initialized randomly in `model.py`.
- Training and generation run locally in Python. The HTML page is only the interface.
- The included starter corpus is intentionally tiny and only checks that the training pipeline works. It will not produce a capable general-purpose assistant.

## Run locally

Python 3.10+ is recommended.

```bash
cd xyock-ai
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python train.py --steps 1200
python app.py
```

Open http://127.0.0.1:8001.

## Train on your own corpus

Prepare a UTF-8 text file containing material you created or are licensed to use, then run:

```bash
python train.py --text-file /path/to/your-corpus.txt --steps 5000
```

For a free cloud notebook, upload this folder and the permitted training text, install the requirements, and run the same training command. If a GPU is available, PyTorch will use CUDA automatically. Free notebook sessions can disconnect, so copy the checkpoint out of the temporary runtime after training.

## Checkpoints

The trained file is written to `checkpoints/xyock-ai.pt`. It is intentionally excluded from Git because model files can become large. Keep backups in durable storage.

## Important limits

The starter model is deliberately small (128-token context, 3 Transformer layers, 128 hidden dimensions). The starter corpus is only a smoke test. Real language ability requires a much larger, carefully curated and legally usable dataset, substantial compute, repeated evaluation, and safety testing. A free cloud notebook is temporary compute, not a permanent always-on inference server.
