import { useEffect, useRef, useCallback, useState } from 'react';

const WS_URL =
  import.meta.env.VITE_WS_URL ||
  (import.meta.env.DEV
    ? 'ws://localhost:8000/ws'
    : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`);
const MAX_RETRIES = 3;
const BASE_DELAY = 3000;

export function useWebSocket(dispatch) {
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);
  const retriesRef = useRef(0);
  const [connected, setConnected] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState(null);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
    if (retriesRef.current >= MAX_RETRIES) {
      console.log('[WS] Backend unavailable, using simulation mode');
      setBackendAvailable(false);
      dispatch({ type: 'SET_LLM_ONLINE', payload: false });
      return;
    }
    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;
      ws.onopen = function() {
        retriesRef.current = 0;
        setConnected(true);
        setBackendAvailable(true);
        dispatch({ type: 'SET_LLM_ONLINE', payload: true });
      };
      ws.onmessage = function(event) {
        try {
          var msg = JSON.parse(event.data);
          handleServerEvent(msg, dispatch);
        } catch (e) { /* ignore */ }
      };
      ws.onclose = function() {
        setConnected(false);
        dispatch({ type: 'SET_LLM_ONLINE', payload: false });
        retriesRef.current++;
        var delay = BASE_DELAY * Math.pow(2, retriesRef.current - 1);
        reconnectTimer.current = setTimeout(connect, delay);
      };
      ws.onerror = function() { /* onclose handles it */ };
    } catch (e) {
      retriesRef.current = MAX_RETRIES;
      setBackendAvailable(false);
    }
  }, [dispatch]);

  useEffect(function() {
    connect();
    return function() {
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  const send = useCallback(function(type, data) {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: type, data: data || {} }));
      return true;
    }
    return false;
  }, []);

  return { send: send, connected: connected, backendAvailable: backendAvailable };
}

function handleServerEvent(msg, dispatch) {
  var type = msg.type;
  var data = msg.data;
  if (type === 'metrics_update') dispatch({ type: 'METRICS_UPDATE', payload: data });
  else if (type === 'fault_detected') dispatch({ type: 'FAULT_DETECTED', payload: data });
  else if (type === 'state_change') dispatch({ type: 'STATE_CHANGE', payload: data });
  else if (type === 'diagnosis') dispatch({ type: 'DIAGNOSIS', payload: data });
  else if (type === 'healing_started') dispatch({ type: 'HEALING_STARTED', payload: data });
  else if (type === 'healing_progress') dispatch({ type: 'HEALING_PROGRESS', payload: data });
  else if (type === 'healing_complete') dispatch({ type: 'HEALING_COMPLETE', payload: data });
  else if (type === 'healing_failed') dispatch({ type: 'HEALING_FAILED', payload: data });
  else if (type === 'training_started') dispatch({ type: 'TRAINING_STARTED', payload: data });
  else if (type === 'training_done') dispatch({ type: 'TRAINING_DONE' });
}
