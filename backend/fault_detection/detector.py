"""
Fault Detector — analyzes live training metrics each epoch and returns
detected faults with severity, affected body parts, and confidence scores.
"""

from typing import Optional
from backend.fault_detection.types import (
    FaultType, FaultEvent, TrainingMetrics, FAULT_BODY_MAP,
)
from backend import config


def detect_fault(metrics: TrainingMetrics) -> Optional[FaultEvent]:
    """
    Analyze metrics and return the highest-priority detected fault, or None.
    Priority order: most severe / dangerous faults first.
    """
    gn = metrics.gradient_norm

    # ── 1. Exploding gradient (critical) ──────────────
    if gn > config.GRAD_NORM_EXPLODING:
        confidence = min(1.0, (gn - config.GRAD_NORM_EXPLODING) / 20.0 + 0.7)
        return _build_event(FaultType.EXPLODING_GRADIENT, metrics, confidence)

    # ── 2. Training divergence (critical) ─────────────
    if metrics.loss_delta > config.LOSS_DIVERGENCE_DELTA and metrics.loss > 5.0:
        confidence = min(1.0, metrics.loss_delta / 0.2 + 0.5)
        return _build_event(FaultType.DIVERGENCE, metrics, confidence)

    # ── 3. Vanishing gradient ─────────────────────────
    if gn < config.GRAD_NORM_VANISHING:
        confidence = min(1.0, (config.GRAD_NORM_VANISHING - gn) / 0.01 + 0.6)
        return _build_event(FaultType.VANISHING_GRADIENT, metrics, confidence)

    # ── 4. Dead neurons ───────────────────────────────
    if metrics.activation_sparsity > config.ACTIVATION_SPARSITY_CRITICAL:
        confidence = min(1.0, metrics.activation_sparsity * 1.2)
        return _build_event(FaultType.DEAD_NEURONS, metrics, confidence)

    # ── 5. Overfitting ────────────────────────────────
    if (metrics.val_train_gap > config.VAL_TRAIN_GAP_CRITICAL and
            metrics.epochs_without_improvement > config.EPOCHS_WITHOUT_IMPROVEMENT_THRESHOLD):
        confidence = min(1.0, metrics.val_train_gap / 0.4 + 0.4)
        return _build_event(FaultType.OVERFITTING, metrics, confidence)

    # ── 6. Learning rate instability ──────────────────
    if metrics.lr_stability > config.LR_INSTABILITY_CRITICAL:
        confidence = min(1.0, metrics.lr_stability)
        return _build_event(FaultType.LR_ISSUE, metrics, confidence)

    return None


def _build_event(
    fault_type: FaultType,
    metrics: TrainingMetrics,
    confidence: float,
) -> FaultEvent:
    """Construct a FaultEvent from the fault type and current metrics."""
    info = FAULT_BODY_MAP[fault_type]
    return FaultEvent(
        fault_type=fault_type,
        severity=info["severity"],
        affected_parts=info["parts"],
        animation=info["animation"],
        description=info["description"],
        metrics_snapshot=metrics,
        epoch=metrics.epoch,
        confidence=round(confidence, 4),
    )
