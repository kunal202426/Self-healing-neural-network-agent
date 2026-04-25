import React from 'react';

export function ActionButtons({ onAccept, onReject, disabled }) {
  return (
    <div style={{
      display: 'flex',
      gap: '8px',
      marginTop: '8px',
    }}>
      <button
        className="pixel-btn pixel-btn-accept"
        onClick={onAccept}
        disabled={disabled}
        style={{ flex: 1, opacity: disabled ? 0.4 : 1 }}
      >
        ✓ ACCEPT
      </button>
      <button
        className="pixel-btn pixel-btn-reject"
        onClick={onReject}
        disabled={disabled}
        style={{ flex: 1, opacity: disabled ? 0.4 : 1 }}
      >
        ✗ REJECT
      </button>
    </div>
  );
}
