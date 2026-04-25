import React from 'react';

export function StatsPanel({ modelName, epoch, totalEpochs, loss, accuracy }) {
  const progress = totalEpochs > 0 ? Math.round((epoch / totalEpochs) * 100) : 0;
  const barFilled = Math.round(progress / 10);

  return (
    <div className="pixel-panel" style={{ fontSize: 'var(--font-sm)', lineHeight: '2' }}>
      <div style={{ color: 'var(--border-cyan)', marginBottom: '4px', fontSize: 'var(--font-md)' }}>
        NETWORK STATS
      </div>
      <div>MODEL: {(modelName || 'N/A').toUpperCase()}</div>
      <div>
        EPOCH: {String(epoch).padStart(3, '0')} / {totalEpochs}{' '}
        <span style={{ color: 'var(--border-cyan)' }}>
          {'█'.repeat(barFilled)}{'░'.repeat(10 - barFilled)}
        </span>
      </div>
      <div>
        LOSS: {loss.toFixed(3)}{' '}
        <span style={{ color: loss > 2 ? 'var(--fault-red)' : 'var(--healthy-green)' }}>
          {loss > 2 ? '↑' : '↓'}
        </span>
      </div>
      <div>
        ACC: {(accuracy * 100).toFixed(1)}%{' '}
        <span style={{ color: 'var(--healthy-green)' }}>↑</span>
      </div>
    </div>
  );
}
