"""
Training Engine — runs the PyTorch training loop, collects per-epoch metrics,
and emits events to the WebSocket manager for real-time dashboard updates.
"""

import asyncio
import time
import threading
from typing import Optional, Callable, Any
from dataclasses import dataclass, field

import torch
import torch.nn as nn
import numpy as np

from backend.training.models import create_model
from backend.training.datasets import get_dataloaders
from backend.fault_detection.types import TrainingMetrics
from backend import config


@dataclass
class TrainingConfig:
    """All settings for a training run."""
    model_name: str = config.DEFAULT_MODEL
    dataset_name: str = config.DEFAULT_DATASET
    epochs: int = config.DEFAULT_EPOCHS
    batch_size: int = config.DEFAULT_BATCH_SIZE
    lr: float = config.DEFAULT_LR
    optimizer_type: str = "adam"
    weight_decay: float = 1e-4
    device: str = "auto"

    def resolve_device(self) -> torch.device:
        if self.device == "auto":
            if torch.cuda.is_available():
                return torch.device("cuda")
            elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
                return torch.device("mps")
            return torch.device("cpu")
        return torch.device(self.device)


class TrainingEngine:
    """
    Manages the full training lifecycle:
    - Model creation, optimizer setup
    - Per-epoch train + validation loops
    - Live metric collection (loss, accuracy, gradient norms, activation sparsity)
    - Callback system for WebSocket event emission
    - Runtime patching interface for the healing engine
    """

    def __init__(self, training_config: TrainingConfig):
        self.cfg = training_config
        self.device = training_config.resolve_device()

        # State
        self.model: Optional[nn.Module] = None
        self.optimizer: Optional[torch.optim.Optimizer] = None
        self.scheduler: Optional[Any] = None
        self.criterion = nn.CrossEntropyLoss()
        self.train_loader = None
        self.val_loader = None
        self.num_classes = 10

        # Metrics history
        self.metrics_history: list[TrainingMetrics] = []
        self.current_epoch = 0
        self.best_val_loss = float("inf")
        self.epochs_without_improvement = 0
        self.prev_loss = float("inf")
        self.loss_history: list[float] = []
        self.lr_history: list[float] = []

        # Control
        self._running = False
        self._paused = False
        self._stop_requested = False
        self._lock = threading.Lock()

        # Callbacks: on_epoch_end(metrics: TrainingMetrics), on_training_done()
        self._on_epoch_end: Optional[Callable] = None
        self._on_training_done: Optional[Callable] = None

    def set_callbacks(
        self,
        on_epoch_end: Optional[Callable] = None,
        on_training_done: Optional[Callable] = None,
    ):
        self._on_epoch_end = on_epoch_end
        self._on_training_done = on_training_done

    def setup(self):
        """Initialize model, optimizer, scheduler, and dataloaders."""
        # Data
        self.train_loader, self.val_loader, self.num_classes = get_dataloaders(
            dataset_name=self.cfg.dataset_name,
            batch_size=self.cfg.batch_size,
        )

        # Model
        self.model = create_model(self.cfg.model_name, num_classes=self.num_classes)
        self.model.to(self.device)

        # Optimizer
        if self.cfg.optimizer_type == "adam":
            self.optimizer = torch.optim.Adam(
                self.model.parameters(), lr=self.cfg.lr, weight_decay=self.cfg.weight_decay,
            )
        elif self.cfg.optimizer_type == "sgd":
            self.optimizer = torch.optim.SGD(
                self.model.parameters(), lr=self.cfg.lr,
                momentum=0.9, weight_decay=self.cfg.weight_decay,
            )
        elif self.cfg.optimizer_type == "adamw":
            self.optimizer = torch.optim.AdamW(
                self.model.parameters(), lr=self.cfg.lr, weight_decay=self.cfg.weight_decay,
            )
        else:
            raise ValueError(f"Unknown optimizer: {self.cfg.optimizer_type}")

        # Scheduler
        self.scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
            self.optimizer, T_max=self.cfg.epochs,
        )

        print(f"[SHNN] Model: {self.cfg.model_name} | Params: {sum(p.numel() for p in self.model.parameters()):,}")
        print(f"[SHNN] Device: {self.device} | Dataset: {self.cfg.dataset_name}")

    def train_loop(self):
        """
        Run the full training loop synchronously (call from a thread).
        Emits metrics each epoch via callbacks.
        """
        self._running = True
        self._stop_requested = False

        for epoch in range(self.current_epoch, self.cfg.epochs):
            if self._stop_requested:
                break

            while self._paused:
                time.sleep(0.1)
                if self._stop_requested:
                    break

            self.current_epoch = epoch

            # ── Train one epoch ───────────────────────
            train_loss, train_acc, grad_norm, grad_norms_per_layer, activation_sparsity = (
                self._train_one_epoch()
            )

            # ── Validate ──────────────────────────────
            val_loss, val_acc = self._validate()

            # ── Compute derived metrics ───────────────
            loss_delta = train_loss - self.prev_loss if self.prev_loss < float("inf") else 0.0
            self.prev_loss = train_loss
            self.loss_history.append(train_loss)

            current_lr = self.optimizer.param_groups[0]["lr"]
            self.lr_history.append(current_lr)

            # LR stability: variance of recent LR values
            lr_stability = 0.0
            if len(self.lr_history) > 5:
                recent_lrs = self.lr_history[-10:]
                lr_stability = float(np.std(recent_lrs) / (np.mean(recent_lrs) + 1e-8))

            # Epochs without improvement
            val_train_gap = val_loss - train_loss
            if val_loss < self.best_val_loss:
                self.best_val_loss = val_loss
                self.epochs_without_improvement = 0
            else:
                self.epochs_without_improvement += 1

            # ── Build metrics snapshot ────────────────
            metrics = TrainingMetrics(
                epoch=epoch,
                loss=train_loss,
                val_loss=val_loss,
                accuracy=train_acc,
                val_accuracy=val_acc,
                gradient_norm=grad_norm,
                gradient_norms_per_layer=grad_norms_per_layer,
                learning_rate=current_lr,
                loss_delta=loss_delta,
                activation_sparsity=activation_sparsity,
                val_train_gap=val_train_gap,
                lr_stability=lr_stability,
                epochs_without_improvement=self.epochs_without_improvement,
            )
            self.metrics_history.append(metrics)

            # Step scheduler
            if self.scheduler:
                self.scheduler.step()

            # ── Emit callback ─────────────────────────
            if self._on_epoch_end:
                self._on_epoch_end(metrics)

        self._running = False
        if self._on_training_done:
            self._on_training_done()

    def _train_one_epoch(self) -> tuple[float, float, float, list[float], float]:
        """Train for one epoch. Returns (loss, accuracy, grad_norm, per_layer_norms, activation_sparsity)."""
        self.model.train()
        total_loss = 0.0
        correct = 0
        total = 0
        all_grad_norms = []
        activation_zeros = 0
        activation_total = 0

        for batch_idx, (inputs, targets) in enumerate(self.train_loader):
            if self._stop_requested:
                break

            inputs, targets = inputs.to(self.device), targets.to(self.device)

            self.optimizer.zero_grad()
            outputs = self.model(inputs)
            loss = self.criterion(outputs, targets)
            loss.backward()

            # ── Collect gradient norms per layer ──────
            layer_norms = []
            for name, param in self.model.named_parameters():
                if param.grad is not None:
                    layer_norms.append(param.grad.data.norm(2).item())

            all_grad_norms.append(layer_norms)

            self.optimizer.step()

            total_loss += loss.item()
            _, predicted = outputs.max(1)
            total += targets.size(0)
            correct += predicted.eq(targets).sum().item()

        # Average metrics
        num_batches = max(1, len(self.train_loader))
        avg_loss = total_loss / num_batches
        accuracy = correct / max(1, total)

        # Aggregate gradient norms
        if all_grad_norms:
            avg_per_layer = np.mean(all_grad_norms, axis=0).tolist()
            global_grad_norm = float(np.sqrt(sum(g ** 2 for g in avg_per_layer)))
        else:
            avg_per_layer = []
            global_grad_norm = 0.0

        # Activation sparsity: check for dead neurons via a quick forward pass
        sparsity = self._measure_activation_sparsity()

        return avg_loss, accuracy, global_grad_norm, avg_per_layer[:20], sparsity

    def _validate(self) -> tuple[float, float]:
        """Run validation. Returns (val_loss, val_accuracy)."""
        self.model.eval()
        total_loss = 0.0
        correct = 0
        total = 0

        with torch.no_grad():
            for inputs, targets in self.val_loader:
                inputs, targets = inputs.to(self.device), targets.to(self.device)
                outputs = self.model(inputs)
                loss = self.criterion(outputs, targets)
                total_loss += loss.item()
                _, predicted = outputs.max(1)
                total += targets.size(0)
                correct += predicted.eq(targets).sum().item()

        num_batches = max(1, len(self.val_loader))
        return total_loss / num_batches, correct / max(1, total)

    def _measure_activation_sparsity(self) -> float:
        """
        Measure fraction of dead neurons by running a small batch
        through the model and checking for zero activations.
        """
        self.model.eval()
        dead_count = 0
        total_count = 0

        hooks = []
        activation_stats = []

        def hook_fn(module, input, output):
            if isinstance(output, torch.Tensor) and output.dim() >= 2:
                zeros = (output.abs() < 1e-6).float().mean().item()
                activation_stats.append(zeros)

        # Register hooks on ReLU layers
        for module in self.model.modules():
            if isinstance(module, (nn.ReLU, nn.LeakyReLU)):
                hooks.append(module.register_forward_hook(hook_fn))

        try:
            # Run one batch
            inputs, _ = next(iter(self.val_loader))
            inputs = inputs[:16].to(self.device)  # small batch
            with torch.no_grad():
                self.model(inputs)
        except StopIteration:
            pass
        finally:
            for h in hooks:
                h.remove()

        self.model.train()

        if activation_stats:
            return float(np.mean(activation_stats))
        return 0.0

    # ── Runtime Patching Interface ────────────────────

    def apply_gradient_clipping(self, max_norm: float = 1.0):
        """Apply gradient clipping — called by healing engine."""
        # Store the clip value; it's applied before optimizer.step()
        self._grad_clip_norm = max_norm
        # Monkey-patch the optimizer step
        original_step = self.optimizer.step

        def clipped_step(*args, **kwargs):
            torch.nn.utils.clip_grad_norm_(self.model.parameters(), max_norm)
            return original_step(*args, **kwargs)

        self.optimizer.step = clipped_step
        print(f"[SHNN HEAL] Gradient clipping applied: max_norm={max_norm}")

    def apply_lr_adjustment(self, new_lr: float):
        """Adjust learning rate — called by healing engine."""
        for pg in self.optimizer.param_groups:
            pg["lr"] = new_lr
        print(f"[SHNN HEAL] Learning rate adjusted to {new_lr}")

    def apply_dropout(self, rate: float = 0.3):
        """Add/increase dropout to combat overfitting — called by healing engine."""
        for name, module in self.model.named_modules():
            if isinstance(module, nn.Dropout):
                module.p = rate
        print(f"[SHNN HEAL] Dropout rate set to {rate}")

    def apply_weight_decay(self, decay: float = 0.01):
        """Adjust weight decay — called by healing engine."""
        for pg in self.optimizer.param_groups:
            pg["weight_decay"] = decay
        print(f"[SHNN HEAL] Weight decay set to {decay}")

    def apply_batch_norm_reset(self):
        """Reset batch norm running stats — fixes some divergence issues."""
        for module in self.model.modules():
            if isinstance(module, (nn.BatchNorm1d, nn.BatchNorm2d)):
                module.reset_running_stats()
        print("[SHNN HEAL] BatchNorm running stats reset")

    def apply_leaky_relu_swap(self, negative_slope: float = 0.01):
        """Replace ReLU with LeakyReLU to fix dead neurons."""
        replaced = 0
        for name, module in self.model.named_modules():
            if isinstance(module, nn.ReLU):
                parent_name = ".".join(name.split(".")[:-1])
                child_name = name.split(".")[-1]
                if parent_name:
                    parent = dict(self.model.named_modules())[parent_name]
                else:
                    parent = self.model
                setattr(parent, child_name, nn.LeakyReLU(negative_slope=negative_slope, inplace=True))
                replaced += 1
        self.model.to(self.device)
        print(f"[SHNN HEAL] Replaced {replaced} ReLU → LeakyReLU(slope={negative_slope})")

    # ── Control Methods ───────────────────────────────

    def pause(self):
        self._paused = True

    def resume(self):
        self._paused = False

    def stop(self):
        self._stop_requested = True

    @property
    def is_running(self) -> bool:
        return self._running

    @property
    def model_name(self) -> str:
        return self.cfg.model_name
