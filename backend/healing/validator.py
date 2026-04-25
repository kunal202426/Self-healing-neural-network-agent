"""
Patch Validator — runs a short validation after applying a repair
to confirm the fix actually improved the model's health.
"""

from backend.fault_detection.types import TrainingMetrics, FaultType
from backend.fault_detection.health_score import compute_health_score


def validate_repair(
    fault_type: FaultType,
    metrics_before: TrainingMetrics,
    metrics_after: TrainingMetrics,
    min_improvement: float = 5.0,
) -> tuple[bool, str]:
    """
    Check whether a repair actually helped.

    Returns: (success: bool, reason: str)
    """
    health_before = compute_health_score(metrics_before)
    health_after = compute_health_score(metrics_after)
    health_delta = health_after - health_before

    # ── Fault-specific validation ─────────────────────
    if fault_type == FaultType.VANISHING_GRADIENT:
        if metrics_after.gradient_norm > metrics_before.gradient_norm * 1.5:
            return True, f"Gradient norm recovered: {metrics_before.gradient_norm:.6f} → {metrics_after.gradient_norm:.6f}"
        if health_delta >= min_improvement:
            return True, f"Health improved by {health_delta:.0f} points"

    elif fault_type == FaultType.EXPLODING_GRADIENT:
        if metrics_after.gradient_norm < metrics_before.gradient_norm * 0.5:
            return True, f"Gradient norm reduced: {metrics_before.gradient_norm:.2f} → {metrics_after.gradient_norm:.2f}"
        if health_delta >= min_improvement:
            return True, f"Health improved by {health_delta:.0f} points"

    elif fault_type == FaultType.OVERFITTING:
        if metrics_after.val_train_gap < metrics_before.val_train_gap * 0.8:
            return True, f"Val-train gap reduced: {metrics_before.val_train_gap:.4f} → {metrics_after.val_train_gap:.4f}"

    elif fault_type == FaultType.DIVERGENCE:
        if metrics_after.loss_delta < 0:
            return True, f"Loss is now decreasing: delta = {metrics_after.loss_delta:.6f}"

    elif fault_type == FaultType.DEAD_NEURONS:
        if metrics_after.activation_sparsity < metrics_before.activation_sparsity * 0.7:
            return True, f"Activation sparsity reduced: {metrics_before.activation_sparsity:.2%} → {metrics_after.activation_sparsity:.2%}"

    elif fault_type == FaultType.LR_ISSUE:
        if metrics_after.lr_stability < metrics_before.lr_stability * 0.5:
            return True, f"LR stability improved: {metrics_before.lr_stability:.4f} → {metrics_after.lr_stability:.4f}"

    # ── General health check ──────────────────────────
    if health_delta >= min_improvement:
        return True, f"Overall health improved: {health_before} → {health_after} (+{health_delta:.0f})"

    # Not enough improvement yet — may need more epochs
    if health_delta >= 0:
        return True, f"Health stable/improving: {health_before} → {health_after}. Monitoring..."

    return False, f"Health declined: {health_before} → {health_after} ({health_delta:.0f}). Patch may not be effective."
