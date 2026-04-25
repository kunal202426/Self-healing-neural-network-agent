import React from 'react';

export function DataFlowParticles() {
  const particles = Array.from({ length: 6 }, (_, i) => i);
  return (
    <div className="data-flow-container" style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden',
    }}>
      {particles.map(i => (
        <div key={i} className="anim-data-flow" style={{
          '--i': i,
          position: 'absolute',
          left: `${120 + Math.random() * 16}px`,
          bottom: '0',
          width: '4px',
          height: '4px',
          background: '#38bdf8',
          animationDelay: `${i * 0.3}s`,
          opacity: 0.8,
          imageRendering: 'pixelated',
        }} />
      ))}
    </div>
  );
}
