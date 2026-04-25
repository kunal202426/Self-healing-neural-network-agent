"""
LLM Healing Engine — uses Claude API to diagnose faults and select repair strategies.
Falls back to rule-based patch selection when no API key is configured.
"""

import json
from typing import Optional

from backend.fault_detection.types import FaultEvent, FaultType, RepairResult, TrainingMetrics
from backend.healing.patches import PatchTemplate, get_patches_for_fault, PATCH_TEMPLATES
from backend import config

# Try to import anthropic; fall back gracefully
try:
    import anthropic
    HAS_ANTHROPIC = True
except ImportError:
    HAS_ANTHROPIC = False


class HealingEngine:
    """
    Diagnoses neural network faults and generates repair patches.
    Uses Claude API when available, otherwise falls back to rule-based logic.
    """

    def __init__(self):
        self.client = None
        self.mode = "rule_based"

        if HAS_ANTHROPIC and config.ANTHROPIC_API_KEY:
            try:
                self.client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
                self.mode = "llm"
                print("[SHNN Healing] LLM mode active (Claude API)")
            except Exception as e:
                print(f"[SHNN Healing] Failed to init Anthropic client: {e}")
                print("[SHNN Healing] Falling back to rule-based mode")
        else:
            print("[SHNN Healing] Rule-based mode (no API key or anthropic package)")

        self.repair_history: list[RepairResult] = []

    @property
    def is_llm_available(self) -> bool:
        return self.mode == "llm" and self.client is not None

    async def diagnose_and_patch(
        self,
        fault_event: FaultEvent,
        metrics_history: list[TrainingMetrics],
    ) -> tuple[PatchTemplate, str, float]:
        """
        Diagnose a fault and select the best patch.

        Returns: (selected_patch, diagnosis_text, confidence)
        """
        available_patches = get_patches_for_fault(fault_event.fault_type)
        if not available_patches:
            raise ValueError(f"No patches available for fault: {fault_event.fault_type}")

        if self.is_llm_available:
            return await self._llm_diagnose(fault_event, metrics_history, available_patches)
        else:
            return self._rule_based_diagnose(fault_event, metrics_history, available_patches)

    async def _llm_diagnose(
        self,
        fault_event: FaultEvent,
        metrics_history: list[TrainingMetrics],
        available_patches: list[PatchTemplate],
    ) -> tuple[PatchTemplate, str, float]:
        """Use Claude to analyze the fault and select the best repair strategy."""

        # Build context for LLM
        recent_metrics = metrics_history[-10:] if len(metrics_history) > 10 else metrics_history
        metrics_summary = json.dumps([m.to_dict() for m in recent_metrics], indent=2)

        patch_options = "\n".join(
            f"  {i+1}. {p.name}: {p.description}\n     Code: {p.code_preview}"
            for i, p in enumerate(available_patches)
        )

        prompt = f"""You are the Oracle Engine of a Self-Healing Neural Network system.
A fault has been detected during training. Analyze the situation and select the best repair.

FAULT DETECTED: {fault_event.fault_type.value}
SEVERITY: {fault_event.severity.value}
EPOCH: {fault_event.epoch}
DESCRIPTION: {fault_event.description}

CURRENT METRICS:
- Loss: {fault_event.metrics_snapshot.loss:.6f}
- Val Loss: {fault_event.metrics_snapshot.val_loss:.6f}
- Accuracy: {fault_event.metrics_snapshot.accuracy:.4f}
- Gradient Norm: {fault_event.metrics_snapshot.gradient_norm:.6f}
- Activation Sparsity: {fault_event.metrics_snapshot.activation_sparsity:.4f}
- LR: {fault_event.metrics_snapshot.learning_rate}
- Loss Delta: {fault_event.metrics_snapshot.loss_delta:.6f}
- Val-Train Gap: {fault_event.metrics_snapshot.val_train_gap:.6f}

RECENT METRICS HISTORY:
{metrics_summary}

AVAILABLE PATCHES:
{patch_options}

Respond in JSON format:
{{
  "selected_patch_index": <1-based index>,
  "diagnosis": "<2-3 sentence diagnosis explaining what's happening and why>",
  "confidence": <0.0-1.0>,
  "parameter_overrides": {{}}  // optional: override default params
}}"""

        try:
            response = self.client.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=500,
                messages=[{"role": "user", "content": prompt}],
            )

            text = response.content[0].text.strip()
            # Extract JSON from response
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0]
            elif "```" in text:
                text = text.split("```")[1].split("```")[0]

            result = json.loads(text)
            idx = result.get("selected_patch_index", 1) - 1
            idx = max(0, min(idx, len(available_patches) - 1))

            selected_patch = available_patches[idx]
            diagnosis = result.get("diagnosis", fault_event.description)
            confidence = min(1.0, max(0.0, result.get("confidence", 0.75)))

            # Apply parameter overrides if any
            overrides = result.get("parameter_overrides", {})
            if overrides:
                selected_patch.default_params.update(overrides)

            return selected_patch, diagnosis, confidence

        except Exception as e:
            print(f"[SHNN Healing] LLM diagnosis failed: {e}")
            return self._rule_based_diagnose(fault_event, metrics_history, available_patches)

    def _rule_based_diagnose(
        self,
        fault_event: FaultEvent,
        metrics_history: list[TrainingMetrics],
        available_patches: list[PatchTemplate],
    ) -> tuple[PatchTemplate, str, float]:
        """
        Rule-based fallback: select the first available patch with
        a contextual diagnosis based on metrics.
        """
        patch = available_patches[0]

        # Generate diagnosis text based on fault type
        diagnoses = {
            FaultType.VANISHING_GRADIENT: (
                f"Vanishing gradient detected — gradient norm dropped to "
                f"{fault_event.metrics_snapshot.gradient_norm:.6f}. "
                f"Deep layers are receiving near-zero updates. "
                f"Applying {patch.name} to stabilize gradient flow."
            ),
            FaultType.EXPLODING_GRADIENT: (
                f"Exploding gradient detected — gradient norm spiked to "
                f"{fault_event.metrics_snapshot.gradient_norm:.2f}. "
                f"Model weights are destabilizing rapidly. "
                f"Applying aggressive clipping to contain the explosion."
            ),
            FaultType.OVERFITTING: (
                f"Overfitting detected — validation-train gap is "
                f"{fault_event.metrics_snapshot.val_train_gap:.4f} with "
                f"{fault_event.metrics_snapshot.epochs_without_improvement} epochs without improvement. "
                f"Model is memorizing training data. Applying regularization."
            ),
            FaultType.DIVERGENCE: (
                f"Training divergence detected — loss delta is "
                f"+{fault_event.metrics_snapshot.loss_delta:.4f} and rising. "
                f"Emergency stabilization required. Cutting learning rate."
            ),
            FaultType.DEAD_NEURONS: (
                f"Dead neurons detected — {fault_event.metrics_snapshot.activation_sparsity:.1%} of "
                f"activations are zero. Large portions of the network are inactive. "
                f"Swapping ReLU for LeakyReLU to revive gradient flow."
            ),
            FaultType.LR_ISSUE: (
                f"Learning rate instability detected — LR oscillation index is "
                f"{fault_event.metrics_snapshot.lr_stability:.4f}. "
                f"The optimizer is bouncing between states. Applying stable LR."
            ),
        }

        diagnosis = diagnoses.get(fault_event.fault_type, fault_event.description)
        confidence = fault_event.confidence * 0.9  # Slightly lower confidence for rule-based

        return patch, diagnosis, confidence

    def record_result(self, result: RepairResult):
        """Store a repair result in history."""
        self.repair_history.append(result)
