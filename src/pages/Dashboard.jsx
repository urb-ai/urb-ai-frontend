import { API_BASE } from '../lib/apiBase';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAuthStore } from '../stores/authStore';
import { useConversationStore } from '../stores/conversationStore';
import { useProiecte } from '../hooks/useProiecte';
import Layout from '../components/Layout';
import { SaveIndicator } from '../components/SaveIndicator';
import { getConversations, createConversation, saveMessage, getMessages, updateConversationTitle, generateTitleFromMessage } from '../services/conversationService';
import { getAccessToken } from '../api/client';
import { useCreditsStore } from '../stores/creditsStore';
import MessageModelBadge from '../components/MessageModelBadge';
import InsufficientCreditsBanner from '../components/InsufficientCreditsBanner';
import FileCard, { sameFile } from '../components/FileCard';
import TestButton from '../components/atelier/TestButton';
import { runTestTheme } from '../components/atelier/api';
import FilePreviewPanel, { panelWidth } from '../components/FilePreviewPanel';

// ChatBar — Claude-style chat input (shared by empty-state + fixed-bottom).
function ChatBar({ message, setMessage, onSubmit, loadingChat, variant, rightOffset }) {
  const textareaRef = useRef(null);

  // Auto-grow 1 → ~8 rows (then scroll).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 8 * 24; // ~24px per row at 16px / line-height 1.5
    const next = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [message]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit(e);
    }
  };

  const hasText = Boolean(message.trim());
  const sendBg = hasText ? '#c96442' : '#e3e1d9';
  const sendColor = hasText ? '#ffffff' : '#8a877e';

  const card = (
    <div style={{
      background: '#ffffff',
      border: '1px solid #e3e1d9',
      borderRadius: '20px',
      padding: '14px 16px',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      transition: 'box-shadow 0.2s',
    }}>
      <textarea
        ref={textareaRef}
        className="chat-textarea"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Întreabă orice despre urbanism..."
        rows={1}
        style={{
          background: 'transparent',
          border: 'none',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSize: '16px',
          color: '#1f1e1d',
          lineHeight: '1.5',
          resize: 'none',
          minHeight: '24px',
          outline: 'none',
          padding: 0,
          boxSizing: 'border-box',
          width: '100%',
        }}
      />
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <button
          type="button"
          aria-label="Opțiuni"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'transparent',
            border: '1px solid #e3e1d9',
            color: '#57544d',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.2s, color 0.2s',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#f5f4ee'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button
          type="submit"
          aria-label="Trimite"
          disabled={!hasText || loadingChat}
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: sendBg,
            border: 'none',
            color: sendColor,
            cursor: hasText && !loadingChat ? 'pointer' : 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.2s',
            flexShrink: 0,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="19" x2="12" y2="5" />
            <polyline points="5 12 12 5 19 12" />
          </svg>
        </button>
      </div>
    </div>
  );

  const disclaimer = (
    <p style={{
      textAlign: 'center',
      fontSize: '11.5px',
      color: '#8a877e',
      fontFamily: '"DM Sans", system-ui, sans-serif',
      margin: '8px 0 0 0',
    }}>
      UrbAI poate greși. Verificați informațiile importante.
    </p>
  );

  if (variant === 'fixed') {
    return (
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: '260px',
        right: rightOffset || 0,
        transition: 'right 0.2s',
        width: 'auto',
        background: 'linear-gradient(to bottom, rgba(250,249,245,0) 0%, rgba(250,249,245,0.9) 30%, rgba(250,249,245,1) 70%)',
        paddingTop: '28px',
        paddingBottom: '20px',
        paddingLeft: '24px',
        paddingRight: '24px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
      }}>
        <form
          onSubmit={onSubmit}
          style={{
            width: '100%',
            maxWidth: '720px',
            margin: '0 auto',
            pointerEvents: 'auto',
            boxSizing: 'border-box',
          }}
        >
          {card}
          {disclaimer}
        </form>
      </div>
    );
  }

  // Centered variant (empty state).
  return (
    <form
      onSubmit={onSubmit}
      style={{
        width: '100%',
        maxWidth: '720px',
        marginLeft: 'auto',
        marginRight: 'auto',
        marginBottom: '24px',
        paddingLeft: '24px',
        paddingRight: '24px',
        boxSizing: 'border-box',
      }}
    >
      {card}
      {disclaimer}
    </form>
  );
}

