import React, { useState, useEffect } from 'react';
import { STATE_LABELS } from '../../state/faultMappings.js';

export function ActionBar({ robotState, epoch }) {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const label = STATE_LABELS[robotState] || robotState.toUpperCase();
  const icon = robotState === 'healing' ? '⚙' :
    robotState === 'healed' ? '✓' :
    robotState === 'fault' || robotState === 'critical' ? '!' : '⚙';

  return (
    <div style={{
      textAlign: 'center',
      padding: '6px 12px',
      fontSize: 'var(--font-sm)',
      color: robotState === 'fault' || robotState === 'critical'
        ? 'var(--fault-red)'
        : robotState === 'healed'
        ? 'var(--healthy-green)'
        : 'var(--border-cyan)',
      border: '2px solid',
      borderColor: 'inherit',
      background: 'var(--bg-panel)',
    }}>
      [ {icon} {label} EPOCH {String(epoch).padStart(3, '0')}{dots} ]
    </div>
  );
}
