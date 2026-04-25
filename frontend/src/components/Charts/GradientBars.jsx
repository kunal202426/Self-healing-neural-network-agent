/**
 * GradientBars — Per-layer gradient norm bar chart.
 * Color-coded: grey (dead), green (healthy), orange (warning), red (exploding).
 */

import React from 'react';

function getBarColor(norm) {
  if (norm < 0.1) return '#94a3b8';   // dim/dead
  if (norm <= 1) return '#22c55e';     // healthy
  if (norm <= 10) return '#f97316';    // warning
  return '#ef4444';                     // exploding
}

export function GradientBars({ norms }) {
  const displayNorms = norms.length > 0 ? norms.slice(0, 16) : Array(8).fill(0.5);
  const maxNorm = Math.max(1, ...displayNorms);

  return (
    <div style={{ padding: '4px' }}>
      <div style={{
        fontSize: 'var(--font-sm)',
        color: 'var(--text-dim)',
        marginBottom: '6px',
      }}>
        GRADIENT NORMS
      </div>
      <div style={{
        display: 'flex',
        gap: '2px',
        alignItems: 'flex-end',
        height: '60px',
        border: '1px solid rgba(56,189,248,0.2)',
        padding: '4px',
        background: '#0f172a',
      }}>
        {displayNorms.map((norm, i) => {
          const height = Math.max(2, (norm / maxNorm) * 50);
          return (
            <div key={i} style={{
              flex: 1,
              height: `${height}px`,
              backgroundColor: getBarColor(norm),
              imageRendering: 'pixelated',
              minWidth: '3px',
            }} />
          );
        })}
      </div>
    </div>
  );
}