// DocumentCard component - Claude.ai style attachment card
function DocumentCard({ msg, apiUrl }) {
  const [showPreview, setShowPreview] = useState(false);
  const [previewHtml, setPreviewHtml] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(null);
  const downloadUrl = msg.downloadUrl.startsWith('http')
    ? msg.downloadUrl
    : `${apiUrl}${msg.downloadUrl}`;

  // Generic document types - old fixed types are deprecated
  const docTypeNames = {
    document: 'Document generat',
    lei_350: '[DEPRECATED] Analiza Legii 350',
    memoriu_puz: '[DEPRECATED] Memoriu Tehnic PUZ',
    rlu: '[DEPRECATED] Regulament Local de Urbanism',
    aviz: '[DEPRECATED] Aviz de Oportunitate'
  };
  const docName = docTypeNames[msg.documentType] || 'Document';

  // Load and convert DOCX to HTML when preview opens
  const handleOpenPreview = async () => {
    setShowPreview(true);
    setPreviewLoading(true);
    setPreviewError(null);

    try {
      // Fetch the DOCX file
      const response = await fetch(downloadUrl);
      if (!response.ok) throw new Error('Failed to fetch document');

      const arrayBuffer = await response.arrayBuffer();

      // Dynamically import mammoth
      const mammoth = await import('mammoth');

      // Convert DOCX to HTML
      const result = await mammoth.convertToHtml({ arrayBuffer });

      setPreviewHtml(result.value);
      setPreviewLoading(false);
    } catch (error) {
      console.error('Preview error:', error);
      setPreviewError(error.message || 'Eroare la incarcarea preview-ului');
      setPreviewLoading(false);
    }
  };

  return (
    <>
      {/* Attachment Card */}
      <div
        onClick={handleOpenPreview}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          border: '1px solid #e3e1d9',
          borderRadius: '12px',
          padding: '12px 14px',
          background: '#ffffff',
          cursor: 'pointer',
          transition: 'all 0.2s',
          marginBottom: '12px',
          fontFamily: '"DM Sans", system-ui, sans-serif',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = '#faf9f5';
          e.currentTarget.style.borderColor = '#d7d4c9';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = '#ffffff';
          e.currentTarget.style.borderColor = '#e3e1d9';
        }}
      >
        {/* Document Icon */}
        <div style={{
          width: 36,
          height: 36,
          borderRadius: 8,
          background: '#f0eee6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          color: '#57544d',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>

        {/* Document Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: '14px',
            fontWeight: 600,
            color: '#1f1e1d',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {msg.filename}
          </div>
          <div style={{
            fontSize: '12px',
            color: '#8a877e',
            marginTop: '2px',
          }}>
            Document · DOCX
          </div>
        </div>

        {/* Download Button */}
        <a
          href={downloadUrl}
          download={msg.filename}
          onClick={(e) => e.stopPropagation()}
          style={{
            padding: '6px 12px',
            borderRadius: '8px',
            border: '1px solid #e3e1d9',
            background: '#ffffff',
            color: '#1f1e1d',
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.2s',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#f5f4ee';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#ffffff';
          }}
        >
          Descarcă
        </a>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setShowPreview(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '12px',
              boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)',
              width: '90%',
              maxWidth: '600px',
              maxHeight: '80vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 20px',
                borderBottom: '1px solid #e5e5e5',
              }}
            >
              <div style={{ fontSize: '15px', fontWeight: 600, color: '#1f2937' }}>
                {docName}
              </div>
              <button
                onClick={() => setShowPreview(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '6px',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  color: '#9ca3af',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#f3f4f6'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div
              style={{
                flex: 1,
                overflow: 'auto',
                padding: '20px',
                minHeight: '300px',
                background: '#ffffff',
              }}
            >
              {previewLoading && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: '#9ca3af',
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '14px', marginBottom: '12px' }}>
                      Se incarca preview...
                    </div>
                    <div style={{
                      fontSize: '14px',
                      animation: 'pulse-dots 1.4s infinite',
                      letterSpacing: '2px',
                      fontWeight: 'bold',
                      color: '#2563eb'
                    }}>
                      ●●●
                    </div>
                  </div>
                </div>
              )}

              {previewError && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: '#991b1b',
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '14px', marginBottom: '8px' }}>
                      ❌ Eroare la incarcarea preview-ului
                    </div>
                    <div style={{ fontSize: '12px', color: '#b91c1c', marginTop: '8px' }}>
                      {previewError}
                    </div>
                  </div>
                </div>
              )}

              {previewHtml && !previewLoading && (
                <div
                  style={{
                    fontFamily: 'Arial, sans-serif',
                    fontSize: '14px',
                    lineHeight: '1.6',
                    color: '#374151',
                  }}
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              )}

              {!previewLoading && !previewError && !previewHtml && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: '#6b7280',
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>📄</div>
                    <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '4px' }}>
                      Incarcare preview...
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                padding: '12px 20px',
                borderTop: '1px solid #e5e5e5',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '8px',
              }}
            >
              <button
                onClick={() => setShowPreview(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  background: '#ffffff',
                  color: '#374151',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#9ca3af';
                  e.currentTarget.style.background = '#f3f4f6';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#d1d5db';
                  e.currentTarget.style.background = '#ffffff';
                }}
              >
                Inchide
              </button>
              <a
                href={downloadUrl}
                download={msg.filename}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#2563eb',
                  color: '#ffffff',
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                  display: 'inline-block',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#1d4ed8'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#2563eb'}
              >
                Descarcă
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// MessageRenderer component - handles both text and document messages
function MessageRenderer({ msg, onOpenFile, activeFile }) {
  const API_URL = API_BASE;

  // Thinking/analyzing message
  if (msg.type === 'thinking') {
    return (
      <div style={{
        background: '#ffffff',
        border: '1px solid #e5e5e5',
        borderRadius: '8px',
        padding: '16px',
      }}>
        <p style={{ margin: '0 0 12px 0', color: '#1e293b', fontSize: '15px', lineHeight: 1.6 }}>
          {msg.content || 'Se analizează cererea și se generează documentul...'}
        </p>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <span style={{
            color: '#2563eb',
            fontSize: '14px',
            animation: 'pulse-dots 1.4s infinite',
            letterSpacing: '2px',
            fontWeight: 'bold'
          }}>
            ●●●
          </span>
        </div>
      </div>
    );
  }

  // Document message - Claude.ai style attachment card
  if (msg.type === 'document') {
    const files = (Array.isArray(msg.files) && msg.files.length)
      ? msg.files.map((f) => ({ ...f, title: f.title || msg.title }))
      : (msg.downloadUrl
        ? [{
            format: String(msg.filename || msg.downloadUrl).split('?')[0].split('.').pop(),
            filename: msg.filename,
            title: msg.title,
            downloadUrl: msg.downloadUrl.startsWith('http') ? msg.downloadUrl : `${API_URL}${msg.downloadUrl}`,
            previewUrl: msg.previewUrl || null,
            size: msg.size,
          }]
        : []);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
        {msg.documentType === 'arhitectura' && msg.documentText && (
          <div className="chat-markdown"><ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.documentText}</ReactMarkdown></div>
        )}
        {files.map((f, i) => (
          <FileCard
            key={`${f.downloadUrl || f.projectId}-${i}`}
            file={f}
            active={sameFile(activeFile, f)}
            onClick={() => onOpenFile && onOpenFile(f)}
          />
        ))}
      </div>
    );
  }

  // Error message
  if (msg.type === 'error') {
    return (
      <div style={{
        background: '#fee2e2',
        border: '1px solid #fecaca',
        borderRadius: '8px',
        padding: '12px 16px',
        color: '#991b1b',
        fontSize: '14px',
      }}>
        {msg.content}
      </div>
    );
  }

  // Insufficient credits — inline banner instead of an AI reply.
  if (msg.type === 'insufficient_credits') {
    return <InsufficientCreditsBanner balance={msg.balance ?? 0} />;
  }

  // Normal text message with ReactMarkdown
  return (
    <div className="chat-markdown">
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
  );
}

