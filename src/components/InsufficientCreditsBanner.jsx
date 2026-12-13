import { useNavigate } from 'react-router-dom';

/*
 * Inline banner shown instead of (or above) an AI reply when the backend
 * returns 402 or a `done` event with charge_ok=false. Keeps the UI chat-like
 * — no modal overlay.
 */
export default function InsufficientCreditsBanner({ balance = 0, onDismiss }) {
  const navigate = useNavigate();
  return (
    <div
      style={{
        border: '1px solid #e8c8bc',
        background: '#fdf5f0',
        color: '#8b3a1f',
        borderRadius: 12,
        padding: '12px 14px',
        fontFamily: '"DM Sans", system-ui, sans-serif',
        fontSize: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600, marginBottom: 2 }}>Nu ai destule credite</div>
        <div style={{ color: '#9b5c40', fontSize: 13 }}>
          Sold curent: {balance.toLocaleString('ro-RO')} credite. Alege un plan sau cumpără credite ca să continui.
        </div>
      </div>
      <button
        type="button"
        onClick={() => navigate('/settings?tab=consum')}
        style={{
          padding: '8px 14px',
          borderRadius: 8,
          border: 'none',
          background: '#c96442',
          color: '#ffffff',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        Cumpără credite
      </button>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Închide"
          style={{
            border: 'none',
            background: 'transparent',
            color: '#9b5c40',
            fontSize: 18,
            cursor: 'pointer',
            padding: 4,
            lineHeight: 1,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
