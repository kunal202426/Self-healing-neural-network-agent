"""Health score computation — converts raw training metrics into a 0–100 composite score."""

from backend.fault_detection.types import TrainingMetrics
from backend import config


def compute_health_score(metrics: TrainingMetrics) -> int:
    """
    Compute a composite health score (0–100) from live training metrics.
    Each penalty is calibrated against thresholds from config.
    """
    score = 100.0

    gn = metrics.gradient_norm

    # ── Gradient norm penalties ────────────────────────
    if gn > config.GRAD_NORM_EXPLODING:
        score -= 30  # exploding
    elif gn > config.GRAD_NORM_WARNING:
        score -= 15
    elif gn < config.GRAD_NORM_VANISHING:
        score -= 25  # vanishing
    elif gn < config.GRAD_NORM_LOW:
        score -= 10

    # ── Loss trend penalties ──────────────────────────
    if metrics.loss_delta > config.LOSS_DIVERGENCE_DELTA:
        score -= 20  # diverging
    elif metrics.loss_delta > 0:
        score -= 10  # loss increasing

    # ── Dead neuron penalties ─────────────────────────
    if metrics.activation_sparsity > config.ACTIVATION_SPARSITY_CRITICAL:
        score -= 20
    elif metrics.activation_sparsity > config.ACTIVATION_SPARSITY_WARNING:
        score -= 10

    # ── Overfitting penalties ─────────────────────────
    if metrics.val_train_gap > config.VAL_TRAIN_GAP_CRITICAL:
        score -= 15
    elif metrics.val_train_gap > config.VAL_TRAIN_GAP_WARNING:
        score -= 7

    # ── LR instability penalties ──────────────────────
    if metrics.lr_stability > config.LR_INSTABILITY_CRITICAL:
        score -= 15
    elif metrics.lr_stability > config.LR_INSTABILITY_WARNING:
        score -= 7

    return max(0, min(100, int(score)))


def health_bar_color(score: int) -> str:
    """Return hex color for the HP bar based on score."""
    if score >= 70:
        return "#22c55e"  # green
    elif score >= 40:
        return "#f97316"  # orange
    return "#ef4444"  # red
