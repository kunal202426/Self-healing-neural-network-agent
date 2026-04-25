import React, { useCallback, useRef, useState } from 'react';
import { useRobotState } from './hooks/useRobotState.js';
import { useWebSocket } from './hooks/useWebSocket.js';
import { useSimulation } from './hooks/useSimulation.js';
import { SHNNDashboard } from './components/Dashboard/SHNNDashboard.jsx';
import { createLogEntry } from './components/Dashboard/EventConsole.jsx';

export default function App() {
  var _rs = useRobotState();
  var state = _rs[0];
  var rawDispatch = _rs[1];
  var logsRef = useRef([]);
  var _l = useState([]);
  var logs = _l[0];
  var setLogs = _l[1];

  // Wrap dispatch to capture events for the console
  var dispatch = useCallback(function(action) {
    rawDispatch(action);
    var entry = createLogEntry(action.type, action.payload || {});
    if (entry) {
      logsRef.current = logsRef.current.slice(-200).concat(entry);
      setLogs(logsRef.current.slice());
    }
  }, [rawDispatch]);

  var ws = useWebSocket(dispatch);
  var sim = useSimulation(dispatch);

  var useBackend = ws.backendAvailable === true && ws.connected;

  var handleSend = function(type, data) {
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
      logs={logs}
    />
  );
}
