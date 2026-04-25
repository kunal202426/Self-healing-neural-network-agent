import React from 'react';
import { NeuralNetRobot } from '../Robot/NeuralNetRobot.jsx';
import { GameHUD } from '../HUD/GameHUD.jsx';

export function CenterPanel({ state }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      justifyContent: 'space-between',
    }}>
      <GameHUD state={state} />

      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}>
        <NeuralNetRobot
          robotState={state.robotState}
          faultType={state.faultType}
          repairProgress={state.repairProgress}
          health={state.health}
          loss={state.loss}
        />
      </div>
    </div>
  );
}
