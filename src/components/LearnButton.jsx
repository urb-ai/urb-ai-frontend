import { useState } from 'react';
import LearnModal from './LearnModal';

export default function LearnButton({ disabled = false }) {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        disabled={disabled}
        type="button"
        aria-label="Învață"
        title="Încarcă documente sau salvează mesaje"
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '8px',
          background: disabled ? '#e3e1d9' : '#f0eee6',
          border: '1px solid #e3e1d9',
          color: disabled ? '#b0a898' : '#c4893a',
          cursor: disabled ? 'default' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transition: 'all 0.2s',
          marginRight: '8px',
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            e.target.style.background = '#e8e5d8';
          }
        }}
        onMouseLeave={(e) => {
          if (!disabled) {
            e.target.style.background = '#f0eee6';
          }
        }}
      >
        {/* Brain icon */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="currentColor"
          strokeWidth="1.5"
          stroke="none"
        >
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3-8c0 1.66-1.34 3-3 3s-3-1.34-3-3 1.34-3 3-3 3 1.34 3 3z"/>
        </svg>
      </button>

      {showModal && (
        <LearnModal
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}
