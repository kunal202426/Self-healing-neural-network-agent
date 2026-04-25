import React from 'react';

export function RepairTimeline({ history }) {
  return (
    <div className="pixel-panel" style={{
      fontSize: 'var(--font-sm)',
      maxHeight: '160px',
      overflowY: 'auto',
    }}>
      <div style={{ color: 'var(--border-cyan)', marginBottom: '6px', fontSize: 'var(--font-md)' }}>
        REPAIR LOG
      </div>
      {history.length === 0 ? (
        <div style={{ color: 'var(--text-dim)' }}>No repairs yet</div>
      ) : (
        history.slice(-10).reverse().map((entry, i) => (
          <div key={i} style={{
            marginBottom: '4px',
            color: entry.success ? 'var(--healthy-green)' : 'var(--fault-red)',
            lineHeight: '1.8',
          }}>
            ► EPOCH {String(entry.epoch).padStart(3, '0')}: {entry.action}{' '}
            {entry.success ? '✓' : '✗'}
          </div>
        ))
      )}
    </div>
  );
}
