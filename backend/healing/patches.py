"""
Predefined patch strategies for each fault type.
These are the concrete actions the healing engine can apply to the training engine.
The LLM selects and parameterizes these based on its diagnosis.
"""

from dataclasses import dataclass
from typing import Callable, Any
from backend.fault_detection.types import FaultType


@dataclass
class PatchTemplate:
    """A repair action that can be applied to the training engine."""
    name: str
    fault_type: FaultType
    description: str
    code_preview: str  # Human-readable code shown in the Oracle box
    apply_fn_name: str  # Method name on TrainingEngine
    default_params: dict[str, Any]


# ── Patch Registry ─────────────────────────────────────
PATCH_TEMPLATES: dict[FaultType, list[PatchTemplate]] = {
    FaultType.VANISHING_GRADIENT: [
        PatchTemplate(
            name="gradient_clipping",
            fault_type=FaultType.VANISHING_GRADIENT,
            description="Apply gradient clipping to stabilize gradient flow",
            code_preview=(
                "torch.nn.utils.clip_grad_norm_(\n"
                "    model.parameters(),\n"
                "    max_norm=1.0\n"
                ")"
            ),
            apply_fn_name="apply_gradient_clipping",
            default_params={"max_norm": 1.0},
        ),
        PatchTemplate(
            name="lr_warmup",
            fault_type=FaultType.VANISHING_GRADIENT,
            description="Increase learning rate to push stronger gradients",
            code_preview=(
                "for pg in optimizer.param_groups:\n"
                "    pg['lr'] = 0.005  # bump from vanishing"
            ),
            apply_fn_name="apply_lr_adjustment",
            default_params={"new_lr": 0.005},
        ),
    ],

    FaultType.EXPLODING_GRADIENT: [
        PatchTemplate(
            name="aggressive_clipping",
            fault_type=FaultType.EXPLODING_GRADIENT,
            description="Aggressive gradient clipping to contain explosion",
            code_preview=(
                "torch.nn.utils.clip_grad_norm_(\n"
                "    model.parameters(),\n"
                "    max_norm=0.5\n"
                ")"
            ),
            apply_fn_name="apply_gradient_clipping",
            default_params={"max_norm": 0.5},
        ),
        PatchTemplate(
            name="lr_reduction",
            fault_type=FaultType.EXPLODING_GRADIENT,
            description="Reduce learning rate to dampen gradient magnitude",
            code_preview=(
                "for pg in optimizer.param_groups:\n"
                "    pg['lr'] = 0.0001  # reduce for stability"
            ),
            apply_fn_name="apply_lr_adjustment",
            default_params={"new_lr": 0.0001},
        ),
    ],

    FaultType.OVERFITTING: [
        PatchTemplate(
            name="increase_dropout",
            fault_type=FaultType.OVERFITTING,
            description="Increase dropout to improve generalization",
            code_preview=(
                "for m in model.modules():\n"
                "    if isinstance(m, nn.Dropout):\n"
                "        m.p = 0.5"
            ),
            apply_fn_name="apply_dropout",
            default_params={"rate": 0.5},
        ),
        PatchTemplate(
            name="increase_weight_decay",
            fault_type=FaultType.OVERFITTING,
            description="Increase weight decay (L2 regularization)",
            code_preview=(
                "for pg in optimizer.param_groups:\n"
                "    pg['weight_decay'] = 0.01"
            ),
            apply_fn_name="apply_weight_decay",
            default_params={"decay": 0.01},
        ),
    ],

    FaultType.DIVERGENCE: [
        PatchTemplate(
            name="emergency_lr_cut",
            fault_type=FaultType.DIVERGENCE,
            description="Emergency LR reduction + BatchNorm reset",
            code_preview=(
                "# Emergency stabilization\n"
                "for pg in optimizer.param_groups:\n"
                "    pg['lr'] = 0.00005\n"
                "# Reset BN stats\n"
                "for m in model.modules():\n"
                "    if isinstance(m, nn.BatchNorm2d):\n"
                "        m.reset_running_stats()"
            ),
            apply_fn_name="apply_lr_adjustment",
            default_params={"new_lr": 0.00005},
        ),
    ],

    FaultType.DEAD_NEURONS: [
        PatchTemplate(
            name="leaky_relu_swap",
            fault_type=FaultType.DEAD_NEURONS,
            description="Replace ReLU with LeakyReLU to revive dead neurons",
            code_preview=(
                "# Replace all ReLU → LeakyReLU\n"
                "for name, m in model.named_modules():\n"
                "    if isinstance(m, nn.ReLU):\n"
                "        setattr(parent, name,\n"
                "            nn.LeakyReLU(0.01, inplace=True))"
            ),
            apply_fn_name="apply_leaky_relu_swap",
            default_params={"negative_slope": 0.01},
        ),
    ],

    FaultType.LR_ISSUE: [
        PatchTemplate(
            name="stable_lr",
            fault_type=FaultType.LR_ISSUE,
            description="Set a stable, moderate learning rate",
            code_preview=(
                "for pg in optimizer.param_groups:\n"
                "    pg['lr'] = 0.001  # stable default"
            ),
            apply_fn_name="apply_lr_adjustment",
            default_params={"new_lr": 0.001},
        ),
    ],
}


def get_patches_for_fault(fault_type: FaultType) -> list[PatchTemplate]:
    """Get all available patch templates for a given fault type."""
    return PATCH_TEMPLATES.get(fault_type, [])
