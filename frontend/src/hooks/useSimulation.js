/**
 * useSimulation — Client-side training simulation engine.
 * Generates realistic training metrics, triggers faults, and simulates healing.
 * Used when the backend is not available (standalone demo mode).
 * Supports custom training config and fault thresholds.
 */

import { useRef, useCallback } from 'react';

// Base fault injection schedule (for 100 epochs — scaled proportionally)
const BASE_FAULT_SCHEDULE = [
  { pct: 0.08, fault: 'vanishing_gradient', duration: 4 },
  { pct: 0.22, fault: 'exploding_gradient', duration: 3 },
  { pct: 0.38, fault: 'overfitting',        duration: 5 },
  { pct: 0.55, fault: 'dead_neurons',       duration: 4 },
  { pct: 0.70, fault: 'lr_issue',           duration: 3 },
  { pct: 0.85, fault: 'divergence',         duration: 3 },
];

const FAULT_DIAGNOSES = {
  vanishing_gradient: {
    text: 'Vanishing gradient detected in layers 3-7. Gradient norms have dropped below threshold, causing deep layers to receive near-zero updates. Applying gradient clipping to stabilize flow.',
    confidence: 0.82,
    patchName: 'gradient_clipping',
    patchCode: 'torch.nn.utils.clip_grad_norm_(\n    model.parameters(),\n    max_norm=1.0\n)\nscheduler = CosineAnnealingLR(\n    optimizer, T_max=100\n)',
    patchDescription: 'Gradient clipping + cosine LR schedule',
    action: 'GRAD CLIPPED',
  },
  exploding_gradient: {
    text: 'Exploding gradient detected — gradient norm spiked above threshold. Model weights are destabilizing rapidly. Applying aggressive clipping with LR reduction.',
    confidence: 0.91,
    patchName: 'aggressive_clipping',
    patchCode: 'torch.nn.utils.clip_grad_norm_(\n    model.parameters(),\n    max_norm=0.5\n)\nfor pg in optimizer.param_groups:\n    pg["lr"] = 0.0001',
    patchDescription: 'Aggressive gradient clipping + LR cut',
    action: 'GRAD CLAMPED',
  },
  overfitting: {
    text: 'Overfitting detected — validation-train gap exceeds threshold with epochs without improvement. Model is memorizing training data. Increasing regularization.',
    confidence: 0.78,
    patchName: 'increase_dropout',
    patchCode: 'for m in model.modules():\n    if isinstance(m, nn.Dropout):\n        m.p = 0.5\nfor pg in optimizer.param_groups:\n    pg["weight_decay"] = 0.01',
    patchDescription: 'Dropout increase + weight decay',
    action: 'REGULARIZED',
  },
  dead_neurons: {
    text: 'Dead neurons detected — activation sparsity exceeds threshold. Large portions of the network are inactive due to ReLU saturation. Swapping activation functions.',
    confidence: 0.85,
    patchName: 'leaky_relu_swap',
    patchCode: 'for name, m in model.named_modules():\n    if isinstance(m, nn.ReLU):\n        parent = get_parent(model, name)\n        setattr(parent, name.split(".")[-1],\n            nn.LeakyReLU(0.01, inplace=True))',
    patchDescription: 'Replace ReLU with LeakyReLU',
    action: 'RELU SWAPPED',
  },
  lr_issue: {
    text: 'Learning rate instability detected — LR oscillation index exceeds threshold. The optimizer is bouncing between states, preventing convergence.',
    confidence: 0.88,
    patchName: 'stable_lr',
    patchCode: 'for pg in optimizer.param_groups:\n    pg["lr"] = 0.001\nscheduler = StepLR(\n    optimizer, step_size=30, gamma=0.1\n)',
    patchDescription: 'Stable LR with step decay',
    action: 'LR STABILIZED',
  },
  divergence: {
    text: 'Training divergence detected — loss delta exceeds threshold and accelerating. Emergency stabilization required. Cutting learning rate and resetting batch normalization.',
    confidence: 0.93,
    patchName: 'emergency_lr_cut',
    patchCode: 'for pg in optimizer.param_groups:\n    pg["lr"] = 0.00005\nfor m in model.modules():\n    if isinstance(m, nn.BatchNorm2d):\n        m.reset_running_stats()',
    patchDescription: 'Emergency LR cut + BN reset',
    action: 'STABILIZED',
  },
};

const FAULT_PARTS = {
  vanishing_gradient: ['spine', 'legs'],
  exploding_gradient: ['spine', 'left_arm', 'right_arm'],
  overfitting: ['head', 'legs'],
  divergence: ['chest', 'head'],
  dead_neurons: ['left_arm'],
  lr_issue: ['power_core'],
};

