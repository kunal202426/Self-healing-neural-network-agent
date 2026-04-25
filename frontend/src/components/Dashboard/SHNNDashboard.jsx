/**
 * SHNNDashboard — Top-level dashboard component.
 * 3-panel layout: Left (charts) | Center (robot + HUD) | Right (oracle + controls)
 */

import React, { useState } from 'react';
import { LeftPanel } from '../Panels/LeftPanel.jsx';
import { CenterPanel } from '../Panels/CenterPanel.jsx';
import { RightPanel } from '../Panels/RightPanel.jsx';
import { TrainingControls } from './TrainingControls.jsx';
import { FaultThresholdEditor, DEFAULT_THRESHOLDS } from './FaultThresholdEditor.jsx';
import { EventConsole } from './EventConsole.jsx';

export function SHNNDashboard({ state, send, mode, logs = [] }) {
  const [faultThresholds, setFaultThresholds] = useState(DEFAULT_THRESHOLDS);

  const handleStartTraining = (config) => {
    send('start_training', { ...config, fault_thresholds: faultThresholds });
  };

  const handleStopTraining = () => {
    send('stop_training');
  };

  const handleAcceptRepair = () => {
    send('accept_repair');
  };

  const handleRejectRepair = () => {
    send('reject_repair');
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      width: '100vw',
      overflow: 'hidden',
      padding: '4px',
    }}>
      {/* Mode indicator + Training Controls */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
        <div style={{
          fontFamily: "'Press Start 2P', monospace",
          fontSize: '7px',
          padding: '4px 8px',
          border: '1px solid ' + (mode === 'live' ? '#22c55e' : '#f97316'),
          color: mode === 'live' ? '#22c55e' : '#f97316',
          whiteSpace: 'nowrap',
          flexShrink: 0,
          marginTop: '8px',
        }}>
          {mode === 'live' ? '\u25CF LIVE' : '\u25CF SIM'}
        </div>
        <div style={{ flex: 1 }}>
          <TrainingControls
            isTraining={state.isTraining}
            onStart={handleStartTraining}
            onStop={handleStopTraining}
          />
          <FaultThresholdEditor
            thresholds={faultThresholds}
            onChange={setFaultThresholds}
          />
        </div>
      </div>

      {/* Main Layout + Event Console */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        gap: '4px',
        marginTop: '4px',
        overflow: 'hidden',
      }}>
        <div style={{
          display: 'flex',
          flex: 1,
          gap: '4px',
          overflow: 'hidden',
        }}>
          {/* Left Panel: Charts */}
          <div style={{ width: '25%', minWidth: '240px', overflow: 'hidden', padding: '4px' }}>
            <LeftPanel
              metricsHistory={state.metricsHistory}
              gradientNormsPerLayer={state.gradientNormsPerLayer}
              learningRate={state.learningRate}
            />
          </div>

          {/* Center Panel: Robot + HUD */}
          <div style={{ width: '50%', overflow: 'hidden', padding: '4px' }}>
            <CenterPanel state={state} />
          </div>

          {/* Right Panel: Oracle + Controls */}
          <div style={{ width: '25%', minWidth: '240px', overflow: 'hidden', padding: '4px' }}>
            <RightPanel
              diagnosis={state.diagnosis}
              repairHistory={state.repairHistory}
              robotState={state.robotState}
              onAccept={handleAcceptRepair}
              onReject={handleRejectRepair}
            />
          </div>
        </div>

        <div style={{ height: '140px', minHeight: '120px', overflow: 'hidden', padding: '4px' }}>
          <EventConsole logs={logs} />
        </div>
      </div>
    </div>
  );
}
