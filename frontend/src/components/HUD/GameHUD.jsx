import React from 'react';
import { StatsPanel } from './StatsPanel.jsx';
import { StatusPanel } from './StatusPanel.jsx';
import { HealthBar } from './HealthBar.jsx';
import { ActionBar } from './ActionBar.jsx';

export function GameHUD({ state }) {
  return (
    <>
      {/* Top row: Stats + Status */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '8px',
        marginBottom: '8px',
      }}>
        <StatsPanel
          modelName={state.modelName}
          epoch={state.epoch}
          totalEpochs={state.totalEpochs}
          loss={state.loss}
          accuracy={state.accuracy}
        />
        <StatusPanel
          llmOnline={state.llmOnline}
          totalFaults={state.totalFaults}
          totalRepairs={state.totalRepairs}
          totalFailed={state.totalFailed}
        />
      </div>

      {/* Bottom: Health Bar + Action Bar */}
      <div style={{ marginTop: '8px' }}>
        <HealthBar health={state.health} />
        <div style={{ marginTop: '8px' }}>
          <ActionBar robotState={state.robotState} epoch={state.epoch} />
        </div>
      </div>
    </>
  );
}
