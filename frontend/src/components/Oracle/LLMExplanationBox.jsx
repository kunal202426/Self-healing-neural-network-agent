import React from 'react';

export function LLMExplanationBox({ diagnosis }) {
  if (!diagnosis) {
    return (
      <div className="pixel-panel" style={{ fontSize: 'var(--font-sm)', lineHeight: '1.8' }}>
        <div style={{ color: 'var(--llm-purple)', marginBottom: '6px', fontSize: 'var(--font-md)' }}>
          ORACLE ENGINE
        </div>
        <div style={{ color: 'var(--text-dim)' }}>
          Waiting for fault detection...
        </div>
      </div>
    );
  }

  const confidenceBars = Math.round(diagnosis.confidence * 10);

  return (
    <div className="pixel-panel" style={{ fontSize: 'var(--font-sm)', lineHeight: '1.8' }}>
      <div style={{ color: 'var(--llm-purple)', marginBottom: '6px', fontSize: 'var(--font-md)' }}>
        ORACLE SAYS:
      </div>
      <div style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>
        "{diagnosis.text}"
      </div>
      <div style={{ marginBottom: '6px' }}>
        CONFIDENCE:{' '}
        <span style={{ color: 'var(--border-cyan)' }}>
          {'█'.repeat(confidenceBars)}{'░'.repeat(10 - confidenceBars)}
        </span>
        {' '}{Math.round(diagnosis.confidence * 100)}%
      </div>
      <div style={{ marginBottom: '4px', color: 'var(--text-dim)' }}>PATCH CODE:</div>
      <pre style={{
        background: '#0f172a',
        border: '1px solid rgba(56,189,248,0.2)',
        padding: '8px',
        fontSize: '7px',
        lineHeight: '1.6',
        color: 'var(--healthy-green)',
        overflowX: 'auto',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
      }}>
        {diagnosis.patchCode}
      </pre>
    </div>
  );
}
