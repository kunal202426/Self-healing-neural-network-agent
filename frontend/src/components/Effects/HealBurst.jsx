import React from 'react';

export function HealBurst() {
  return (
    <div className="anim-healed" style={{
      position: 'absolute',
      inset: '20%',
      borderRadius: 0,
      background: 'radial-gradient(circle, rgba(34,197,94,0.6) 0%, transparent 70%)',
      pointerEvents: 'none',
      zIndex: 15,
    }} />
  );
}
