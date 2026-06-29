import React from 'react';
import type { User } from '../types';

interface ProfileTabProps {
  currentUser: User | null;
}

const ProfileTab: React.FC<ProfileTabProps> = ({ currentUser }) => {
  return (
    <div className="page-transition">
      <div className="page-title-section">
        <div>
          <h1 className="page-title">Personal Profile</h1>
          <p className="page-subtitle">Manage login details and system activity logs.</p>
        </div>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
        {/* Profile Card */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ 
            width: '80px', 
            height: '80px', 
            borderRadius: '20px', 
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: '#fff', 
            fontSize: '28px', 
            fontWeight: '800', 
            marginBottom: '16px', 
            border: '2px solid rgba(255,255,255,0.2)' 
          }}>
            {currentUser ? currentUser.name.split(' ').map(w => w[0]).join('') : 'U'}
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
            {currentUser ? currentUser.name : 'Guest User'}
          </h2>
          <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '24px' }}>
            {currentUser ? currentUser.role + ' Access' : 'No Access'}
          </span>

          <div style={{ 
            width: '100%', 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '12px', 
            fontSize: '12px', 
            borderTop: '1px solid var(--border-glass)', 
            paddingTop: '20px', 
            textAlign: 'left' 
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Email/Username:</span>
              <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{currentUser?.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Status:</span>
              <span style={{ color: 'var(--success)', fontWeight: '600' }}>Active</span>
            </div>
            {currentUser?.role === 'Staff' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Department:</span>
                  <span style={{ color: 'var(--text-secondary)' }}>Web Technologies</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Designation:</span>
                  <span style={{ color: 'var(--text-secondary)' }}>React Trainer</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Joining Date:</span>
                  <span style={{ color: 'var(--text-secondary)' }}>2022-03-15</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Activity Logs */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '16px' }}>Your Activity Logs</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="activity-row" style={{ padding: '10px 14px' }}>
              <div>
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>Successful Login</span>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>Authorized via username & password</div>
              </div>
              <div style={{ textAlign: 'right', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Just now</span>
                <div style={{ color: 'var(--text-muted)', fontSize: '9px' }}>IP: 127.0.0.1</div>
              </div>
            </div>
            <div className="activity-row" style={{ padding: '10px 14px' }}>
              <div>
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-primary)' }}>Dashboard Overview Loaded</span>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>Requested operational stats view</div>
              </div>
              <div style={{ textAlign: 'right', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>3 mins ago</span>
                <div style={{ color: 'var(--text-muted)', fontSize: '9px' }}>IP: 127.0.0.1</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileTab;
