import React from 'react';

export function RepairBeam({ progress }) {
  return (
    <div style={{
      position: 'absolute',
      top: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '4px',
      height: `${progress}%`,
      background: 'linear-gradient(180deg, transparent, #38bdf8, #bae6fd)',
      opacity: progress < 100 ? 0.9 : 0,
      transition: 'height 0.3s steps(4)',
      zIndex: 10,
      imageRendering: 'pixelated',
      boxShadow: '0 0 12px 4px rgba(56,189,248,0.4)',
    }} />
  );
}
