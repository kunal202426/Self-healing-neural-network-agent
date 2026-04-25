import React from 'react';
import { LLMExplanationBox } from '../Oracle/LLMExplanationBox.jsx';
import { RepairTimeline } from '../Oracle/RepairTimeline.jsx';
import { ActionButtons } from '../Oracle/ActionButtons.jsx';

export function RightPanel({ diagnosis, repairHistory, robotState, onAccept, onReject }) {
  const canAct = robotState === 'fault' || robotState === 'critical';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      height: '100%',
      overflow: 'hidden',
    }}>
      <LLMExplanationBox diagnosis={diagnosis} />
      <ActionButtons onAccept={onAccept} onReject={onReject} disabled={!canAct} />
      <RepairTimeline history={repairHistory} />
    </div>
  );
}
