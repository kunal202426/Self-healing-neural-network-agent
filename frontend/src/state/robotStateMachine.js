/**
 * Robot State Machine — manages state transitions for the dashboard.
 * Pure logic, no React dependency. Used by the useRobotState hook.
 */

const VALID_TRANSITIONS = {
  idle:       ['monitoring'],
  monitoring: ['fault', 'critical', 'idle'],
  fault:      ['healing', 'critical', 'monitoring'],
  critical:   ['healing', 'monitoring'],
  healing:    ['healed', 'critical'],
  healed:     ['monitoring'],
};

export function canTransition(from, to) {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function computeHealthScore(metrics) {
  if (!metrics) return 100;
  let score = 100;

  const gn = metrics.gradient_norm ?? 0;
  if (gn > 10) score -= 30;
  else if (gn > 5) score -= 15;
  else if (gn < 0.01) score -= 25;
  else if (gn < 0.1) score -= 10;

  if (metrics.loss_delta > 0.05) score -= 20;
  else if (metrics.loss_delta > 0) score -= 10;

  if (metrics.activation_sparsity > 0.5) score -= 20;
  else if (metrics.activation_sparsity > 0.2) score -= 10;

  if (metrics.val_train_gap > 0.2) score -= 15;
  else if (metrics.val_train_gap > 0.1) score -= 7;

  if (metrics.lr_stability > 0.7) score -= 15;
  else if (metrics.lr_stability > 0.4) score -= 7;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function healthBarColor(score) {
  if (score >= 70) return '#22c55e';
  if (score >= 40) return '#f97316';
  return '#ef4444';
}

export const INITIAL_STATE = {
  robotState: 'idle',
  faultType: null,
  faultParts: [],
  health: 100,
  repairProgress: 0,
  epoch: 0,
  totalEpochs: 100,
  loss: 0,
  valLoss: 0,
  accuracy: 0,
  valAccuracy: 0,
  gradientNorm: 0,
  gradientNormsPerLayer: [],
  learningRate: 0.001,
  lossDelta: 0,
  modelName: '',
  datasetName: '',
  isTraining: false,
  diagnosis: null,
  repairHistory: [],
  metricsHistory: [],
  totalFaults: 0,
  totalRepairs: 0,
  totalFailed: 0,
  llmOnline: false,
};
