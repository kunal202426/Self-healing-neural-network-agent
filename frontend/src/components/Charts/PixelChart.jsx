/**
 * PixelChart — Reusable pixel-art styled canvas chart component.
 * Draws blocky/stepped lines with no anti-aliasing.
 */

import React, { useRef, useEffect } from 'react';

export function PixelChart({ data, color, label, width = 280, height = 100, minY, maxY }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);

    // Grid lines
    ctx.strokeStyle = 'rgba(56,189,248,0.1)';
    ctx.lineWidth = 1;
    for (let gy = 0; gy < height; gy += 20) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }

    // Label (always show even with no data)
    ctx.fillStyle = 'rgba(148,163,184,0.8)';
    ctx.font = '8px "Press Start 2P"';
    ctx.fillText(label, 4, 10);

    // Need at least 2 data points to draw a line
    if (!data || data.length < 2) {
      ctx.fillStyle = 'rgba(148,163,184,0.4)';
      ctx.font = '7px "Press Start 2P"';
      ctx.fillText('Waiting for data...', 10, height / 2);
      return;
    }

    // Compute bounds
    const dataMin = minY ?? Math.min(...data);
    const dataMax = maxY ?? Math.max(...data);
    const range = dataMax - dataMin || 1;
    const padding = 10;
    const chartW = width - padding * 2;
    const chartH = height - padding * 2;

    // Draw stepped line (pixel-art style: horizontal then vertical)
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    let prevPx = 0;
    let prevPy = 0;

    data.forEach((val, i) => {
      const px = Math.round(padding + (i / (data.length - 1)) * chartW);
      const py = Math.round(padding + chartH - ((val - dataMin) / range) * chartH);

      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        // Step: go horizontal to new x at previous y, then vertical to new y
        ctx.lineTo(px, prevPy);
        ctx.lineTo(px, py);
      }
      prevPx = px;
      prevPy = py;
    });
    ctx.stroke();

    // Current value label
    const lastVal = data[data.length - 1];
    ctx.fillStyle = color;
    ctx.font = '8px "Press Start 2P"';
    ctx.fillText(
      typeof lastVal === 'number' ? lastVal.toFixed(4) : String(lastVal),
      width - 80, 10
    );
  }, [data, color, label, width, height, minY, maxY]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        width: '100%',
        height: `${height}px`,
        imageRendering: 'pixelated',
        border: '1px solid rgba(56,189,248,0.2)',
      }}
    />
  );
}
