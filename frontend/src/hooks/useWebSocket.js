import { useEffect, useRef, useCallback, useState } from 'react';

var WS_URL =
  (import.meta.env && import.meta.env.VITE_WS_URL) ||
  ((import.meta.env && import.meta.env.DEV)
    ? 'ws://localhost:8000/ws'
    : (window.location.protocol === 'https:' ? 'wss://' : 'ws://') + window.location.host + '/ws');
var MAX_RETRIES = 3;
var BASE_DELAY = 3000;
var HANDSHAKE_TIMEOUT = 2000;

export function useWebSocket(dispatch) {
  var wsRef = useRef(null);
  var reconnectTimer = useRef(null);
  var retriesRef = useRef(0);
  var handshakeRef = useRef(null);
  var validatedRef = useRef(false);
  var _c = useState(false), connected = _c[0], setConnected = _c[1];
  var _b = useState(null), backendAvailable = _b[0], setBackendAvailable = _b[1];

  var connect = useCallback(function() {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
    if (retriesRef.current >= MAX_RETRIES) {
      console.log('[WS] Backend unavailable, using simulation mode');
      setBackendAvailable(false);
      dispatch({ type: 'SET_LLM_ONLINE', payload: false });
      return;
    }
    try {
      var ws = new WebSocket(WS_URL);
      wsRef.current = ws;
      ws.onopen = function() {
        // Don't mark as connected yet — send handshake ping first
        ws.send(JSON.stringify({ type: 'ping', data: {} }));
        handshakeRef.current = setTimeout(function() {
          // No pong received — this is a proxy ghost connection
          console.log('[WS] Handshake timeout — proxy without backend');
          validatedRef.current = false;
          ws.onclose = null;
          ws.close();
          setBackendAvailable(false);
          setConnected(false);
          dispatch({ type: 'SET_LLM_ONLINE', payload: false });
        }, HANDSHAKE_TIMEOUT);
      };
      ws.onmessage = function(event) {
        try {
          var msg = JSON.parse(event.data);
          if (msg.type === 'pong') {
            // Real backend confirmed
            clearTimeout(handshakeRef.current);
            validatedRef.current = true;
            retriesRef.current = 0;
            setConnected(true);
            setBackendAvailable(true);
            dispatch({ type: 'SET_LLM_ONLINE', payload: true });
            return;
          }
          if (validatedRef.current) {
            handleServerEvent(msg, dispatch);
          }
        } catch (e) { /* ignore parse errors */ }
      };
      ws.onclose = function() {
        clearTimeout(handshakeRef.current);
        setConnected(false);
        validatedRef.current = false;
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
      clearTimeout(handshakeRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [connect]);

  var send = useCallback(function(type, data) {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && validatedRef.current) {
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