// Istoricul trimis la server: documentele generate intră cu textul lor complet,
// ca AI-ul să le vadă și să le poată modifica (ca la Claude).
function toApiMessages(list) {
  const out = [];
  for (const m of list || []) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
    if (m.type === 'thinking' || m.type === 'insufficient_credits') continue;
    let content = m.content;
    if (m.type === 'document') {
      const fmts = (m.files || []).map((f) => String(f.format || '').toUpperCase()).filter(Boolean).join(', ');
      const head = `[Document generat: „${m.title || 'Document'}”${fmts ? ` (${fmts})` : ''}]`;
      content = m.documentText ? `${head}\n\n${m.documentText}` : head;
    }
    if (typeof content !== 'string' || !content.trim()) continue;
    out.push({ role: m.role, content: content.slice(0, 45000) });
  }
  return out.slice(-12);
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { proiecte, deleteProiect, loading, error } = useProiecte();
  const [searchTerm, setSearchTerm] = useState('');
  const [menuOpen, setMenuOpen] = useState(null);

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'utilizator';

  // Formateaza data in romana
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const months = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie',
                   'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  // Filtreaza proiecte dupa search
  const filteredProiecte = proiecte.filter(p =>
    p.titlu?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.uat?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeleteProiect = async (id) => {
    if (confirm('Sigur vrei să ștergi acest proiect?')) {
      await deleteProiect(id);
      setMenuOpen(null);
    }
  };

  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const messagesEndRef = useRef(null);

  // Conversation state from Zustand
  const {
    conversationId,
    setConversationId,
    conversations,
    setConversations,
    setActiveConversation,
    addConversation,
    removeConversation,
    updateConversation,
    resetConversation,
  } = useConversationStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversations on component mount
  useEffect(() => {
    const loadConversations = async () => {
      const convs = await getConversations();
      setConversations(convs);
    };
    loadConversations();
  }, [setConversations]);

  // Load specific conversation
  const loadConversation = async (id) => {
    const msgs = await getMessages(id);
    const formatted = msgs.map(m => {
      // Preserve document message metadata
      if (m.type === 'document') {
        return {
          role: m.role,
          type: 'document',
          content: m.content,
          documentType: m.documentType,
          downloadUrl: m.downloadUrl,
          filename: m.filename,
          files: m.files || null,
          title: m.title || null,
        documentText: m.documentText || null,
          credits_used: m.credits_used ?? null,
          durata_s: m.durata_s ?? null
        };
      }
      // Regular text message
      return {
        role: m.role,
        content: m.content,
        credits_used: m.credits_used ?? null,
        durata_s: m.durata_s ?? null
      };
    });
    setMessages(formatted);
    setConversationId(id);
    setActiveConversation(id);
  };

  // Load conversation requested from sidebar on another page
  useEffect(() => {
    const requestedId = location.state?.conversationId;
    if (!requestedId) return;
    loadConversation(requestedId);
    // Clear state so refresh/back doesn't reload it
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state]);

  // Start new conversation
  const handleNewChat = () => {
    setPreviewFile(null);
    setMessages([]);
    setMessage('');
    setConversationId(null);
    if (resetConversation) resetConversation();
  };

  // Când stream-ul SSE cade în timpul unui document, serverul îl termină oricum și îl salvează cu requestId-ul cererii.
  const asteaptaDocumentul = async (requestId) => {
    const API_URL = API_BASE;
    const limita = Date.now() + 15 * 60 * 1000;
    while (Date.now() < limita) {
      await new Promise((r) => setTimeout(r, 5000));
      try {
        const token = await getAccessToken();
        if (!token) continue;
        const res = await fetch(`${API_URL}/api/documents/list`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) continue;
        const { documents = [] } = await res.json();
        const doc = documents.find((d) => d.date_wizard?.requestId === requestId);
        if (doc) return doc;
      } catch {
        // rețea instabilă: reîncercăm la următorul pas
      }
    }
    return null;
  };

  // Numai în Preview: tema de acceptanță merge direct la motorul geometric, fără AI
  const handleTestAtelier = async (theme) => {
    if (loadingChat) return;
    setLoadingChat(true);
    const t0 = Date.now();
    const request = { id: t0, role: 'user', content: theme.text };
    setMessages([request, { id: t0 + 1, role: 'assistant', type: 'thinking', content: 'Se generează compartimentarea, planșele și modelul 3D…' }]);
    try {
      const r = await runTestTheme();
      const documentInfo = { documentType: 'arhitectura', filename: r.title, files: r.files, title: r.title, documentText: r.text, durata_s: Math.round((Date.now() - t0) / 100) / 10 };
      const content = 'Proiectul de arhitectură este gata.';
      setMessages([request, { id: t0 + 1, role: 'assistant', type: 'document', content, ...documentInfo }]);
      setPreviewFile(r.files[0]);
      const conversation = await createConversation(generateTitleFromMessage(theme.text));
      if (conversation) {
        setConversationId(conversation.id);
        setActiveConversation(conversation.id);
        addConversation(conversation);
        await saveMessage(conversation.id, 'user', theme.text);
        await saveMessage(conversation.id, 'assistant', content, documentInfo);
      }
    } catch (error) {
      setMessages([request, { id: t0 + 1, role: 'assistant', type: 'error', content: error.message }]);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || loadingChat) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: message,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setMessage('');
    setLoadingChat(true);

    // Create conversation if this is the first message
    let currentConversationId = conversationId;
    if (!currentConversationId) {
      const title = generateTitleFromMessage(userMessage.content);
      const newConv = await createConversation(title);
      if (newConv) {
        currentConversationId = newConv.id;
        setConversationId(newConv.id);
        setActiveConversation(newConv.id);
        addConversation(newConv);
      }
    }

    // Save user message
    if (currentConversationId) {
      await saveMessage(currentConversationId, 'user', userMessage.content);
    }

    // Add empty AI message that will be filled by streaming
    const aiMessage = {
      id: Date.now() + 1,
      role: 'assistant',
      content: '',
    };
    setMessages([...newMessages, aiMessage]);
    const requestId = crypto.randomUUID();
    // Actualizează mesajul de așteptare doar dacă utilizatorul e încă în conversația cererii
    const actualizeazaMesaj = (fn) => {
      if (currentConversationId && useConversationStore.getState().conversationId !== currentConversationId) return;
      setMessages((prev) => prev.map((m) => (m.id === aiMessage.id ? fn(m) : m)));
    };

    try {
      const API_URL = API_BASE;

      const token = await getAccessToken();
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_URL}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          // Keep only last 10 messages to avoid exceeding limits
          messages: toApiMessages(newMessages),
          userPlan: 'free',
          requestId,
          // revizia pornește de la modelul salvat; geometria nu se retrimite
          architectureProjectId: newMessages.flatMap((m) => m.files || []).findLast((f) => f.format === 'arhitectura')?.projectId,
        }),
      });

      if (response.status === 401) {
        navigate('/login');
        return;
      }

      if (response.status === 402) {
        let balanceInfo = 0;
        try {
          const body = await response.json();
          balanceInfo = body.balance ?? 0;
        } catch {}
        // Replace the empty assistant placeholder with an inline banner.
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            id: aiMessage.id,
            role: 'assistant',
            type: 'insufficient_credits',
            balance: balanceInfo,
          };
          return updated;
        });
        return;
      }

      if (!response.ok) {
        throw new Error('Stream failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';
let sseBuffer = ''; // evenimentele SSE mari pot veni în mai multe bucăți de rețea
      let isDocumentRequest = false;
      let isDocumentStreaming = false;
      let thinkingShown = false;
      let lastDocumentMessage = null;
      let modelInfo = null;      // { model_id, display_name, provider } from the first `model` SSE event
      let doneInfo = null;        // { credits_used, balance, charge_ok, ... } from the final `done`

      let streamIntrerupt = false;
      while (true) {
        let done, value;
        try {
          ({ done, value } = await reader.read());
        } catch (readErr) {
          console.warn('Stream întrerupt:', readErr);
          streamIntrerupt = true;
          break;
        }
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });

        // Check if chunk contains document_request pattern (aggressive check)
        if (!isDocumentStreaming && (chunk.includes('{ "type": "document_request') || chunk.includes('{"type":"document_request'))) {
          isDocumentStreaming = true;
        }

        sseBuffer += chunk;
const lines = sseBuffer.split('\n');
sseBuffer = lines.pop(); // ultima linie poate fi incompletă: o păstrăm pentru bucata următoare

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (!data || data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.done) {
                doneInfo = parsed;
                break;
              }

              // Capture model selection — first SSE event the router emits.
              if (parsed.type === 'model') {
                modelInfo = {
                  model_id: parsed.model_id,
                  display_name: parsed.display_name,
                  provider: parsed.provider,
                };
                continue;
              }

              // Ignore structural events the router emits that the UI doesn't render.
              if (parsed.type === 'usage') continue;

              if (parsed.type === 'generating') {
                isDocumentStreaming = true;
                thinkingShown = true;
                actualizeazaMesaj(() => ({ id: aiMessage.id, role: 'assistant', type: 'thinking', content: parsed.message }));
                continue;
              }

              // Răspuns final fără fișier (de exemplu o temă imposibilă, explicată)
              if (parsed.type === 'answer') {
                isDocumentStreaming = false;
                fullContent = parsed.content;
                actualizeazaMesaj(() => ({ id: aiMessage.id, role: 'assistant', content: parsed.content }));
                continue;
              }

              // Handle document generated event
              if (parsed.type === 'document_generated') {
                isDocumentRequest = true;
                // Track the document message for saving
                lastDocumentMessage = {
                  content: parsed.message || 'Documentul a fost generat cu succes.',
                  documentType: parsed.documentType,
                  downloadUrl: parsed.downloadUrl,
                  filename: parsed.filename || (parsed.files && parsed.files[0] && parsed.files[0].filename),
                  files: parsed.files || null,
                  title: parsed.title || null,
documentText: parsed.documentText || null
                };
                // Replace the thinking message with document message
                setMessages((prev) => {
                  const updated = [...prev];
                  updated.pop();
                  // Add document message with download button
                  updated.push({
                    id: aiMessage.id,
                    role: 'assistant',
                    type: 'document',
                    content: lastDocumentMessage.content,
                    documentType: lastDocumentMessage.documentType,
                    downloadUrl: lastDocumentMessage.downloadUrl,
                    filename: lastDocumentMessage.filename,
                    files: lastDocumentMessage.files,
                    title: lastDocumentMessage.title,
documentText: lastDocumentMessage.documentText
                  });
                  return updated;
                });
                if (parsed.documentType === 'arhitectura' && useConversationStore.getState().conversationId === currentConversationId) setPreviewFile(parsed.files[0]);
              }
              // Handle document error event
              else if (parsed.type === 'document_error') {
                isDocumentRequest = true;
                // Replace the thinking message with error message
                setMessages((prev) => {
                  const updated = [...prev];
                  updated.pop();
                  updated.push({
                    id: aiMessage.id,
                    role: 'assistant',
                    type: 'error',
                    content: parsed.error || 'Eroare la generarea documentului.'
                  });
                  return updated;
                });
              }
              // Handle normal content
              else {
                const token = parsed.content || '';
                fullContent += token;

                // Check if fullContent contains document_request
                if (!isDocumentStreaming && fullContent.includes('document_request')) {
                  isDocumentStreaming = true;
                }

                // If we just detected document streaming, show thinking message
                if (isDocumentStreaming && !thinkingShown) {
                  thinkingShown = true;
                  setMessages((prev) => {
                    const updated = [...prev];
                    updated[updated.length - 1] = {
                      id: aiMessage.id,
                      role: 'assistant',
                      type: 'thinking'
                    };
                    return updated;
                  });
                }
                // Only update UI if NOT in document streaming mode
                else if (!isDocumentStreaming) {
                  setMessages((prev) => {
                    const updated = [...prev];
                    updated[updated.length - 1] = {
                      id: aiMessage.id,
                      role: 'assistant',
                      content: fullContent,
                    };
                    return updated;
                  });
                }
                // If isDocumentStreaming is true, we DON'T update UI - keep the thinking message
              }
            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }

      if (isDocumentStreaming && !isDocumentRequest) {
        if (!streamIntrerupt && !doneInfo) streamIntrerupt = true;
        if (streamIntrerupt) {
          actualizeazaMesaj(() => ({ id: aiMessage.id, role: 'assistant', type: 'thinking', content: 'Documentul se generează în continuare…' }));
          let doc = await asteaptaDocumentul(requestId);
          isDocumentRequest = true;
          // Creditele și durata ajung pe document câteva secunde după el (după taxare)
          for (let i = 0; doc && doc.date_wizard?.credite_total == null && i < 6; i++) {
            await new Promise((r) => setTimeout(r, 5000));
            doc = (await asteaptaDocumentul(requestId)) || doc;
          }
          if (doc) {
            const dw = doc.date_wizard || {};
            lastDocumentMessage = {
              content: dw.message || 'Documentul a fost generat cu succes.',
              documentType: dw.documentType,
              downloadUrl: dw.downloadUrl,
              filename: dw.filename || (dw.files && dw.files[0] && dw.files[0].filename),
              files: dw.files || null,
              title: dw.title || null,
              documentText: doc.sectiuni?.documentText || null,
              credits_used: dw.credite_total ?? null,
              durata_s: dw.durata_s ?? null,
            };
            actualizeazaMesaj(() => ({ id: aiMessage.id, role: 'assistant', type: 'document', ...lastDocumentMessage }));
            useCreditsStore.getState().refresh();
          } else {
            actualizeazaMesaj(() => ({
              id: aiMessage.id,
              role: 'assistant',
              type: 'error',
              content: 'Documentul nu a apărut în 15 minute. Generarea a eșuat sau durează neobișnuit de mult. Verifică lista de documente mai târziu sau încearcă din nou.',
            }));
          }
        }
      }

      // Documente: totalul creditelor (toate etapele) și durata, sub FileCard
      if (doneInfo && lastDocumentMessage && !streamIntrerupt) {
        lastDocumentMessage.credits_used = doneInfo.credits_used ?? doneInfo.credits_charged ?? null;
        lastDocumentMessage.durata_s = doneInfo.durata_s ?? null;
        actualizeazaMesaj((m) => ({ ...m, credits_used: lastDocumentMessage.credits_used, durata_s: lastDocumentMessage.durata_s }));
      }

      // Attach model + credits info to the last assistant message so the
      // `MessageModelBadge` can render it.
      if (modelInfo || doneInfo) {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant' && !last.type) {
            updated[updated.length - 1] = {
              ...last,
              display_name: modelInfo?.display_name || null,
              credits_used: doneInfo?.credits_used ?? doneInfo?.credits_charged ?? null,
              durata_s: doneInfo?.durata_s ?? null,
            };
          }
          return updated;
        });
      }

      // Server is the source of truth for the new balance.
      if (doneInfo) {
        useCreditsStore.getState().applyChargeDelta({
          credits_used: doneInfo.credits_used ?? doneInfo.credits_charged,
          balance: doneInfo.balance ?? doneInfo.balance_after,
        });
      }

      // Save AI message to Supabase
      if (currentConversationId) {
        if (isDocumentRequest && lastDocumentMessage) {
          await saveMessage(currentConversationId, 'assistant', lastDocumentMessage.content, {
            documentType: lastDocumentMessage.documentType,
            downloadUrl: lastDocumentMessage.downloadUrl,
            filename: lastDocumentMessage.filename,
            files: lastDocumentMessage.files,
            title: lastDocumentMessage.title,
documentText: lastDocumentMessage.documentText,
            credits_used: lastDocumentMessage.credits_used ?? null,
            durata_s: lastDocumentMessage.durata_s ?? null
          });
        } else if (!isDocumentRequest) {
          await saveMessage(currentConversationId, 'assistant', fullContent, null, doneInfo ? {
            credits_used: doneInfo.credits_used ?? doneInfo.credits_charged ?? null,
            durata_s: doneInfo.durata_s ?? null,
          } : null);
        }
      }
    } catch (error) {
      console.error('Stream error:', error);
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          id: aiMessage.id,
          role: 'assistant',
          content: '❌ Eroare la conectare. Încearcă din nou.',
        };
        return updated;
      });
    } finally {
      setLoadingChat(false);
    }
  };

  return (
    <Layout onLoadConversation={loadConversation} onNewChat={handleNewChat}>
      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes pulse-dots {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.4;
          }
        }
        .message-enter {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>

      {/* Claude-style Chat Interface */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: '#faf9f5',
        position: 'relative',
        marginLeft: '-32px',
        marginRight: '-32px',
        marginTop: '-24px',
        marginBottom: '-24px',
        width: 'calc(100% + 64px)',
        paddingRight: previewFile ? panelWidth(previewFile) : 0,
        boxSizing: 'border-box',
        transition: 'padding-right 0.2s',
      }}>
        {/* When no messages: centered vertical layout */}
        {messages.length === 0 ? (
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingBottom: '60px',
          }}>
            {/* Title */}
            <h1 style={{
              fontSize: '32px',
              fontWeight: 600,
              color: '#1a1a1a',
              margin: '0 0 24px 0',
              textAlign: 'center',
              fontFamily: '"DM Sans", system-ui, sans-serif',
              maxWidth: '600px',
            }}>
              Ce pot face pentru tine?
            </h1>

            {/* Input Card */}
            <ChatBar
              message={message}
              setMessage={setMessage}
              onSubmit={handleSendMessage}
              loadingChat={loadingChat}
              variant="centered"
            />
            <TestButton disabled={loadingChat} onStart={handleTestAtelier} />
          </div>
        ) : (
          /* When messages exist: scroll area with messages, fixed input at bottom */
          <>
            {/* Messages Area */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingTop: '32px',
              paddingBottom: '160px',
            }}>
              {/* Messages Container */}
              <div style={{
                width: '100%',
                maxWidth: '720px',
                marginLeft: 'auto',
                marginRight: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '28px',
                paddingLeft: '24px',
                paddingRight: '24px',
                boxSizing: 'border-box',
              }}>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="message-enter"
                    style={{
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      width: '100%',
                    }}
                  >
                    {msg.role === 'user' ? (
                      <div
                        style={{
                          maxWidth: '80%',
                          background: '#f0eee6',
                          borderRadius: '18px',
                          padding: '10px 16px',
                          fontSize: '15.5px',
                          color: '#1f1e1d',
                          lineHeight: '1.55',
                          fontFamily: '"DM Sans", system-ui, sans-serif',
                          wordWrap: 'break-word',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {msg.content}
                      </div>
                    ) : (
                      <div style={{ maxWidth: '100%', width: '100%' }}>
                        <MessageRenderer msg={msg} onOpenFile={setPreviewFile} activeFile={previewFile} />
                        {(msg.display_name || msg.credits_used != null) && !msg.type && (
                          <MessageModelBadge
                            display_name={msg.display_name}
                            credits_used={msg.credits_used}
                            durata_s={msg.durata_s}
                          />
                        )}
                        {msg.type === 'document' && (msg.credits_used != null || msg.durata_s != null) && (
                          <MessageModelBadge credits_used={msg.credits_used} durata_s={msg.durata_s} />
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {loadingChat && (
                  <div className="message-enter" style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <div style={{ fontSize: '15px', color: '#9ca3af' }}>
                      <span style={{ animation: 'pulse 1.5s infinite' }}>●●●</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Fixed Input at Bottom */}
            <ChatBar
              message={message}
              setMessage={setMessage}
              onSubmit={handleSendMessage}
              loadingChat={loadingChat}
              variant="fixed"
              rightOffset={previewFile ? panelWidth(previewFile) : 0}
            />
          </>
        )}
      </div>

      <FilePreviewPanel file={previewFile} onClose={() => setPreviewFile(null)} />

      {/* Projects Section Below (for reference) */}
      <div style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto', display: 'none' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: '600', color: '#1a1a1a', margin: '0 0 4px 0' }}>
                Proiectele mele
              </h1>
              <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>
                {filteredProiecte.length} {filteredProiecte.length === 1 ? 'proiect activ' : 'proiecte active'}
              </p>
            </div>
            <button
              onClick={() => navigate('/proiect-nou')}
              style={{
                padding: '10px 20px',
                background: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#1d4ed8'}
              onMouseLeave={(e) => e.target.style.background = '#2563eb'}
            >
              + Proiect nou
            </button>
          </div>

          {/* Search */}
          <input
            type="text"
            placeholder="Caută după titlu sau localitate..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 16px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '14px',
              fontFamily: 'inherit',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Error message */}
        {error && (
          <div style={{
            padding: '12px 16px',
            background: '#fee2e2',
            border: '1px solid #fecaca',
            borderRadius: '8px',
            color: '#991b1b',
            marginBottom: '24px',
            fontSize: '14px'
          }}>
            Eroare la încărcare: {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '16px'
          }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{
                height: '240px',
                background: '#f3f4f6',
                borderRadius: '12px',
                border: '1px solid #e5e7eb',
                animation: 'pulse 2s infinite'
              }} />
            ))}
          </div>
        ) : filteredProiecte.length === 0 ? (
          // Empty state
          <div style={{
            textAlign: 'center',
            padding: '60px 32px',
            background: '#f9fafb',
            borderRadius: '12px',
            border: '1px solid #e5e7eb'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#1a1a1a', marginBottom: '8px' }}>
              Nu ai niciun proiect încă
            </h3>
            <p style={{ fontSize: '14px', color: '#666', marginBottom: '24px' }}>
              Creează-ți primul proiect pentru a începe
            </p>
            <button
              onClick={() => navigate('/proiect-nou')}
              style={{
                padding: '10px 20px',
                background: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              + Creează primul proiect
            </button>
          </div>
        ) : (
          // Projects grid
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '16px'
          }}>
            {filteredProiecte.map(proiect => (
              <div
                key={proiect.id}
                style={{
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '20px',
                  transition: 'all 0.2s',
                  cursor: 'pointer',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                  e.currentTarget.style.borderColor = '#d1d5db';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = '#e5e7eb';
                }}
              >
                {/* Menu button */}
                <button
                  onClick={() => setMenuOpen(menuOpen === proiect.id ? null : proiect.id)}
                  style={{
                    position: 'absolute',
                    top: '16px',
                    right: '16px',
                    background: 'transparent',
                    border: 'none',
                    fontSize: '20px',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  ⋮
                </button>

                {/* Context menu */}
                {menuOpen === proiect.id && (
                  <div style={{
                    position: 'absolute',
                    top: '40px',
                    right: '16px',
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    zIndex: 10,
                    minWidth: '160px'
                  }}>
                    <button
                      onClick={() => {
                        navigate(`/proiecte/${proiect.id}`);
                        setMenuOpen(null);
                      }}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '10px 16px',
                        background: 'transparent',
                        border: 'none',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: '14px',
                        color: '#1a1a1a',
                        borderBottom: '1px solid #e5e7eb'
                      }}
                    >
                      ✏️ Editează
                    </button>
                    <button
                      onClick={() => handleDeleteProiect(proiect.id)}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '10px 16px',
                        background: 'transparent',
                        border: 'none',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: '14px',
                        color: '#dc2626'
                      }}
                    >
                      🗑️ Șterge
                    </button>
                  </div>
                )}

                {/* Title */}
                <h3 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1a1a1a',
                  margin: '0 0 12px 0',
                  paddingRight: '32px'
                }}>
                  {proiect.titlu}
                </h3>

                {/* Location */}
                {(proiect.uat || proiect.judet) && (
                  <p style={{
                    fontSize: '13px',
                    color: '#666',
                    margin: '0 0 12px 0'
                  }}>
                    📍 {proiect.uat}{proiect.judet ? `, ${proiect.judet}` : ''}
                  </p>
                )}

                {/* Info row */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  margin: '12px 0',
                  fontSize: '12px',
                  color: '#666'
                }}>
                  <span>Modificat: {formatDate(proiect.updated_at)}</span>
                  <span
                    style={{
                      padding: '4px 8px',
                      background: '#dbeafe',
                      color: '#1e40af',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: '600'
                    }}
                  >
                    Activ
                  </span>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  <button
                    onClick={() => navigate(`/proiecte/${proiect.id}`)}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      background: '#2563eb',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    Deschide
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <style>{`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}</style>
      </div>
    </Layout>
  );
}
