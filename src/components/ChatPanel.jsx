import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { supabase } from '../lib/supabase';
import { getAccessToken } from '../api/client';
import { useCreditsStore } from '../stores/creditsStore';
import MessageModelBadge from './MessageModelBadge';
import InsufficientCreditsBanner from './InsufficientCreditsBanner';
import LearnButton from './LearnButton';
import FileCard from './FileCard';
import FilePreviewPanel from './FilePreviewPanel';

const SYSTEM_PROMPT = 'Ești un expert în urbanism românesc. Ajuți arhitecți și urbaniști cu întrebări despre legislație, PUZ, PUD, CU, Legea 169/2026.';

export default function ChatPanel() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: 'Bună! Sunt asistentul tău AI specializat pe urbanism. Te pot ajuta cu legislație, PUZ, PUD, CU și alte aspecte ale urbanismului românesc.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewPanel, setPreviewPanel] = useState(null); // { document_id, metadata }
  const [documents, setDocuments] = useState({}); // Cache: document_id -> { id, titlu, format, marime, created_at }
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
      const token = await getAccessToken();
      if (!token) {
        setLoading(false);
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          // Keep only last 10 messages to avoid exceeding limits
          messages: messages.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          userPlan: 'free',
        }),
      });

      if (response.status === 401) {
        setLoading(false);
        navigate('/login');
        return;
      }

      if (response.status === 402) {
        let bal = 0;
        try { bal = (await response.json()).balance ?? 0; } catch {}
        setMessages((prev) => [...prev, {
          id: Date.now() + 1,
          role: 'assistant',
          type: 'insufficient_credits',
          balance: bal,
        }]);
        return;
      }

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Eroare la backend');
      }

      const data = await response.json();
      const aiContent = data.content || 'Fără răspuns';
      const document_id = data.document_id || null;

      const aiMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: aiContent,
        display_name: data.display_name || null,
        credits_used: data.credits_used ?? data.credits_charged ?? null,
        durata_s: data.durata_s ?? null,
        document_id,
      };

      setMessages((prev) => [...prev, aiMessage]);

      // If document was saved, fetch its metadata
      if (document_id) {
        try {
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
          const token = await getAccessToken();
          const metaResponse = await fetch(`${API_URL}/api/documents/${document_id}/meta`, {
            headers: { 'Authorization': `Bearer ${token}` },
          });
          if (metaResponse.ok) {
            const docMeta = await metaResponse.json();
            setDocuments((prev) => ({
              ...prev,
              [document_id]: docMeta,
            }));
          }
        } catch (err) {
          console.warn('Failed to fetch document metadata:', err);
        }
      }

      const balanceAfter = data.balance ?? data.balance_after;
      if (typeof balanceAfter === 'number') {
        useCreditsStore.getState().applyChargeDelta({
          credits_used: data.credits_used ?? data.credits_charged,
          balance: balanceAfter,
        });
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: `❌ ${error.message}`,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasText = Boolean(input.trim());
  const sendBg = hasText && !loading ? '#c96442' : '#e3e1d9';
  const sendColor = hasText && !loading ? '#ffffff' : '#8a877e';

  return (
    <div
      style={{
        width: 'calc(28vw)',
        minWidth: '360px',
        maxWidth: '450px',
        height: '100vh',
        position: 'fixed',
        right: 0,
        top: 0,
        background: '#faf9f5',
        borderLeft: '1px solid #e3e1d9',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        zIndex: 30,
      }}
    >
      {/* Header */}
      <div
        style={{
          flexShrink: 0,
          padding: '14px 16px',
          borderBottom: '1px solid #e3e1d9',
          backgroundColor: '#faf9f5',
        }}
      >
        <h3
          style={{
            fontSize: '14px',
            fontWeight: 600,
            color: '#1f1e1d',
            margin: '0 0 4px 0',
            fontFamily: '"DM Sans", sans-serif',
          }}
        >
          Asistent AI
        </h3>
        <p
          style={{
            fontSize: '11.5px',
            color: '#8a877e',
            margin: 0,
            fontFamily: '"DM Sans", sans-serif',
          }}
        >
          Specializat pe urbanism
        </p>
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '18px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          backgroundColor: '#faf9f5',
        }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            {msg.role === 'user' ? (
              <div
                style={{
                  maxWidth: '80%',
                  background: '#f0eee6',
                  borderRadius: '18px',
                  padding: '10px 16px',
                  fontSize: '14.5px',
                  color: '#1f1e1d',
                  lineHeight: 1.55,
                  fontFamily: '"DM Sans", sans-serif',
                  wordWrap: 'break-word',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {msg.content}
              </div>
            ) : msg.type === 'insufficient_credits' ? (
              <div style={{ maxWidth: '100%', width: '100%' }}>
                <InsufficientCreditsBanner balance={msg.balance ?? 0} />
              </div>
            ) : (
              <div style={{ maxWidth: '100%', width: '100%' }}>
                <div
                  className="chat-markdown"
                  style={{ fontSize: '15px', lineHeight: 1.6 }}
                >
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      table: ({ children }) => (
                        <div className="chat-markdown-table-wrap">
                          <table>{children}</table>
                        </div>
                      ),
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                </div>

                {/* File Card - if document was saved */}
                {msg.document_id && documents[msg.document_id] && (
                  <div style={{ marginTop: '12px' }}>
                    <FileCard
                      document={documents[msg.document_id]}
                      onPreview={() => setPreviewPanel(msg.document_id)}
                    />
                  </div>
                )}

                {/* Footer: Badge + Download button */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
                  {(msg.display_name || msg.credits_used != null) && (
                    <MessageModelBadge
                      display_name={msg.display_name}
                      credits_used={msg.credits_used}
                      durata_s={msg.durata_s}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div
              style={{
                fontSize: '14px',
                color: '#8a877e',
                letterSpacing: '2px',
                animation: 'pulse 1s infinite',
              }}
            >
              ●●●
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div
        style={{
          flexShrink: 0,
          padding: '12px 14px 16px',
          backgroundColor: '#faf9f5',
        }}
      >
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e3e1d9',
            borderRadius: '20px',
            padding: '12px 14px',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <input
            type="text"
            placeholder="Întreabă orice despre urbanism..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
            style={{
              border: 'none',
              outline: 'none',
              fontSize: '15px',
              fontFamily: '"DM Sans", sans-serif',
              color: '#1f1e1d',
              backgroundColor: 'transparent',
              width: '100%',
              padding: 0,
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
            <LearnButton disabled={loading} />
            <button
              onClick={handleSend}
              disabled={!hasText || loading}
              type="button"
              aria-label="Trimite"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: sendBg,
                border: 'none',
                color: sendColor,
                cursor: hasText && !loading ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'background 0.2s',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            </button>
          </div>
        </div>
        <p style={{
          textAlign: 'center',
          fontSize: '11px',
          color: '#8a877e',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          margin: '8px 0 0 0',
        }}>
          UrbAI poate greși. Verificați informațiile importante.
        </p>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>

      {/* File Preview Panel */}
      {previewPanel && documents[previewPanel] && (
        <FilePreviewPanel
          document={documents[previewPanel]}
          onClose={() => setPreviewPanel(null)}
        />
      )}
    </div>
  );
}
