import React from 'react';

export function XPBadge() {
  return (
    <div className="anim-xp-float" style={{
      position: 'absolute',
      top: '30%',
      left: '50%',
      transform: 'translateX(-50%)',
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '10px',
      color: '#22c55e',
      textShadow: '0 0 8px rgba(34,197,94,0.6)',
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
      zIndex: 20,
    }}>
      +150 XP REPAIR
    </div>
  );
}
