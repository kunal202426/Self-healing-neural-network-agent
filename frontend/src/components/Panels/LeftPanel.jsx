import React from 'react';
import { PixelChart } from '../Charts/PixelChart.jsx';
import { GradientBars } from '../Charts/GradientBars.jsx';

export function LeftPanel({ metricsHistory, gradientNormsPerLayer, learningRate }) {
  const lossData = metricsHistory.map(m => m.loss);
  const accData = metricsHistory.map(m => m.accuracy);
  const lrData = metricsHistory.map(m => m.learning_rate);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      height: '100%',
      overflow: 'hidden',
    }}>
      <PixelChart data={lossData} color="#22c55e" label="LOSS" height={110} />
      <GradientBars norms={gradientNormsPerLayer} />
      <PixelChart data={lrData} color="#a855f7" label="LR" height={80} />
      <PixelChart data={accData} color="#38bdf8" label="ACC" height={80} minY={0} maxY={1} />
    </div>
  );
}
