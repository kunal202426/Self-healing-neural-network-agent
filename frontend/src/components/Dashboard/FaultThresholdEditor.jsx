/**
 * FaultThresholdEditor — Editable fault detection thresholds panel.
 * Shows all hardcoded defaults pre-filled, everything optional to edit.
 */

import React, { useState } from 'react';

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

const THRESHOLD_META = [
  { key: 'grad_norm_exploding',        label: 'GRAD EXPLODING',   group: 'Gradient Norms',     step: 0.5,    min: 0.1,  max: 100 },
  { key: 'grad_norm_warning',          label: 'GRAD WARNING',     group: 'Gradient Norms',     step: 0.5,    min: 0.1,  max: 50 },
  { key: 'grad_norm_vanishing',        label: 'GRAD VANISHING',   group: 'Gradient Norms',     step: 0.001,  min: 0.0001, max: 1 },
  { key: 'grad_norm_low',              label: 'GRAD LOW',         group: 'Gradient Norms',     step: 0.01,   min: 0.001, max: 5 },
  { key: 'loss_divergence_delta',      label: 'LOSS DIV DELTA',   group: 'Loss',               step: 0.01,   min: 0.001, max: 1 },
  { key: 'activation_sparsity_critical', label: 'SPARSITY CRIT',  group: 'Activation',         step: 0.05,   min: 0.1,  max: 1 },
  { key: 'activation_sparsity_warning', label: 'SPARSITY WARN',   group: 'Activation',         step: 0.05,   min: 0.05, max: 0.9 },
  { key: 'val_train_gap_critical',     label: 'VAL GAP CRIT',    group: 'Validation',          step: 0.05,   min: 0.01, max: 1 },
  { key: 'val_train_gap_warning',      label: 'VAL GAP WARN',    group: 'Validation',          step: 0.02,   min: 0.01, max: 0.5 },
  { key: 'lr_instability_critical',    label: 'LR INST CRIT',    group: 'Learning Rate',       step: 0.05,   min: 0.1,  max: 1 },
  { key: 'lr_instability_warning',     label: 'LR INST WARN',    group: 'Learning Rate',       step: 0.05,   min: 0.05, max: 0.9 },
  { key: 'epochs_no_improve',          label: 'NO IMPROVE EP',   group: 'Early Stop',          step: 1,      min: 1,    max: 50 },
];

export function FaultThresholdEditor({ thresholds, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const [edited, setEdited] = useState({});

  const current = { ...DEFAULT_THRESHOLDS, ...thresholds, ...edited };

  const handleChange = (key, value) => {
    const newEdited = { ...edited, [key]: value };
    setEdited(newEdited);
    onChange({ ...DEFAULT_THRESHOLDS, ...newEdited });
  };

  const handleReset = () => {
    setEdited({});
    onChange(DEFAULT_THRESHOLDS);
  };

  const isModified = (key) => {
    return edited[key] !== undefined && edited[key] !== DEFAULT_THRESHOLDS[key];
  };

  const hasAnyEdits = Object.keys(edited).some(k => edited[k] !== DEFAULT_THRESHOLDS[k]);

  const groups = {};
  THRESHOLD_META.forEach(t => {
    if (!groups[t.group]) groups[t.group] = [];
    groups[t.group].push(t);
  });

  const headerStyle = {
    fontFamily: "'Press Start 2P', monospace",
    fontSize: '7px',
    color: 'var(--text-accent)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '4px 6px',
    border: '1px solid var(--border-dim)',
    background: 'rgba(0,0,0,0.2)',
    userSelect: 'none',
  };

  const inputStyle = {
    fontFamily: "'Press Start 2P', monospace",
    fontSize: '6px',
    background: 'var(--bg-deep)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-dim)',
    padding: '3px 4px',
    width: '55px',
  };

  const labelStyle = {
    fontFamily: "'Press Start 2P', monospace",
    fontSize: '5px',
    color: 'var(--text-dim)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '4px',
    padding: '2px 0',
  };

  const groupLabelStyle = {
    fontFamily: "'Press Start 2P', monospace",
    fontSize: '5px',
    color: 'var(--fault-amber)',
    padding: '4px 0 2px',
    borderBottom: '1px solid var(--border-dim)',
    marginBottom: '2px',
  };

  return (
    <div style={{ marginTop: '4px' }}>
      <div style={headerStyle} onClick={() => setExpanded(!expanded)}>
        <span>{expanded ? '▼' : '▶'} FAULT THRESHOLDS</span>
        {hasAnyEdits && (
          <span style={{ fontSize: '5px', color: 'var(--heal-green)' }}>MODIFIED</span>
        )}
      </div>

      {expanded && (
        <div style={{
          padding: '6px',
          border: '1px solid var(--border-dim)',
          borderTop: 'none',
          background: 'rgba(0,0,0,0.3)',
          maxHeight: '300px',
          overflowY: 'auto',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '4px',
          }}>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '5px', color: 'var(--text-dim)' }}>
              Edit values below — defaults pre-filled
            </span>
            {hasAnyEdits && (
              <button onClick={handleReset} style={{
                fontFamily: "'Press Start 2P', monospace",
                fontSize: '5px',
                background: 'transparent',
                color: 'var(--fault-red)',
                border: '1px solid var(--fault-red)',
                padding: '2px 5px',
                cursor: 'pointer',
              }}>
                RESET
              </button>
            )}
          </div>

          {Object.entries(groups).map(([groupName, items]) => (
            <div key={groupName}>
              <div style={groupLabelStyle}>{groupName}</div>
              {items.map(t => (
                <label key={t.key} style={{
                  ...labelStyle,
                  color: isModified(t.key) ? 'var(--heal-green)' : 'var(--text-dim)',
                }}>
                  <span>{t.label}</span>
                  <input
                    type="number"
                    value={current[t.key]}
                    onChange={e => handleChange(t.key, +e.target.value)}
                    style={{
                      ...inputStyle,
                      borderColor: isModified(t.key) ? 'var(--heal-green)' : 'var(--border-dim)',
                    }}
                    step={t.step}
                    min={t.min}
                    max={t.max}
                  />
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export { DEFAULT_THRESHOLDS };
