/**
 * NeuralNetRobot — The central pixel art robot visualization.
 * Renders all body parts as SVG pixel art with animated fault states.
 */

import React, { useMemo } from 'react';
import { FAULT_BODY_MAP } from '../../state/faultMappings.js';
import { DataFlowParticles } from '../Effects/DataFlowParticles.jsx';
import { RepairBeam } from '../Effects/RepairBeam.jsx';
import { HealBurst } from '../Effects/HealBurst.jsx';
import { XPBadge } from '../Effects/XPBadge.jsx';
import './NeuralNetRobot.css';

export function NeuralNetRobot({ robotState, faultType, repairProgress, health, loss }) {
  const faultInfo = faultType ? FAULT_BODY_MAP[faultType] : null;
  const faultedParts = faultInfo?.parts || [];

  const robotClass = useMemo(() => {
    const classes = ['robot-root'];
    if (robotState === 'monitoring' || robotState === 'idle') classes.push('anim-idle');
    if (faultInfo?.robotClass) classes.push(faultInfo.robotClass);
    if (robotState === 'healing') classes.push('anim-healing');
    return classes.join(' ');
  }, [robotState, faultInfo]);

  const isPartFaulted = (part) => faultedParts.includes(part);
  const partClass = (part) => {
    if (robotState === 'healing' && isPartFaulted(part)) return 'part-healing';
    if (isPartFaulted(part) && faultInfo?.partClass) return faultInfo.partClass;
    return '';
  };

  // Pixel block helper — draws an 8x8 "pixel" at grid position
  // prefix param prevents duplicate keys across body parts sharing coordinates
  const P = (gx, gy, color, opacity = 1, prefix = '') => (
    <rect key={`${prefix}${gx}-${gy}`} x={gx * 8} y={gy * 8} width={8} height={8}
      fill={color} opacity={opacity} />
  );

  return (
    <div className="robot-container">
      {/* Repair beam overlay */}
      {robotState === 'healing' && <RepairBeam progress={repairProgress} />}

      <svg viewBox="0 0 128 192" className={robotClass}
        xmlns="http://www.w3.org/2000/svg" style={{ imageRendering: 'pixelated' }}>

        {/* ── LEGS (Input Layer / Data Pipeline) ──── */}
        <g className={`robot-part robot-legs ${partClass('legs')}`}>
          {/* Left leg */}
          {P(4, 20, '#2563eb')}{P(5, 20, '#2563eb')}
          {P(4, 21, '#1e3a8a')}{P(5, 21, '#2563eb')}
          {P(4, 22, '#1e3a8a')}{P(5, 22, '#2563eb')}
          {P(3, 23, '#1e3a8a')}{P(4, 23, '#2563eb')}{P(5, 23, '#2563eb')}
          {/* Right leg */}
          {P(10, 20, '#2563eb')}{P(11, 20, '#2563eb')}
          {P(10, 21, '#2563eb')}{P(11, 21, '#1e3a8a')}
          {P(10, 22, '#2563eb')}{P(11, 22, '#1e3a8a')}
          {P(10, 23, '#2563eb')}{P(11, 23, '#2563eb')}{P(12, 23, '#1e3a8a')}
        </g>

        {/* ── SPINE (Gradient flow / Backprop) ───── */}
        <g className={`robot-part robot-spine ${partClass('spine')}`}>
          {P(7, 17, '#7dd3fc')}{P(8, 17, '#7dd3fc')}
          {P(7, 18, '#7dd3fc')}{P(8, 18, '#7dd3fc')}
          {P(7, 19, '#7dd3fc')}{P(8, 19, '#7dd3fc')}
        </g>

        {/* ── CHEST (Loss function / Training signal) */}
        <g className={`robot-part robot-chest ${partClass('chest')}`}>
          {/* Main chest body */}
          {[11,12,13,14,15,16].map(y =>
            [4,5,6,7,8,9,10,11].map(x =>
              P(x, y, x === 4 || x === 11 || y === 11 || y === 16 ? '#38bdf8' : '#1e293b', 1, 'ch-')
            )
          ).flat()}
          {/* Mini loss chart on chest */}
          <polyline points="36,124 44,120 52,116 60,112 68,108 76,106 84,104"
            fill="none" stroke={loss > 2 ? '#ef4444' : '#22c55e'} strokeWidth="2" />
        </g>

        {/* ── POWER CORE (Learning Rate / Optimizer) */}
        <g className={`robot-part robot-core ${partClass('power_core')}`}>
          {P(7, 13, '#38bdf8')}{P(8, 13, '#bae6fd')}
          {P(7, 14, '#bae6fd')}{P(8, 14, '#38bdf8')}
        </g>

        {/* ── LEFT ARM (Encoder / Feature Extractor) */}
        <g className={`robot-part robot-left-arm ${partClass('left_arm')}`}>
          {/* Shoulder joint */}
          {P(2, 12, '#1e40af')}{P(3, 12, '#38bdf8')}
          {/* Upper arm */}
          {P(2, 13, '#38bdf8')}{P(3, 13, '#1e40af')}
          {P(2, 14, '#38bdf8')}{P(3, 14, '#38bdf8')}
          {/* Lower arm */}
          {P(1, 15, '#1e40af')}{P(2, 15, '#38bdf8')}
          {/* Hand */}
          {P(1, 16, '#38bdf8')}{P(2, 16, '#1e40af')}
        </g>

        {/* ── RIGHT ARM (Decoder / Classifier Head) */}
        <g className={`robot-part robot-right-arm ${partClass('right_arm')}`}>
          {P(12, 12, '#38bdf8')}{P(13, 12, '#1e40af')}
          {P(12, 13, '#1e40af')}{P(13, 13, '#38bdf8')}
          {P(12, 14, '#38bdf8')}{P(13, 14, '#38bdf8')}
          {P(13, 15, '#38bdf8')}{P(14, 15, '#1e40af')}
          {P(13, 16, '#1e40af')}{P(14, 16, '#38bdf8')}
        </g>

        {/* ── HEAD (Output Layer) ────────────────── */}
        <g className={`robot-part robot-head ${partClass('head')}`}>
          {/* Helmet top */}
          {P(5, 3, '#38bdf8')}{P(6, 3, '#38bdf8')}{P(7, 3, '#38bdf8')}
          {P(8, 3, '#38bdf8')}{P(9, 3, '#38bdf8')}{P(10, 3, '#38bdf8')}
          {/* Head sides */}
          {[4,5,6,7,8,9].map(y =>
            [4,5,6,7,8,9,10,11].map(x =>
              P(x, y, x === 4 || x === 11 ? '#1e40af' : y === 4 ? '#38bdf8' :
                y === 9 ? '#1e40af' : '#38bdf8', 1, 'hd-')
            )
          ).flat()}
          {/* Antenna */}
          {P(7, 1, '#bae6fd')}{P(8, 1, '#bae6fd')}
          {P(7, 2, '#38bdf8')}{P(8, 2, '#38bdf8')}
        </g>

        {/* ── EYES (Attention / Focus) ───────────── */}
        <g className={`robot-part robot-eyes ${
          robotState === 'monitoring' ? 'anim-eye-scan' : ''
        } ${faultType === 'divergence' ? 'eyes-x' : ''}`}>
          {/* Left eye */}
          {P(6, 6, faultType === 'divergence' ? '#ef4444' : '#bae6fd')}
          {P(6, 7, faultType === 'divergence' ? '#ef4444' : '#bae6fd')}
          {/* Right eye */}
          {P(9, 6, faultType === 'divergence' ? '#ef4444' : '#bae6fd')}
          {P(9, 7, faultType === 'divergence' ? '#ef4444' : '#bae6fd')}
          {/* Mouth */}
          {P(6, 8, '#1e40af')}{P(7, 8, '#1e40af')}{P(8, 8, '#1e40af')}{P(9, 8, '#1e40af')}
        </g>

        {/* ── Warning badge for faults ───────────── */}
        {faultType && robotState !== 'healing' && robotState !== 'healed' && (
          <g className="warning-badge">
            <rect x="100" y="4" width="24" height="16" fill="#ef4444" />
            <text x="112" y="15" textAnchor="middle" fill="white"
              fontSize="10" fontFamily="'Press Start 2P'">!</text>
          </g>
        )}
      </svg>

      {/* Data flow particles (healthy state) */}
      {(robotState === 'monitoring' || robotState === 'idle') && <DataFlowParticles />}

      {/* Healed burst effect */}
      {robotState === 'healed' && <HealBurst />}

      {/* XP Badge */}
      {robotState === 'healed' && <XPBadge />}
    </div>
  );
}
