import React from 'react';

export function StatusPanel({ llmOnline, totalFaults, totalRepairs, totalFailed }) {
  return (
    <div className="pixel-panel" style={{ fontSize: 'var(--font-sm)', lineHeight: '2' }}>
      <div style={{ color: 'var(--border-cyan)', marginBottom: '4px', fontSize: 'var(--font-md)' }}>
        SYSTEM STATUS
      </div>
      <div>
        LLM:{' '}
        <span style={{ color: llmOnline ? 'var(--healthy-green)' : 'var(--fault-red)' }}>
          ● {llmOnline ? 'ONLINE' : 'OFFLINE'}
        </span>
      </div>
      <div>FAULTS DETECTED: {totalFaults}</div>
      <div>
        REPAIRS APPLIED: {totalRepairs}{' '}
        <span style={{ color: 'var(--healthy-green)' }}>✓</span>
      </div>
      <div>
        REPAIRS FAILED: {totalFailed}{' '}
        <span style={{ color: 'var(--fault-red)' }}>✗</span>
      </div>
    </div>
  );
}
