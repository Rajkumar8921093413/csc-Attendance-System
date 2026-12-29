import React, { useState, useEffect, useRef } from 'react';
import { Send, User, Minimize2, MapPin, Trash2, Copy, Check, Download, Menu, Edit2, Plus, X, MessageSquare } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { apiFetch } from '../utils/api';
import ConfirmDialog from './ConfirmDialog';
import AiMascotAvatar, { type MascotReaction } from './AiMascotAvatar';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

interface ChatWidgetProps {
  theme: 'dark' | 'light';
  geminiAiActive: boolean;
  lowStockCount?: number;
  todayBirthdaysCount?: number;
}

const ChatTable = ({ children, ...props }: any) => {
  const tableRef = useRef<HTMLTableElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!tableRef.current) return;
    
    let textToCopy = "";
    const rows = tableRef.current.querySelectorAll('tr');
    rows.forEach(row => {
      const rowData: string[] = [];
      const cells = row.querySelectorAll('th, td');
      cells.forEach(cell => {
        rowData.push(cell.textContent?.trim() || '');
      });
      textToCopy += rowData.join('\t') + '\n';
    });

    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownloadExcel = () => {
    if (!tableRef.current) return;
    
    let csvContent = "";
    const rows = tableRef.current.querySelectorAll('tr');
    rows.forEach(row => {
      const rowData: string[] = [];
      const cells = row.querySelectorAll('th, td');
      cells.forEach(cell => {
        let text = cell.textContent?.trim() || '';
        text = text.replace(/"/g, '""'); // Escape double quotes
        rowData.push(`"${text}"`);
      });
      csvContent += rowData.join(',') + '\r\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ai_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ position: 'relative', margin: '16px 0', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '8px', background: 'var(--bg-main)' }}>
      <div style={{ position: 'absolute', top: '-12px', right: '10px', display: 'flex', gap: '8px', zIndex: 10 }}>
        <button 
          onClick={handleCopy}
          style={{
            background: copied ? '#10b981' : 'var(--bg-card)',
            border: '1px solid var(--border-glass)',
            color: copied ? 'white' : 'var(--text-secondary)',
            padding: '4px 10px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            transition: 'all 0.2s'
          }}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied!' : 'Copy Table'}
        </button>
        <button 
          onClick={handleDownloadExcel}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-glass)',
            color: 'var(--accent-cyan)',
            padding: '4px 10px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            transition: 'all 0.2s'
          }}
        >
          <Download size={12} />
          Export CSV
        </button>
      </div>
      <div style={{ overflowX: 'auto', paddingTop: '4px' }}>
        <table ref={tableRef} style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }} {...props}>
          {children}
        </table>
      </div>
    </div>
  );
};

