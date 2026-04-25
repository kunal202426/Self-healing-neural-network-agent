"""SHNN Configuration — loads from environment variables with sensible defaults."""

import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# ── Paths ──────────────────────────────────────────────
ROOT_DIR = Path(__file__).resolve().parent.parent
CHECKPOINTS_DIR = ROOT_DIR / "checkpoints"
CHECKPOINTS_DIR.mkdir(exist_ok=True)

# ── Server ─────────────────────────────────────────────
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))

# ── Anthropic LLM ─────────────────────────────────────
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")

# ── Training Defaults ─────────────────────────────────
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "resnet18")
DEFAULT_DATASET = os.getenv("DEFAULT_DATASET", "cifar10")
DEFAULT_EPOCHS = int(os.getenv("DEFAULT_EPOCHS", "100"))
DEFAULT_BATCH_SIZE = int(os.getenv("DEFAULT_BATCH_SIZE", "64"))
DEFAULT_LR = float(os.getenv("DEFAULT_LR", "0.001"))

# ── Healing ───────────────────────────────────────────
HEALING_AUTO_APPLY = os.getenv("HEALING_AUTO_APPLY", "false").lower() == "true"
HEALING_CONFIDENCE_THRESHOLD = float(os.getenv("HEALING_CONFIDENCE_THRESHOLD", "0.75"))

# ── Fault Detection Thresholds ────────────────────────
GRAD_NORM_EXPLODING = 10.0
GRAD_NORM_WARNING = 5.0
GRAD_NORM_VANISHING = 0.01
GRAD_NORM_LOW = 0.1
LOSS_DIVERGENCE_DELTA = 0.05
ACTIVATION_SPARSITY_CRITICAL = 0.5
ACTIVATION_SPARSITY_WARNING = 0.2
VAL_TRAIN_GAP_CRITICAL = 0.2
VAL_TRAIN_GAP_WARNING = 0.1
LR_INSTABILITY_CRITICAL = 0.7
LR_INSTABILITY_WARNING = 0.4
EPOCHS_WITHOUT_IMPROVEMENT_THRESHOLD = 5
