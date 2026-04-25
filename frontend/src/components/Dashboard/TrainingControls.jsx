/**
 * TrainingControls — Start/stop training with model & dataset selection.
 * Includes expandable Custom Config panel for advanced settings.
 */

import React, { useState } from 'react';

const PRESETS = {
  resnet18: { optimizer: 'adam', scheduler: 'cosine', batch_size: 64, weight_decay: 0.0001 },
  resnet34: { optimizer: 'adam', scheduler: 'cosine', batch_size: 32, weight_decay: 0.0001 },
  simple_cnn: { optimizer: 'sgd', scheduler: 'step', batch_size: 128, weight_decay: 0 },
  simple_mlp: { optimizer: 'sgd', scheduler: 'none', batch_size: 256, weight_decay: 0 },
};

export function TrainingControls({ isTraining, onStart, onStop }) {
  const [model, setModel] = useState('resnet18');
  const [dataset, setDataset] = useState('cifar10');
  const [epochs, setEpochs] = useState(100);
  const [lr, setLr] = useState(0.001);
  const [showCustom, setShowCustom] = useState(false);
  const [useCustom, setUseCustom] = useState(false);

  // Custom config state
  const [customConfig, setCustomConfig] = useState({
    optimizer: 'adam',
    scheduler: 'cosine',
    batch_size: 64,
    weight_decay: 0.0001,
    momentum: 0.9,
    dropout: 0.0,
    grad_clip: 0,
  });

  const updateCustom = (key, value) => {
    setCustomConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleModelChange = (val) => {
    setModel(val);
    if (!useCustom && PRESETS[val]) {
      setCustomConfig(prev => ({ ...prev, ...PRESETS[val] }));
    }
  };

  const handleStart = () => {
    const config = {
      model_name: model,
      dataset_name: dataset,
      epochs,
      lr,
    };
    if (useCustom) {
      config.optimizer = customConfig.optimizer;
      config.scheduler = customConfig.scheduler;
      config.batch_size = customConfig.batch_size;
      config.weight_decay = customConfig.weight_decay;
      config.momentum = customConfig.momentum;
      config.dropout = customConfig.dropout;
      config.grad_clip = customConfig.grad_clip;
    }
    onStart(config);
  };

  const selectStyle = {
    fontFamily: "'Press Start 2P', monospace",
    fontSize: '7px',
    background: 'var(--bg-deep)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-cyan)',
    padding: '4px',
    cursor: 'pointer',
  };

  const inputStyle = {
    ...selectStyle,
    width: '60px',
  };

  const smallInputStyle = {
    ...selectStyle,
    width: '55px',
  };

  const labelStyle = {
    color: 'var(--text-dim)',
    fontFamily: "'Press Start 2P', monospace",
    fontSize: '6px',
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
  };

  const toggleBtnStyle = {
    fontFamily: "'Press Start 2P', monospace",
    fontSize: '6px',
    background: showCustom ? 'var(--border-cyan)' : 'transparent',
    color: showCustom ? 'var(--bg-deep)' : 'var(--border-cyan)',
    border: '1px solid var(--border-cyan)',
    padding: '3px 6px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };

  if (isTraining) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '8px' }}>
        <button className="pixel-btn pixel-btn-reject" onClick={onStop}>
          ■ STOP TRAINING
        </button>
      </div>
    );
  }

  return (
    <div className="pixel-panel" style={{ padding: '6px', fontSize: 'var(--font-sm)' }}>
      {/* Row 1: Quick presets + Start */}
      <div style={{
        display: 'flex',
        gap: '6px',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
      }}>
        <select value={model} onChange={e => handleModelChange(e.target.value)} style={selectStyle}>
          <option value="resnet18">ResNet-18</option>
          <option value="resnet34">ResNet-34</option>
          <option value="simple_cnn">Simple CNN</option>
          <option value="simple_mlp">Simple MLP</option>
        </select>

        <select value={dataset} onChange={e => setDataset(e.target.value)} style={selectStyle}>
          <option value="cifar10">CIFAR-10</option>
          <option value="cifar100">CIFAR-100</option>
          <option value="mnist">MNIST</option>
        </select>

        <label style={labelStyle}>
          EP:
          <input type="number" value={epochs} onChange={e => setEpochs(+e.target.value)}
            style={inputStyle} min={1} max={1000} />
        </label>

        <label style={labelStyle}>
          LR:
          <input type="number" value={lr} onChange={e => setLr(+e.target.value)}
            style={inputStyle} step={0.0001} min={0.00001} max={1} />
        </label>

        <button style={toggleBtnStyle} onClick={() => setShowCustom(!showCustom)}
          title="Advanced configuration">
          {showCustom ? '▲ ADV' : '▼ ADV'}
        </button>

        <button className="pixel-btn pixel-btn-primary" onClick={handleStart}>
          ▶ START
        </button>
      </div>

      {/* Row 2: Expandable Custom Config */}
      {showCustom && (
        <div style={{
          marginTop: '6px',
          padding: '6px',
          border: '1px solid var(--border-dim)',
          background: 'rgba(0,0,0,0.3)',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '6px',
          }}>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '6px', color: 'var(--text-accent)' }}>
              CUSTOM CONFIG
            </span>
            <label style={{ ...labelStyle, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={useCustom}
                onChange={e => setUseCustom(e.target.checked)}
                style={{ accentColor: 'var(--border-cyan)' }}
              />
              USE
            </label>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
            gap: '5px',
            opacity: useCustom ? 1 : 0.5,
          }}>
            <label style={labelStyle}>
              OPT:
              <select value={customConfig.optimizer}
                onChange={e => updateCustom('optimizer', e.target.value)}
                style={selectStyle} disabled={!useCustom}>
                <option value="adam">Adam</option>
                <option value="adamw">AdamW</option>
                <option value="sgd">SGD</option>
                <option value="rmsprop">RMSProp</option>
              </select>
            </label>

            <label style={labelStyle}>
              SCHED:
              <select value={customConfig.scheduler}
                onChange={e => updateCustom('scheduler', e.target.value)}
                style={selectStyle} disabled={!useCustom}>
                <option value="none">None</option>
                <option value="cosine">Cosine</option>
                <option value="step">StepLR</option>
                <option value="exponential">Exp</option>
                <option value="plateau">Plateau</option>
              </select>
            </label>

            <label style={labelStyle}>
              BATCH:
              <input type="number" value={customConfig.batch_size}
                onChange={e => updateCustom('batch_size', +e.target.value)}
                style={smallInputStyle} min={1} max={1024} disabled={!useCustom} />
            </label>

            <label style={labelStyle}>
              W.DEC:
              <input type="number" value={customConfig.weight_decay}
                onChange={e => updateCustom('weight_decay', +e.target.value)}
                style={smallInputStyle} step={0.0001} min={0} max={1} disabled={!useCustom} />
            </label>

            <label style={labelStyle}>
              MOM:
              <input type="number" value={customConfig.momentum}
                onChange={e => updateCustom('momentum', +e.target.value)}
                style={smallInputStyle} step={0.01} min={0} max={1} disabled={!useCustom} />
            </label>

            <label style={labelStyle}>
              DROP:
              <input type="number" value={customConfig.dropout}
                onChange={e => updateCustom('dropout', +e.target.value)}
                style={smallInputStyle} step={0.05} min={0} max={0.9} disabled={!useCustom} />
            </label>

            <label style={labelStyle}>
              CLIP:
              <input type="number" value={customConfig.grad_clip}
                onChange={e => updateCustom('grad_clip', +e.target.value)}
                style={smallInputStyle} step={0.1} min={0} max={100}
                disabled={!useCustom} title="0 = no clipping" />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