const ChatWidget: React.FC<ChatWidgetProps> = ({
  theme: _theme,
  geminiAiActive,
  lowStockCount = 0,
  todayBirthdaysCount = 0,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mascotReaction, setMascotReaction] = useState<MascotReaction>('idle');
  const [isMascotHovered, setIsMascotHovered] = useState(false);
  const [lookOffset, setLookOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [pillDismissed, setPillDismissed] = useState(false);
  const fabButtonRef = useRef<HTMLButtonElement | null>(null);
  const hoverLeaveTimerRef = useRef<number | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem('ai_chat_sessions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Failed to parse chat sessions');
      }
    }
    // Fallback or migrate old history
    const oldHistory = localStorage.getItem('ai_chat_history');
    if (oldHistory) {
      try {
        const parsed = JSON.parse(oldHistory);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return [{ id: Date.now().toString(), title: 'Previous Chat', updatedAt: Date.now(), messages: parsed }];
        }
      } catch (e) {}
    }
    return [{ id: Date.now().toString(), title: 'New Chat', updatedAt: Date.now(), messages: [] }];
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(sessions[0]?.id || Date.now().toString());
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ type: 'delete_session' | 'clear_all'; sessionId?: string } | null>(null);
  
  // Editing state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLTextAreaElement>(null);

  const currentSession = sessions.find(s => s.id === currentSessionId) || sessions[0];
  const messages = currentSession?.messages || [];

  const updateCurrentSession = (newMessages: ChatMessage[]) => {
    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        let title = s.title;
        // Auto-generate title on first user message if it's "New Chat"
        if (title === 'New Chat' && newMessages.length > 1 && newMessages[1].role === 'user') {
          title = newMessages[1].content.substring(0, 25) + '...';
        }
        return { ...s, messages: newMessages, updatedAt: Date.now(), title };
      }
      return s;
    }).sort((a, b) => b.updatedAt - a.updatedAt));
  };

  useEffect(() => {
    localStorage.setItem('ai_chat_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Initialize welcome message for empty sessions
  useEffect(() => {
    if (messages.length === 0) {
      updateCurrentSession([
        {
          id: 'welcome',
          role: 'model',
          content: 'Hello! I am your AI Assistant. How can I help you manage the institute today?'
        }
      ]);
    }
  }, [currentSessionId, messages.length]);

  // Auto-scroll
  useEffect(() => {
    if (messagesEndRef.current && !editingMessageId) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, editingMessageId]);

  // Focus edit input
  useEffect(() => {
    if (editingMessageId && editInputRef.current) {
      editInputRef.current.focus();
      // Move cursor to end
      const length = editInputRef.current.value.length;
      editInputRef.current.setSelectionRange(length, length);
    }
  }, [editingMessageId]);

  const handleNewChat = () => {
    const newSession = { id: Date.now().toString(), title: 'New Chat', updatedAt: Date.now(), messages: [] };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setIsSidebarOpen(false);
  };

  const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    setConfirmState({ type: 'delete_session', sessionId });
  };

  const executeConfirmAction = () => {
    if (!confirmState) return;
    if (confirmState.type === 'delete_session' && confirmState.sessionId) {
      const sessionId = confirmState.sessionId;
      const newSessions = sessions.filter(s => s.id !== sessionId);
      if (newSessions.length === 0) {
        const fallbackSession = { id: Date.now().toString(), title: 'New Chat', updatedAt: Date.now(), messages: [] };
        setSessions([fallbackSession]);
        setCurrentSessionId(fallbackSession.id);
      } else {
        setSessions(newSessions);
        if (currentSessionId === sessionId) {
          setCurrentSessionId(newSessions[0].id);
        }
      }
    } else if (confirmState.type === 'clear_all') {
      localStorage.removeItem('ai_chat_sessions');
      const newSession = { id: Date.now().toString(), title: 'New Chat', updatedAt: Date.now(), messages: [] };
      setSessions([newSession]);
      setCurrentSessionId(newSession.id);
    }
    setConfirmState(null);
  };

  // Autonomous Muse-AI style Panda pet reaction cycle when idle in corner
  useEffect(() => {
    if (isOpen || !geminiAiActive) {
      setMascotReaction('idle');
      return;
    }

    if (isMascotHovered) {
      setMascotReaction('flying_kiss');
      return;
    }

    const baseCycle: MascotReaction[] = [
      'idle',
      'wave_hi',
      'idle',
      'happy_laugh',
    ];
    if (lowStockCount > 0 || todayBirthdaysCount > 0) {
      baseCycle.splice(2, 0, 'notify_point');
    }

    let step = 0;
    const timer = window.setInterval(() => {
      step = (step + 1) % baseCycle.length;
      setMascotReaction(baseCycle[step]);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [isOpen, geminiAiActive, isMascotHovered, lowStockCount, todayBirthdaysCount]);

  useEffect(() => {
    return () => {
      if (hoverLeaveTimerRef.current !== null) {
        window.clearTimeout(hoverLeaveTimerRef.current);
      }
    };
  }, []);

  const handleMascotMouseEnter = () => {
    if (hoverLeaveTimerRef.current !== null) {
      window.clearTimeout(hoverLeaveTimerRef.current);
      hoverLeaveTimerRef.current = null;
    }
    setIsMascotHovered(true);
  };

  const handleMascotMouseLeave = () => {
    if (hoverLeaveTimerRef.current !== null) {
      window.clearTimeout(hoverLeaveTimerRef.current);
    }
    hoverLeaveTimerRef.current = window.setTimeout(() => {
      setIsMascotHovered(false);
      hoverLeaveTimerRef.current = null;
    }, 450);
  };

  // Smooth rAF-throttled mouse-proximity look tracking for the corner Panda pet
  useEffect(() => {
    if (isOpen || !geminiAiActive) {
      setLookOffset({ x: 0, y: 0 });
      return;
    }
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let rafId: number | null = null;
    let latestEvent: MouseEvent | null = null;

    const updateLook = () => {
      rafId = null;
      const ev = latestEvent;
      const btn = fabButtonRef.current;
      if (!ev || !btn) return;

      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = ev.clientX - cx;
      const dy = ev.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > 360 || dist < 1) {
        setLookOffset((prev) => (prev.x === 0 && prev.y === 0 ? prev : { x: 0, y: 0 }));
        return;
      }

      const strength = Math.max(0, 1 - dist / 360);
      const nx = Math.round(((dx / dist) * strength) * 100) / 100;
      const ny = Math.round(((dy / dist) * strength) * 100) / 100;
      setLookOffset({ x: nx, y: ny });
    };

    const handleMouseMove = (e: MouseEvent) => {
      latestEvent = e;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateLook);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, geminiAiActive]);

  useEffect(() => {
    setPillDismissed(false);
  }, [lowStockCount, todayBirthdaysCount]);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('Geolocation is not supported by your browser.');
      return;
    }
    setLocationNotice(null);
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
        const data = await res.json();
        const address = data.address;
        const city = address.city || address.town || address.village || '';
        const state = address.state || '';
        const locString = city ? `${city}, ${state}` : `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
        setUserLocation(locString);
      } catch (err) {
        setUserLocation(`Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`);
      } finally {
        setIsLocating(false);
      }
    }, () => {
      setLocationNotice('Unable to retrieve your location. Please check browser permissions.');
      setIsLocating(false);
    });
  };

  const handleSendMessage = async (textToSend: string = inputValue) => {
    if (!textToSend.trim() || !geminiAiActive || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend.trim(),
    };

    const updatedMessages = [...messages, userMessage];
    updateCurrentSession(updatedMessages);
    
    if (textToSend === inputValue) {
      setInputValue('');
    }
    
    setIsLoading(true);

    try {
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const response = await apiFetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage.content,
          location: userLocation,
          history: updatedMessages.slice(0, -1).map(m => ({ role: m.role, content: m.content }))
        })
      });

      const data = await response.json();

      if (response.ok && data.status === 'success') {
         setSessions(prev => prev.map(s => {
            if (s.id === currentSessionId) {
               return { ...s, messages: [...s.messages, { id: (Date.now() + 1).toString(), role: 'model', content: data.response }] };
            }
            return s;
         }));
      } else {
         setSessions(prev => prev.map(s => {
            if (s.id === currentSessionId) {
               return { ...s, messages: [...s.messages, { id: (Date.now() + 1).toString(), role: 'model', content: 'Sorry, I encountered an error: ' + (data.message || 'Unknown error') }] };
            }
            return s;
         }));
      }
    } catch (error) {
       setSessions(prev => prev.map(s => {
            if (s.id === currentSessionId) {
               return { ...s, messages: [...s.messages, { id: (Date.now() + 1).toString(), role: 'model', content: 'Network error. Could not connect to the AI server.' }] };
            }
            return s;
       }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditSubmit = (messageId: string) => {
    if (!editValue.trim() || isLoading) return;
    
    const msgIndex = messages.findIndex(m => m.id === messageId);
    if (msgIndex === -1) return;

    // Truncate messages up to the edited one
    const truncatedMessages = messages.slice(0, msgIndex);
    updateCurrentSession(truncatedMessages);
    
    const textToSend = editValue;
    setEditingMessageId(null);
    setEditValue('');
    
    // Resend as new message
    handleSendMessage(textToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>, messageId: string) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleEditSubmit(messageId);
    }
  };

  return (
    <>
      {/* Floating 3D Toy Mascot Action Button */}
      {!isOpen && (
        <div className="ai-mascot-fab-wrap">
          {!pillDismissed && (lowStockCount > 0 || todayBirthdaysCount > 0) ? (
            <div className="ai-mascot-alert-pill" role="status">
              <span
                onClick={() => setIsOpen(true)}
                style={{ cursor: 'pointer' }}
              >
                {lowStockCount > 0
                  ? `${lowStockCount} low stock!`
                  : `${todayBirthdaysCount} birthday${todayBirthdaysCount === 1 ? '' : 's'} today!`}
              </span>
              <button
                type="button"
                className="btn-ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  setPillDismissed(true);
                }}
                aria-label="Dismiss alert pill"
                style={{ width: '16px', height: '16px', minHeight: '16px', padding: 0, borderRadius: '9999px' }}
              >
                <X size={11} />
              </button>
            </div>
          ) : (
            <span className="ai-mascot-tooltip">Hi! Click to chat with CSC AI</span>
          )}
          <button
            ref={fabButtonRef}
            type="button"
            onClick={() => setIsOpen(true)}
            onMouseEnter={handleMascotMouseEnter}
            onMouseLeave={handleMascotMouseLeave}
            className={`ai-mascot-fab is-panda-pet chat-widget-fab ${geminiAiActive ? 'active' : 'inactive'}`}
            title={geminiAiActive ? 'Ask CSC AI Assistant' : 'AI Offline'}
            aria-label={geminiAiActive ? 'Ask CSC AI Assistant' : 'AI Offline'}
          >
            {geminiAiActive && <span className="ai-mascot-halo" aria-hidden="true" />}
            <AiMascotAvatar
              size={82}
              variant="character"
              reaction={mascotReaction}
              isHovered={isMascotHovered}
              lookOffset={lookOffset}
              animated={geminiAiActive}
              isOffline={!geminiAiActive}
            />
            <span
              className={`ai-mascot-status-dot ${geminiAiActive ? 'online' : 'offline'}`}
              aria-hidden="true"
            />
          </button>
        </div>
      )}

      {/* Chat Panel */}
      <div 
        className={`chat-widget-panel ${isOpen ? 'open' : ''}`}
        style={{
          position: 'fixed',
          bottom: '96px',
          right: isOpen ? '24px' : '-450px',
          width: '400px',
          height: '600px',
          maxHeight: '85vh',
          background: 'var(--bg-modal)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--border-glass)',
          borderRadius: '24px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 10000,
          transition: 'right 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
          overflow: 'hidden'
        }}
      >
        {/* History Sidebar */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: isSidebarOpen ? 0 : '-100%',
          width: '75%',
          height: '100%',
          background: 'var(--bg-card)',
          borderRight: '1px solid var(--border-glass)',
          zIndex: 20,
          transition: 'left 0.3s ease',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: isSidebarOpen ? '10px 0 30px rgba(0,0,0,0.3)' : 'none'
        }}>
          <div style={{ padding: '20px', borderBottom: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text-primary)' }}>Chat History</h3>
            <button onClick={() => setIsSidebarOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>
          <div style={{ padding: '16px' }}>
            <button 
              onClick={handleNewChat}
              style={{
                width: '100%',
                padding: '12px',
                background: 'linear-gradient(135deg, var(--primary), var(--primary-hover))',
                color: 'var(--btn-primary-text)',
                border: 'none',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              <Plus size={18} /> New Chat
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px' }}>
            {sessions.map(session => (
              <div 
                key={session.id}
                onClick={() => { setCurrentSessionId(session.id); setIsSidebarOpen(false); }}
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  background: session.id === currentSessionId ? 'rgba(6, 182, 212, 0.1)' : 'transparent',
                  border: session.id === currentSessionId ? '1px solid var(--border-glass)' : '1px solid transparent',
                  cursor: 'pointer',
                  marginBottom: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  transition: 'background 0.2s'
                }}
              >
                <MessageSquare size={16} color={session.id === currentSessionId ? 'var(--accent-cyan)' : 'var(--text-muted)'} />
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: '13px', color: session.id === currentSessionId ? 'var(--text-primary)' : 'var(--text-secondary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {session.title}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {new Date(session.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  onClick={(e) => handleDeleteSession(e, session.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '6px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'background 0.2s',
                    marginLeft: 'auto'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--border-glass)'; e.currentTarget.style.color = '#ef4444'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                  title="Delete Chat"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <div style={{ padding: '16px', borderTop: '1px solid var(--border-glass)' }}>
            <button 
              onClick={() => setConfirmState({ type: 'clear_all' })}
              style={{
                width: '100%',
                padding: '12px',
                background: 'transparent',
                color: '#ef4444',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <Trash2 size={16} /> Clear All History
            </button>
          </div>
        </div>

        {/* Header */}
        <div style={{
          padding: '20px',
          background: 'linear-gradient(135deg, var(--primary-muted), transparent)',
          borderBottom: '1px solid var(--border-glass)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button 
              onClick={() => setIsSidebarOpen(true)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex' }}
            >
              <Menu size={20} />
            </button>
            <div style={{ width: '42px', height: '42px', borderRadius: '13px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
              <AiMascotAvatar size={32} variant="head" animated={geminiAiActive} isOffline={!geminiAiActive} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', color: 'var(--text-primary)', fontWeight: '700' }}>AI Assistant</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 8px var(--primary-glow)', animation: 'pulse 2s infinite' }}></span>
                Online
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button 
              onClick={() => setIsOpen(false)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--border-glass)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              title="Minimize Chat"
            >
              <Minimize2 size={20} />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div style={{
          flex: 1,
          padding: '20px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          scrollbarWidth: 'thin',
          scrollbarColor: 'var(--border-glass) transparent'
        }}>
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              onMouseEnter={() => setHoveredMessageId(msg.id)}
              onMouseLeave={() => setHoveredMessageId(null)}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                position: 'relative'
              }}
            >
              {msg.role === 'model' && (
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: '4px' }}>
                  <AiMascotAvatar size={24} variant="head" animated={false} isOffline={!geminiAiActive} />
                </div>
              )}
              
              <div style={{
                background: msg.role === 'user' ? 'linear-gradient(135deg, var(--accent-cyan), #3b82f6)' : 'var(--bg-card)',
                color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                padding: '12px 16px',
                borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                border: msg.role === 'user' ? 'none' : '1px solid var(--border-glass)',
                fontSize: '14px',
                lineHeight: '1.5',
                boxShadow: msg.role === 'user' ? '0 4px 12px rgba(6, 182, 212, 0.3)' : 'none',
                whiteSpace: 'normal',
                overflowX: 'auto',
                width: editingMessageId === msg.id ? '100%' : 'auto'
              }}>
                {msg.role === 'user' ? (
                  editingMessageId === msg.id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '200px' }}>
                      <textarea
                        ref={editInputRef}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => handleEditKeyDown(e, msg.id)}
                        style={{
                          background: 'rgba(255,255,255,0.1)',
                          border: '1px solid rgba(255,255,255,0.2)',
                          color: 'white',
                          borderRadius: '8px',
                          padding: '8px',
                          minHeight: '60px',
                          resize: 'vertical',
                          fontFamily: 'inherit',
                          fontSize: '14px'
                        }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button onClick={() => setEditingMessageId(null)} style={{ background: 'transparent', color: 'white', border: 'none', cursor: 'pointer', fontSize: '12px' }}>Cancel</button>
                        <button onClick={() => handleEditSubmit(msg.id)} style={{ background: 'white', color: '#3b82f6', border: 'none', borderRadius: '4px', padding: '4px 12px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Update & Resend</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                  )
                ) : (
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    components={{
                      table: ChatTable,
                      th: ({node, ...props}) => <th style={{ borderBottom: '1px solid var(--border-glass)', padding: '10px 8px', textAlign: 'left', color: 'var(--primary)', backgroundColor: 'var(--primary-muted)', whiteSpace: 'nowrap' }} {...props} />,
                      td: ({node, ...props}) => <td style={{ borderBottom: '1px solid var(--border-glass)', padding: '10px 8px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }} {...props} />,
                      p: ({node, ...props}) => <p style={{ margin: '0 0 10px 0' }} {...props} />,
                      ul: ({node, ...props}) => <ul style={{ margin: '0 0 10px 20px', padding: 0 }} {...props} />,
                      ol: ({node, ...props}) => <ol style={{ margin: '0 0 10px 20px', padding: 0 }} {...props} />,
                      a: ({node, ...props}) => <a style={{ color: 'var(--primary)', textDecoration: 'underline' }} {...props} />
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                )}
              </div>

              {msg.role === 'user' && !editingMessageId && hoveredMessageId === msg.id && (
                <button
                  onClick={() => {
                    setEditValue(msg.content);
                    setEditingMessageId(msg.id);
                  }}
                  style={{
                    position: 'absolute',
                    left: '-32px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-glass)',
                    color: 'var(--text-secondary)',
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                  }}
                  title="Edit Message"
                >
                  <Edit2 size={12} />
                </button>
              )}

              {msg.role === 'user' && (
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--border-glass)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: '4px' }}>
                  <User size={18} color="var(--text-secondary)" />
                </div>
              )}
            </div>
          ))}
          
          {isLoading && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', alignSelf: 'flex-start', maxWidth: '85%' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
                <AiMascotAvatar size={24} variant="head" animated={true} />
              </div>
              <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '18px 18px 18px 4px', border: '1px solid var(--border-glass)', display: 'flex', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--text-muted)', animation: 'bounce 1.4s infinite ease-in-out both' }}></span>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--text-muted)', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '0.2s' }}></span>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--text-muted)', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '0.4s' }}></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {locationNotice && (
          <div style={{
            padding: '8px 16px',
            background: 'rgba(239, 68, 68, 0.1)',
            borderTop: '1px solid rgba(239, 68, 68, 0.25)',
            color: '#ef4444',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }}>
            <span>{locationNotice}</span>
            <button onClick={() => setLocationNotice(null)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '2px', display: 'flex' }}>
              <X size={14} />
            </button>
          </div>
        )}

        {/* Input Area */}
        <div style={{
          padding: '20px',
          borderTop: '1px solid var(--border-glass)',
          display: 'flex',
          gap: '12px',
          alignItems: 'center'
        }}>
          <button
            onClick={handleGetLocation}
            disabled={isLocating}
            title={userLocation ? `Location: ${userLocation}` : "Share Location"}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: userLocation ? 'rgba(16, 185, 129, 0.2)' : 'var(--border-glass)',
              border: 'none',
              color: userLocation ? '#10b981' : 'var(--text-muted)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              cursor: isLocating ? 'wait' : 'pointer',
              transition: 'all 0.2s',
              flexShrink: 0
            }}
          >
            <MapPin size={16} className={isLocating ? 'pulse-indicator' : ''} />
          </button>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask AI Assistant..."
            disabled={isLoading || !geminiAiActive}
            className="glass-input"
            style={{
              flex: 1,
              borderRadius: '24px',
              padding: '12px 20px',
              fontSize: '14px'
            }}
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={isLoading || !inputValue.trim() || !geminiAiActive}
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              background: inputValue.trim() ? 'linear-gradient(135deg, var(--primary), var(--primary-hover))' : 'var(--border-glass)',
              border: 'none',
              color: inputValue.trim() ? 'var(--btn-primary-text)' : 'var(--text-muted)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              cursor: inputValue.trim() && !isLoading && geminiAiActive ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s',
              boxShadow: inputValue.trim() ? '0 4px 12px var(--primary-glow)' : 'none'
            }}
          >
            <Send size={18} style={{ marginLeft: '2px' }} />
          </button>
        </div>
      </div>
      
      <ConfirmDialog
        isOpen={confirmState !== null}
        title={confirmState?.type === 'clear_all' ? 'Clear All Chat History' : 'Delete Chat Session'}
        message={
          confirmState?.type === 'clear_all'
            ? 'Are you sure you want to clear ALL chat history? This cannot be undone.'
            : 'Are you sure you want to delete this chat session?'
        }
        confirmLabel={confirmState?.type === 'clear_all' ? 'Clear All' : 'Delete'}
        variant="danger"
        onConfirm={executeConfirmAction}
        onCancel={() => setConfirmState(null)}
      />

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
      `}</style>
    </>
  );
};

export default ChatWidget;
