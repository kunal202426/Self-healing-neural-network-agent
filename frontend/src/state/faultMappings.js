/**
 * Fault → Body Part mappings, animation classes, and display info.
 * Mirrors backend/fault_detection/types.py for frontend rendering.
 */

export const FAULT_BODY_MAP = {
  vanishing_gradient: {
    parts: ['spine', 'legs'],
    severity: 'warning',
    animation: 'spineFlicker',
    robotClass: '',
    partClass: 'anim-spine-flicker',
    label: 'VANISHING GRADIENT',
    icon: '↓',
  },
  exploding_gradient: {
    parts: ['spine', 'left_arm', 'right_arm'],
    severity: 'critical',
    animation: 'faultShake',
    robotClass: 'anim-fault-shake',
    partClass: '',
    label: 'EXPLODING GRADIENT',
    icon: '💥',
  },
  overfitting: {
    parts: ['head', 'legs'],
    severity: 'warning',
    animation: 'headPulse',
    robotClass: '',
    partClass: 'anim-head-pulse',
    label: 'OVERFITTING',
    icon: '🧠',
  },
  divergence: {
    parts: ['chest', 'head'],
    severity: 'critical',
    animation: 'bodyFlickerRed',
    robotClass: 'anim-flicker-red',
    partClass: '',
    label: 'DIVERGENCE',
    icon: '📈',
  },
  dead_neurons: {
    parts: ['left_arm'],
    severity: 'warning',
    animation: 'armDrop',
    robotClass: '',
    partClass: 'anim-arm-drop',
    label: 'DEAD NEURONS',
    icon: '💀',
  },
  lr_issue: {
    parts: ['power_core'],
    severity: 'warning',
    animation: 'corePulse',
    robotClass: 'anim-bounce',
    partClass: 'anim-core-pulse',
    label: 'LR ISSUE',
    icon: '⚡',
  },
};

export const BODY_PART_COLORS = {
  head:       { primary: '#38bdf8', shadow: '#1e40af' },
  chest:      { primary: '#1e293b', accent: '#38bdf8' },
  power_core: { primary: '#38bdf8', glow: '#bae6fd' },
  left_arm:   { primary: '#38bdf8', joint: '#1e40af' },
  right_arm:  { primary: '#38bdf8', joint: '#1e40af' },
  spine:      { primary: '#7dd3fc', dim: '#475569' },
  legs:       { primary: '#2563eb', shadow: '#1e3a8a' },
  eyes:       { primary: '#bae6fd', off: '#334155' },
};

export const STATE_LABELS = {
  idle: 'IDLE',
  monitoring: 'MONITORING',
  fault: 'FAULT DETECTED',
  critical: 'CRITICAL',
  healing: 'HEALING',
  healed: 'HEALED',
};
