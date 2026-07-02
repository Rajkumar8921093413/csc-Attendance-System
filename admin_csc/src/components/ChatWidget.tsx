import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Bot, User, Minimize2, MapPin } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
}

interface ChatWidgetProps {
  theme: 'dark' | 'light';
  geminiAiActive: boolean;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ theme, geminiAiActive }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          role: 'model',
          content: 'Hello! I am your AI Assistant. How can I help you manage the institute today?'
        }
      ]);
    }
  }, [messages.length]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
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
      alert("Unable to retrieve your location. Please check browser permissions.");
      setIsLocating(false);
    });
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || !geminiAiActive || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage.content,
          location: userLocation,
          history: messages.map(m => ({ role: m.role, content: m.content }))
        })
      });

      const data = await response.json();

      if (response.ok && data.status === 'success') {
        const aiMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: data.response,
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        const errorMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: 'Sorry, I encountered an error: ' + (data.message || 'Unknown error'),
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: 'Network error. Could not connect to the AI server.',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className={`chat-widget-fab ${geminiAiActive ? 'active' : 'inactive'}`}
          style={{
            position: 'fixed',
            bottom: '96px',
            right: '24px',
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--secondary), #f43f5e)',
            border: 'none',
            color: 'white',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            cursor: geminiAiActive ? 'pointer' : 'not-allowed',
            boxShadow: '0 8px 32px rgba(236, 72, 153, 0.4)',
            zIndex: 9999,
            transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            transform: 'scale(1)',
            opacity: geminiAiActive ? 1 : 0.5
          }}
          onMouseEnter={(e) => { if (geminiAiActive) e.currentTarget.style.transform = 'scale(1.1)'; }}
          onMouseLeave={(e) => { if (geminiAiActive) e.currentTarget.style.transform = 'scale(1)'; }}
          title={geminiAiActive ? 'Open AI Assistant' : 'AI Offline'}
        >
          <Sparkles size={28} className={geminiAiActive ? 'pulse-indicator' : ''} />
        </button>
      )}

      {/* Chat Panel */}
      <div 
        className={`chat-widget-panel ${isOpen ? 'open' : ''}`}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: isOpen ? '20px' : '-450px',
          width: '400px',
          height: '600px',
          maxHeight: '85vh',
          background: theme === 'dark' ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.85)',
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
        {/* Header */}
        <div style={{
          padding: '20px',
          background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.1), transparent)',
          borderBottom: '1px solid var(--border-glass)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'linear-gradient(135deg, var(--secondary), #f43f5e)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'white' }}>
              <Sparkles size={20} />
            </div>
            <div>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', color: 'var(--text-primary)', fontWeight: '700' }}>AI Assistant</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--secondary)', boxShadow: '0 0 8px var(--secondary-glow)', animation: 'pulse 2s infinite' }}></span>
                Online
              </div>
            </div>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--border-glass)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <Minimize2 size={20} />
          </button>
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
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '85%'
              }}
            >
              {msg.role === 'model' && (
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(236, 72, 153, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: '4px' }}>
                  <Bot size={18} color="var(--secondary)" />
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
                whiteSpace: 'pre-wrap'
              }}>
                {msg.content}
              </div>

              {msg.role === 'user' && (
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--border-glass)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: '4px' }}>
                  <User size={18} color="var(--text-secondary)" />
                </div>
              )}
            </div>
          ))}
          
          {isLoading && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', alignSelf: 'flex-start', maxWidth: '85%' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(236, 72, 153, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
                <Bot size={18} color="var(--secondary)" />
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
            onClick={handleSendMessage}
            disabled={isLoading || !inputValue.trim() || !geminiAiActive}
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              background: inputValue.trim() ? 'linear-gradient(135deg, var(--secondary), #f43f5e)' : 'var(--border-glass)',
              border: 'none',
              color: inputValue.trim() ? 'white' : 'var(--text-muted)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              cursor: inputValue.trim() && !isLoading && geminiAiActive ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s',
              boxShadow: inputValue.trim() ? '0 4px 12px var(--secondary-glow)' : 'none'
            }}
          >
            <Send size={18} style={{ marginLeft: '2px' }} />
          </button>
        </div>
      </div>
      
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
