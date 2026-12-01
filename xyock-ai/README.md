# XYOCK AI

A small language-model experiment built from scratch with Python and HTML.

## Principles

- No pretrained model, pretrained weights, hosted model, or external AI API.
- The tokenizer is implemented here as UTF-8 byte encoding.
- The decoder-only Transformer is initialized randomly in `model.py`.
- Training and generation run in Python. The HTML page is only the interface.
- The included starter corpus is intentionally tiny and only checks that the training pipeline works. It will not produce a capable general-purpose assistant.

## Run locally

Python 3.10+ is recommended.

```bash
cd xyock-ai
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python train.py --steps 1200 --save-every 100
python app.py
```

Open http://127.0.0.1:8001.

## Run on a free cloud GPU

Kaggle Notebooks can provide GPU accelerators when available. GPU access may be queued or limited, and a notebook session is temporary.

1. Create a new Kaggle Notebook.
2. In the Notebook settings, select **Accelerator → GPU** if an option is available.
3. Run these commands in notebook cells:

```bash
!git clone https://github.com/xyock/xyock.git
%cd /kaggle/working/xyock/xyock-ai
!pip install -r requirements.txt
!python train.py --steps 1200 --save-every 100
```

The training output is saved under `xyock-ai/checkpoints/`. Save or download the checkpoint from the notebook output before the temporary session ends. Do not commit large model checkpoint files to the normal Git repository.

## Continue after a session ends

The trainer saves both model weights and optimizer state. Keep the checkpoint in the new runtime, then resume to a higher total step count:

```bash
python train.py --steps 2400 --save-every 100 --resume
```

Here, `--steps 2400` means the target total step, not 2,400 extra steps. The same training text and model configuration should be used when resuming.

## Train on your own corpus

Prepare a UTF-8 plain-text file containing material you created or are licensed to use, then run:

```bash
python train.py --text-file /path/to/your-corpus.txt --steps 5000 --save-every 100
```

For meaningful language ability, the tiny built-in starter corpus must be replaced with a much larger, carefully curated, legally usable dataset. Keep track of source, license, attribution requirements, language, and data quality.

## Checkpoints

The trained file is written to `checkpoints/xyock-ai.pt`. It is intentionally excluded from Git because model files can become large. Keep backups in durable storage.

## Important limits

The starter model is deliberately small (128-token context, 3 Transformer layers, 128 hidden dimensions). The starter corpus is only a smoke test. Real language ability requires a much larger and varied corpus, substantial compute, repeated evaluation, and safety testing. A free cloud notebook is temporary compute, not a permanent always-on inference server.
