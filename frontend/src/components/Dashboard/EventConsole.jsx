/**
 * EventConsole — Live terminal-style event log.
 * Shows timestamped events so user can see what's happening in real-time.
 */

import React, { useEffect, useRef } from 'react';

var EVENT_COLORS = {
  system: '#6b7280',
  info: '#38bdf8',
  training: '#22c55e',
  fault: '#f97316',
  critical: '#ef4444',
  healing: '#a855f7',
  success: '#22c55e',
};

function formatTime(date) {
  var h = String(date.getHours()).padStart(2, '0');
  var m = String(date.getMinutes()).padStart(2, '0');
  var s = String(date.getSeconds()).padStart(2, '0');
  return h + ':' + m + ':' + s;
}

export function EventConsole({ logs }) {
  var scrollRef = useRef(null);

  useEffect(function() {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div style={{
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '6px',
      lineHeight: '12px',
      background: 'rgba(0,0,0,0.6)',
      border: '1px solid var(--border-dim)',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{
        padding: '3px 6px',
        borderBottom: '1px solid var(--border-dim)',
        color: 'var(--text-accent)',
        fontSize: '6px',
        display: 'flex',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <span>CONSOLE</span>
        <span style={{ color: 'var(--text-dim)' }}>{logs.length} events</span>
      </div>
      <div ref={scrollRef} style={{
        flex: 1,
        overflowY: 'auto',
        padding: '3px 4px',
      }}>
        {logs.length === 0 && (
          <div style={{ color: '#6b7280', padding: '4px' }}>
            {'>'} Waiting for events...
          </div>
        )}
        {logs.map(function(log, i) {
          return (
            <div key={i} style={{
              padding: '1px 0',
              display: 'flex',
              gap: '4px',
              borderBottom: '1px solid rgba(255,255,255,0.03)',
            }}>
              <span style={{ color: '#6b7280', flexShrink: 0 }}>{log.time}</span>
              <span style={{ color: EVENT_COLORS[log.level] || '#38bdf8', flexShrink: 0 }}>
                [{log.tag}]
              </span>
              <span style={{ color: 'var(--text-primary)' }}>{log.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Helper to create log entries from reducer actions
export function createLogEntry(actionType, payload) {
  var now = new Date();
  var time = formatTime(now);
  var entry = { time: time, level: 'info', tag: 'SYS', text: '' };

  switch (actionType) {
    case 'TRAINING_STARTED':
      entry.level = 'training';
      entry.tag = 'TRAIN';
      entry.text = 'Training started: ' + (payload.model_name || '?') + ' on ' + (payload.dataset || '?') + ' for ' + (payload.epochs || '?') + ' epochs';
      break;
    case 'TRAINING_DONE':
      entry.level = 'success';
      entry.tag = 'TRAIN';
      entry.text = 'Training complete';
      break;
    case 'METRICS_UPDATE':
      if (payload.epoch % 5 === 0 || payload.epoch < 3) {
        entry.level = 'training';
        entry.tag = 'EPOCH';
        entry.text = 'E' + payload.epoch + ' loss=' + (payload.loss || 0).toFixed(4) + ' acc=' + ((payload.accuracy || 0) * 100).toFixed(1) + '% grad=' + (payload.gradient_norm || 0).toFixed(3) + ' hp=' + (payload.health || 0);
      } else {
        return null; // Skip most epoch logs to avoid spam
      }
      break;
    case 'FAULT_DETECTED':
      entry.level = payload.severity === 'critical' ? 'critical' : 'fault';
      entry.tag = 'FAULT';
      entry.text = 'DETECTED: ' + (payload.fault_type || '').replace(/_/g, ' ').toUpperCase() + ' [' + (payload.severity || 'warning') + '] parts: ' + (payload.affected_parts || []).join(', ');
      break;
    case 'STATE_CHANGE':
      entry.level = payload.state === 'critical' ? 'critical' : payload.state === 'healed' ? 'success' : 'info';
      entry.tag = 'STATE';
      entry.text = 'Robot -> ' + (payload.state || '').toUpperCase() + (payload.health !== undefined ? ' (health: ' + payload.health + ')' : '');
      break;
    case 'DIAGNOSIS':
      entry.level = 'healing';
      entry.tag = 'ORACLE';
      entry.text = 'Diagnosis: ' + (payload.fault_type || '').replace(/_/g, ' ') + ' | confidence: ' + ((payload.confidence || 0) * 100).toFixed(0) + '% | patch: ' + (payload.patch_name || '?');
      break;
    case 'HEALING_STARTED':
      entry.level = 'healing';
      entry.tag = 'HEAL';
      entry.text = 'Repair sequence initiated...';
      break;
    case 'HEALING_PROGRESS':
      if (payload.progress % 30 === 0) {
        entry.level = 'healing';
        entry.tag = 'HEAL';
        entry.text = 'Progress: ' + payload.progress + '%';
      } else {
        return null;
      }
      break;
    case 'HEALING_COMPLETE':
      entry.level = 'success';
      entry.tag = 'HEAL';
      entry.text = 'REPAIR SUCCESS: ' + (payload.patch_name || 'PATCHED') + ' applied for ' + (payload.fault_type || '').replace(/_/g, ' ');
      break;
    case 'HEALING_FAILED':
      entry.level = 'critical';
      entry.tag = 'HEAL';
      entry.text = 'REPAIR FAILED: ' + (payload.reason || 'unknown');
      break;
    case 'SET_LLM_ONLINE':
      entry.level = 'system';
      entry.tag = 'WS';
      entry.text = payload ? 'Backend connected' : 'Backend offline — simulation mode';
      break;
    default:
      entry.level = 'system';
      entry.tag = 'SYS';
      entry.text = actionType;
      break;
  }

  return entry;
}
