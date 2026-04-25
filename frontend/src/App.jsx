import React from 'react';
import { useRobotState } from './hooks/useRobotState.js';
import { useWebSocket } from './hooks/useWebSocket.js';
import { useSimulation } from './hooks/useSimulation.js';
import { SHNNDashboard } from './components/Dashboard/SHNNDashboard.jsx';

export default function App() {
  const [state, dispatch] = useRobotState();
  const ws = useWebSocket(dispatch);
  const sim = useSimulation(dispatch);

  const useBackend = ws.backendAvailable === true && ws.connected;

  const handleSend = (type, data) => {
    if (useBackend) {
      ws.send(type, data);
    } else {
      if (type === 'start_training') sim.startSimulation(data);
      else if (type === 'stop_training') sim.stopSimulation();
      else if (type === 'accept_repair') sim.acceptRepair();
      else if (type === 'reject_repair') sim.rejectRepair();
    }
  };

  return (
    <SHNNDashboard
      state={state}
      send={handleSend}
      mode={useBackend ? 'live' : 'simulation'}
    />
  );
}
