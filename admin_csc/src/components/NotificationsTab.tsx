import React, { useState, useRef } from 'react';
import { 
  Send, 
  Users, 
  CheckCircle2, 
  Clock, 
  CalendarDays, 
  AlertTriangle,
  History,
  Activity
} from 'lucide-react';
import App3DIcon from './App3DIcon';
import EmptyState from './EmptyState';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';

const NotificationsTab: React.FC<{ triggerToast: (msg: string, type?: 'success'|'info') => void }> = ({ triggerToast }) => {
  const [target, setTarget] = useState('all_students');
  const [channels, setChannels] = useState({
    whatsapp: true,
    sms: false,
    email: false,
    push: true
  });
  const [message, setMessage] = useState('');
  
  const [autoTriggers, setAutoTriggers] = useState({
    birthday: true,
    fees: true,
    attendance: false
  });
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(tableCardRef, tableScrollRef);

  const variables = ['{Name}', '{BatchName}', '{PendingFees}', '{Date}'];

  const handleVariableClick = (variable: string) => {
    setMessage(prev => prev + variable);
  };

  const handleSend = () => {
    if (!message.trim()) {
      triggerToast('Message cannot be empty.', 'info');
      return;
    }
    
    const activeChannels = Object.entries(channels).filter(([_, isActive]) => isActive).map(([key]) => key);
    if (activeChannels.length === 0) {
      triggerToast('Please select at least one channel.', 'info');
      return;
    }
    
    triggerToast(`Broadcast launched successfully via ${activeChannels.join(', ')}!`, 'success');
    setMessage('');
  };

  const recentHistory = [
    { id: 1, title: 'Holiday Announcement', audience: 'All Students & Staff', date: 'Today, 10:00 AM', status: 'Delivered', channels: ['whatsapp', 'push'] },
    { id: 2, title: 'Fee Reminder - Due 5th', audience: 'Defaulters', date: 'Yesterday, 04:30 PM', status: 'Delivered', channels: ['sms', 'email'] },
    { id: 3, title: 'Maintenance Window', audience: 'All Staff', date: 'Mon, 08:00 AM', status: 'Delivered', channels: ['email'] }
  ];

  const getChannelIcon = (type: string, _active: boolean, size = 18) => {
    switch(type) {
      case 'whatsapp': return <App3DIcon name="whatsapp" size={size} />;
      case 'sms': return <App3DIcon name="phone" size={size} />;
      case 'email': return <App3DIcon name="mail" size={size} />;
      case 'push': return <App3DIcon name="bell" size={size} />;
      default: return <App3DIcon name="megaphone" size={size} />;
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="megaphone" size={28} />
            </span>
            <span className="text-gradient">Broadcast Center</span>
          </h2>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '15px' }}>
            Launch multi-channel alerts and configure automated system notifications.
          </p>
        </div>
      </div>

      <div className="responsive-main-side-grid">
        
        {/* Left Panel: Composer */}
        <div className="glass-panel" style={{ padding: '24px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -100, right: -100, width: 200, height: 200, background: 'var(--accent-purple)', filter: 'blur(100px)', opacity: 0.1, borderRadius: '50%' }}></div>
          
          <h3 style={{ fontSize: '18px', fontWeight: '700', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Send size={20} color="var(--accent-cyan)" /> Compose Broadcast
          </h3>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600' }}>Target Audience</label>
            <div style={{ position: 'relative' }}>
              <Users size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <select 
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="glass-input" 
                style={{ paddingLeft: '44px', width: '100%', cursor: 'pointer' }}
              >
                <option value="all_students">All Active Students</option>
                <option value="all_staff">All Staff Members</option>
                <option value="specific_batch">Specific Batches...</option>
                <option value="defaulters">Fee Defaulters</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px', fontWeight: '600' }}>Communication Channels</label>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {Object.entries(channels).map(([key, isActive]) => (
                <button
                  key={key}
                  onClick={() => setChannels(prev => ({ ...prev, [key]: !prev[key as keyof typeof channels] }))}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '10px 16px',
                    borderRadius: '12px',
                    border: `1px solid ${isActive ? 'var(--accent-cyan)' : 'var(--border-glass)'}`,
                    background: isActive ? 'rgba(6, 182, 212, 0.1)' : 'var(--bg-card)',
                    color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)',
                    fontWeight: isActive ? '600' : '400',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {getChannelIcon(key, isActive, 18)}
                  <span style={{ textTransform: 'capitalize' }}>{key}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}>Message Content</label>
              <span style={{ fontSize: '12px', color: message.length > 160 ? 'var(--danger)' : 'var(--text-muted)' }}>
                {message.length} / {channels.sms ? '160 (SMS limit)' : 'Unlimited'}
              </span>
            </div>
            
            <textarea 
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message here..."
              className="glass-input"
              style={{ width: '100%', minHeight: '120px', resize: 'vertical', padding: '16px' }}
            />
            
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
              {variables.map(v => (
                <button 
                  key={v}
                  onClick={() => handleVariableClick(v)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '20px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-glass)',
                    color: 'var(--text-secondary)',
                    fontSize: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-card-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <button 
            onClick={handleSend}
            style={{
              width: '100%',
              padding: '16px',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg, var(--accent-cyan), var(--primary))',
              color: 'white',
              fontSize: '16px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 8px 24px rgba(6, 182, 212, 0.25)',
              transition: 'transform 0.2s, box-shadow 0.2s'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 28px rgba(6, 182, 212, 0.4)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(6, 182, 212, 0.25)'; }}
          >
            <Send size={20} /> Launch Broadcast
          </button>
        </div>

        {/* Right Panel: Automated Triggers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '700', margin: '0', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
            <Activity size={20} color="var(--secondary)" /> Automated Triggers
          </h3>
          
          <div 
            className="glass-panel" 
            style={{ 
              padding: '20px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              background: autoTriggers.birthday ? 'rgba(16, 185, 129, 0.05)' : 'var(--bg-card)',
              border: autoTriggers.birthday ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid var(--border-glass)',
              transition: 'all 0.3s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <CalendarDays size={20} color="var(--success)" />
              </div>
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>Birthday Wishes</h4>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Auto-send personalized greetings at 9:00 AM.</p>
              </div>
            </div>
            
            {/* Custom Toggle Switch */}
            <div 
              onClick={() => setAutoTriggers(prev => ({ ...prev, birthday: !prev.birthday }))}
              style={{
                width: '44px', height: '24px', borderRadius: '12px', 
                background: autoTriggers.birthday ? 'var(--success)' : 'var(--border-glass-hover)',
                position: 'relative', cursor: 'pointer', transition: 'background 0.3s ease'
              }}
            >
              <div style={{
                width: '18px', height: '18px', borderRadius: '50%', background: 'var(--bg-main)',
                position: 'absolute', top: '3px', left: autoTriggers.birthday ? '23px' : '3px',
                transition: 'left 0.3s ease', boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }} />
            </div>
          </div>

          <div 
            className="glass-panel" 
            style={{ 
              padding: '20px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              background: autoTriggers.fees ? 'rgba(6, 182, 212, 0.05)' : 'var(--bg-card)',
              border: autoTriggers.fees ? '1px solid rgba(6, 182, 212, 0.2)' : '1px solid var(--border-glass)',
              transition: 'all 0.3s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(6, 182, 212, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <AlertTriangle size={20} color="var(--accent-cyan)" />
              </div>
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>Fee Reminders</h4>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Notify parents 3 days before due date.</p>
              </div>
            </div>
            
            <div 
              onClick={() => setAutoTriggers(prev => ({ ...prev, fees: !prev.fees }))}
              style={{
                width: '44px', height: '24px', borderRadius: '12px', 
                background: autoTriggers.fees ? 'var(--accent-cyan)' : 'var(--border-glass-hover)',
                position: 'relative', cursor: 'pointer', transition: 'background 0.3s ease'
              }}
            >
              <div style={{
                width: '18px', height: '18px', borderRadius: '50%', background: 'var(--bg-main)',
                position: 'absolute', top: '3px', left: autoTriggers.fees ? '23px' : '3px',
                transition: 'left 0.3s ease', boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }} />
            </div>
          </div>

          <div 
            className="glass-panel" 
            style={{ 
              padding: '20px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              background: autoTriggers.attendance ? 'rgba(245, 158, 11, 0.05)' : 'var(--bg-card)',
              border: autoTriggers.attendance ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid var(--border-glass)',
              transition: 'all 0.3s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.1)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Clock size={20} color="var(--warning)" />
              </div>
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>Absence Alerts</h4>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Send alert to parents if absent at 10:30 AM.</p>
              </div>
            </div>
            
            <div 
              onClick={() => setAutoTriggers(prev => ({ ...prev, attendance: !prev.attendance }))}
              style={{
                width: '44px', height: '24px', borderRadius: '12px', 
                background: autoTriggers.attendance ? 'var(--warning)' : 'var(--border-glass-hover)',
                position: 'relative', cursor: 'pointer', transition: 'background 0.3s ease'
              }}
            >
              <div style={{
                width: '18px', height: '18px', borderRadius: '50%', background: 'var(--bg-main)',
                position: 'absolute', top: '3px', left: autoTriggers.attendance ? '23px' : '3px',
                transition: 'left 0.3s ease', boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
              }} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Panel: Broadcast History */}
      <div ref={tableCardRef} className="glass-panel sticky-table-card">
        <div className="sticky-table-toolbar" style={{ padding: '16px 20px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={20} color="var(--text-secondary)" /> Recent Broadcasts
          </h3>
        </div>
        
        <div
          ref={tableScrollRef}
          className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
        >
          <table className="glass-table sticky-header-table">
            <thead>
              <tr className="sticky-col-header-row">
                <th>Message Title / Snippet</th>
                <th>Audience</th>
                <th>Sent At</th>
                <th>Channels</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentHistory.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 0 }}>
                    <EmptyState
                      icon="megaphone"
                      title="No Broadcasts Sent Yet"
                      description="Messages and automated broadcast alerts will appear here once sent."
                    />
                  </td>
                </tr>
              ) : (
                recentHistory.map((item, idx) => (
                <tr key={item.id} style={{ borderBottom: idx !== recentHistory.length - 1 ? '1px solid var(--border-glass)' : 'none', transition: 'background 0.2s', cursor: 'pointer' }} onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'} onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '16px', fontSize: '14px', color: 'var(--text-primary)', fontWeight: '500' }}>{item.title}</td>
                  <td style={{ padding: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>{item.audience}</td>
                  <td style={{ padding: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>{item.date}</td>
                  <td style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {item.channels.map(ch => (
                        <div key={ch} style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--bg-card)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                          {getChannelIcon(ch, true, 16)}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td style={{ padding: '16px' }}>
                    <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '12px', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                      <CheckCircle2 size={12} /> {item.status}
                    </span>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div
          className="sticky-table-footer"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 18px',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            Showing {recentHistory.length} broadcasts
          </span>
        </div>
      </div>
      
    </div>
  );
};

export default NotificationsTab;
