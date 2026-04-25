import React from 'react';
import { healthBarColor } from '../../state/robotStateMachine.js';

export function HealthBar({ health }) {
  const color = healthBarColor(health);
  const segments = 20;
  const filledCount = Math.round((health / 100) * segments);

  return (
    <div style={{ padding: '0 4px' }}>
      <div style={{
        fontSize: 'var(--font-sm)',
        color: 'var(--text-dim)',
        marginBottom: '4px',
      }}>
        NN HEALTH: {health}%
      </div>
      <div className="health-bar-track">
        {Array.from({ length: segments }, (_, i) => (
          <div key={i} className="health-bar-segment" style={{
            backgroundColor: i < filledCount ? color : '#1a1a2e',
          }} />
        ))}
      </div>
    </div>
  );
}
