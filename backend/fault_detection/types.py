"""Fault types, body part mappings, and severity definitions for the SHNN system."""

from enum import Enum
from dataclasses import dataclass, field
from typing import Optional


class FaultType(str, Enum):
    VANISHING_GRADIENT = "vanishing_gradient"
    EXPLODING_GRADIENT = "exploding_gradient"
    OVERFITTING = "overfitting"
    DIVERGENCE = "divergence"
    DEAD_NEURONS = "dead_neurons"
    LR_ISSUE = "lr_issue"


class Severity(str, Enum):
    WARNING = "warning"
    CRITICAL = "critical"


class RobotState(str, Enum):
    IDLE = "idle"
    MONITORING = "monitoring"
    FAULT = "fault"
    CRITICAL = "critical"
    HEALING = "healing"
    HEALED = "healed"


class BodyPart(str, Enum):
    HEAD = "head"
    CHEST = "chest"
    LEFT_ARM = "left_arm"
    RIGHT_ARM = "right_arm"
    SPINE = "spine"
    LEGS = "legs"
    POWER_CORE = "power_core"
    EYES = "eyes"


# ── Fault → Body Part Mapping ──────────────────────────
FAULT_BODY_MAP: dict[FaultType, dict] = {
    FaultType.VANISHING_GRADIENT: {
        "parts": [BodyPart.SPINE, BodyPart.LEGS],
        "severity": Severity.WARNING,
        "animation": "spineFlicker",
        "description": "Gradient signal dying in deep layers",
    },
    FaultType.EXPLODING_GRADIENT: {
        "parts": [BodyPart.SPINE, BodyPart.LEFT_ARM, BodyPart.RIGHT_ARM],
        "severity": Severity.CRITICAL,
        "animation": "faultShake",
        "description": "Gradient norms exceeding safe bounds",
    },
    FaultType.OVERFITTING: {
        "parts": [BodyPart.HEAD, BodyPart.LEGS],
        "severity": Severity.WARNING,
        "animation": "headPulse",
        "description": "Model memorizing training data, losing generalization",
    },
    FaultType.DIVERGENCE: {
        "parts": [BodyPart.CHEST, BodyPart.HEAD],
        "severity": Severity.CRITICAL,
        "animation": "bodyFlickerRed",
        "description": "Training loss exploding — model diverging",
    },
    FaultType.DEAD_NEURONS: {
        "parts": [BodyPart.LEFT_ARM],
        "severity": Severity.WARNING,
        "animation": "armDrop",
        "description": "Significant fraction of neurons producing zero activations",
    },
    FaultType.LR_ISSUE: {
        "parts": [BodyPart.POWER_CORE],
        "severity": Severity.WARNING,
        "animation": "corePulse",
        "description": "Learning rate causing oscillation or stagnation",
    },
}

# ── Valid State Transitions ────────────────────────────
VALID_TRANSITIONS: dict[RobotState, list[RobotState]] = {
    RobotState.IDLE: [RobotState.MONITORING],
    RobotState.MONITORING: [RobotState.FAULT, RobotState.CRITICAL, RobotState.IDLE],
    RobotState.FAULT: [RobotState.HEALING, RobotState.CRITICAL, RobotState.MONITORING],
    RobotState.CRITICAL: [RobotState.HEALING, RobotState.MONITORING],
    RobotState.HEALING: [RobotState.HEALED, RobotState.CRITICAL],
    RobotState.HEALED: [RobotState.MONITORING],
}


@dataclass
class TrainingMetrics:
    """Snapshot of training metrics at a given epoch."""
    epoch: int
    loss: float
    val_loss: float
    accuracy: float
    val_accuracy: float
    gradient_norm: float
    gradient_norms_per_layer: list[float] = field(default_factory=list)
    learning_rate: float = 0.001
    loss_delta: float = 0.0
    activation_sparsity: float = 0.0
    val_train_gap: float = 0.0
    lr_stability: float = 0.0
    epochs_without_improvement: int = 0

    def to_dict(self) -> dict:
        return {
            "epoch": self.epoch,
            "loss": round(self.loss, 6),
            "val_loss": round(self.val_loss, 6),
            "accuracy": round(self.accuracy, 4),
            "val_accuracy": round(self.val_accuracy, 4),
            "gradient_norm": round(self.gradient_norm, 6),
            "gradient_norms_per_layer": [round(g, 6) for g in self.gradient_norms_per_layer],
            "learning_rate": self.learning_rate,
            "loss_delta": round(self.loss_delta, 6),
            "activation_sparsity": round(self.activation_sparsity, 4),
            "val_train_gap": round(self.val_train_gap, 6),
            "lr_stability": round(self.lr_stability, 4),
            "epochs_without_improvement": self.epochs_without_improvement,
        }


@dataclass
class FaultEvent:
    """A detected fault with full context."""
    fault_type: FaultType
    severity: Severity
    affected_parts: list[BodyPart]
    animation: str
    description: str
    metrics_snapshot: TrainingMetrics
    epoch: int
    confidence: float = 0.0

    def to_dict(self) -> dict:
        return {
            "fault_type": self.fault_type.value,
            "severity": self.severity.value,
            "affected_parts": [p.value for p in self.affected_parts],
            "animation": self.animation,
            "description": self.description,
            "epoch": self.epoch,
            "confidence": round(self.confidence, 4),
            "metrics": self.metrics_snapshot.to_dict(),
        }


@dataclass
class RepairResult:
    """Result of an LLM-generated repair attempt."""
    fault_type: FaultType
    epoch: int
    patch_description: str
    patch_code: str
    success: bool
    confidence: float
    metrics_before: Optional[TrainingMetrics] = None
    metrics_after: Optional[TrainingMetrics] = None

    def to_dict(self) -> dict:
        return {
            "fault_type": self.fault_type.value,
            "epoch": self.epoch,
            "patch_description": self.patch_description,
            "patch_code": self.patch_code,
            "success": self.success,
            "confidence": round(self.confidence, 4),
        }