// Default thresholds (mirrors backend/config.py)
const DEFAULT_THRESHOLDS = {
  grad_norm_exploding: 10.0,
  grad_norm_warning: 5.0,
  grad_norm_vanishing: 0.01,
  grad_norm_low: 0.1,
  loss_divergence_delta: 0.05,
  activation_sparsity_critical: 0.5,
  activation_sparsity_warning: 0.2,
  val_train_gap_critical: 0.2,
  val_train_gap_warning: 0.1,
  lr_instability_critical: 0.7,
  lr_instability_warning: 0.4,
  epochs_no_improve: 5,
};

export function useSimulation(dispatch) {
  const timerRef = useRef(null);
  const epochRef = useRef(0);
  const stateRef = useRef('idle');
  const faultIndexRef = useRef(0);
  const configRef = useRef({ epochs: 100, lr: 0.001, model_name: 'resnet18' });
  const thresholdsRef = useRef(DEFAULT_THRESHOLDS);

  const metricsRef = useRef({
    loss: 2.5,
    valLoss: 2.8,
    acc: 0.1,
    valAcc: 0.08,
    gradNorm: 0.5,
    lr: 0.001,
  });

  const generateMetrics = useCallback((epoch, totalEpochs, isFaulted, faultType) => {
    const m = metricsRef.current;
    const t = thresholdsRef.current;
    const progress = epoch / totalEpochs;

    if (isFaulted) {
      switch (faultType) {
        case 'vanishing_gradient':
          m.gradNorm = Math.max(0.001, m.gradNorm * 0.6);
          m.loss += 0.01;
          break;
        case 'exploding_gradient':
          m.gradNorm = t.grad_norm_exploding + Math.random() * 10;
          m.loss += 0.05;
          break;
        case 'overfitting':
          m.loss -= 0.005;
          m.valLoss += 0.02;
          break;
        case 'divergence':
          m.loss += 0.1 + Math.random() * 0.05;
          m.valLoss += 0.15;
          m.gradNorm = t.grad_norm_warning + Math.random() * 5;
          break;
        case 'dead_neurons':
          m.loss += 0.002;
          m.gradNorm *= 0.9;
          break;
        case 'lr_issue':
          m.loss += (Math.random() - 0.5) * 0.1;
          m.lr = 0.001 + Math.sin(epoch * 0.5) * 0.003;
          break;
      }
    } else {
      const decay = Math.exp(-3 * progress);
      m.loss = Math.max(0.05, 2.5 * decay + 0.1 + (Math.random() - 0.5) * 0.02);
      m.valLoss = m.loss + 0.05 + Math.random() * 0.03;
      m.acc = Math.min(0.97, 0.1 + 0.87 * (1 - decay) + (Math.random() - 0.5) * 0.01);
      m.valAcc = Math.max(0, m.acc - 0.02 - Math.random() * 0.02);
      m.gradNorm = 0.3 + Math.random() * 0.4;
      m.lr = configRef.current.lr * (1 - 0.5 * progress);
    }

    const layerNorms = Array.from({ length: 12 }, () =>
      m.gradNorm * (0.5 + Math.random())
    );

    const prevLoss = epoch > 0 ? m.loss + (Math.random() - 0.5) * 0.01 : m.loss;
    const lossDelta = m.loss - prevLoss;
    const valTrainGap = m.valLoss - m.loss;

    // Health score using custom thresholds
    let health = 100;
    if (m.gradNorm > t.grad_norm_exploding) health -= 30;
    else if (m.gradNorm > t.grad_norm_warning) health -= 15;
    else if (m.gradNorm < t.grad_norm_vanishing) health -= 25;
    else if (m.gradNorm < t.grad_norm_low) health -= 10;
    if (lossDelta > t.loss_divergence_delta) health -= 20;
    else if (lossDelta > 0) health -= 10;
    if (valTrainGap > t.val_train_gap_critical) health -= 15;
    else if (valTrainGap > t.val_train_gap_warning) health -= 7;
    health = Math.max(0, Math.min(100, Math.round(health)));

    return {
      epoch,
      loss: m.loss,
      val_loss: m.valLoss,
      accuracy: m.acc,
      val_accuracy: m.valAcc,
      gradient_norm: m.gradNorm,
      gradient_norms_per_layer: layerNorms,
      learning_rate: m.lr,
      loss_delta: lossDelta,
      activation_sparsity: faultType === 'dead_neurons' ? t.activation_sparsity_critical + 0.05 : 0.05,
      val_train_gap: valTrainGap,
      lr_stability: faultType === 'lr_issue' ? t.lr_instability_critical + 0.05 : 0.1,
      health,
    };
  }, []);

  const startSimulation = useCallback((config) => {
    configRef.current = config;
    epochRef.current = 0;
    faultIndexRef.current = 0;
    stateRef.current = 'running';
    metricsRef.current = { loss: 2.5, valLoss: 2.8, acc: 0.1, valAcc: 0.08, gradNorm: 0.5, lr: config.lr || 0.001 };

    // Apply custom thresholds if provided
    if (config.fault_thresholds) {
      thresholdsRef.current = { ...DEFAULT_THRESHOLDS, ...config.fault_thresholds };
    } else {
      thresholdsRef.current = DEFAULT_THRESHOLDS;
    }

    // Scale fault schedule to match epoch count
    const totalEpochs = config.epochs || 100;
    const scaledSchedule = BASE_FAULT_SCHEDULE.map(f => ({
      epoch: Math.round(f.pct * totalEpochs),
      fault: f.fault,
      duration: f.duration,
    })).filter(f => f.epoch < totalEpochs - 2);

    dispatch({ type: 'TRAINING_STARTED', payload: {
      model_name: config.model_name || 'resnet18',
      dataset: config.dataset_name || 'cifar10',
      epochs: totalEpochs,
    }});

    const tick = () => {
      if (stateRef.current === 'idle') return;
      if (stateRef.current === 'fault_paused' || stateRef.current === 'healing') {
        timerRef.current = setTimeout(tick, 500);
        return;
      }

      const epoch = epochRef.current;

      if (epoch >= totalEpochs) {
        stateRef.current = 'idle';
        dispatch({ type: 'TRAINING_DONE' });
        return;
      }

      // Check scaled fault schedule
      const nextFault = scaledSchedule[faultIndexRef.current];
      const isFaultEpoch = nextFault && epoch === nextFault.epoch;

      const metrics = generateMetrics(epoch, totalEpochs, false, null);
      dispatch({ type: 'METRICS_UPDATE', payload: metrics });

      if (isFaultEpoch) {
        stateRef.current = 'fault_paused';
        const ft = nextFault.fault;
        const diag = FAULT_DIAGNOSES[ft];

        dispatch({ type: 'FAULT_DETECTED', payload: {
          fault_type: ft,
          affected_parts: FAULT_PARTS[ft],
          severity: (ft === 'exploding_gradient' || ft === 'divergence') ? 'critical' : 'warning',
        }});
        dispatch({ type: 'STATE_CHANGE', payload: {
          state: (ft === 'exploding_gradient' || ft === 'divergence') ? 'critical' : 'fault',
          fault_type: ft,
          affected_parts: FAULT_PARTS[ft],
          health: metrics.health,
        }});
        dispatch({ type: 'DIAGNOSIS', payload: {
          fault_type: ft,
          diagnosis: diag.text,
          confidence: diag.confidence,
          patch_name: diag.patchName,
          patch_code: diag.patchCode,
          patch_description: diag.patchDescription,
        }});

        faultIndexRef.current++;
      }

      epochRef.current = epoch + 1;
      timerRef.current = setTimeout(tick, 800);
    };

    timerRef.current = setTimeout(tick, 500);
  }, [dispatch, generateMetrics]);

  const acceptRepair = useCallback(() => {
    if (stateRef.current !== 'fault_paused') return;
    stateRef.current = 'healing';

    dispatch({ type: 'HEALING_STARTED', payload: {} });

    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += 10;
      dispatch({ type: 'HEALING_PROGRESS', payload: { progress } });
      if (progress >= 100) {
        clearInterval(progressInterval);

        const faultIdx = faultIndexRef.current - 1;
        const fault = BASE_FAULT_SCHEDULE[faultIdx];
        const diag = fault ? FAULT_DIAGNOSES[fault.fault] : null;

        dispatch({ type: 'HEALING_COMPLETE', payload: {
          fault_type: fault?.fault || 'unknown',
          patch_name: diag?.action || 'REPAIRED',
        }});

        setTimeout(() => {
          dispatch({ type: 'STATE_CHANGE', payload: { state: 'monitoring' } });
          metricsRef.current.gradNorm = 0.4;
          metricsRef.current.lr = configRef.current.lr || 0.001;
          stateRef.current = 'running';
        }, 2000);
      }
    }, 150);
  }, [dispatch]);

  const rejectRepair = useCallback(() => {
    if (stateRef.current !== 'fault_paused') return;
    dispatch({ type: 'STATE_CHANGE', payload: { state: 'critical' } });
    setTimeout(() => {
      dispatch({ type: 'STATE_CHANGE', payload: { state: 'monitoring' } });
      stateRef.current = 'running';
    }, 3000);
  }, [dispatch]);

  const stopSimulation = useCallback(() => {
    stateRef.current = 'idle';
    clearTimeout(timerRef.current);
    dispatch({ type: 'TRAINING_DONE' });
  }, [dispatch]);

  return { startSimulation, stopSimulation, acceptRepair, rejectRepair };
}
