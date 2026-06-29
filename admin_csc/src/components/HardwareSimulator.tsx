import React, { useState } from 'react';
import { Fingerprint, Eye, X, Clock, CheckCircle2 } from 'lucide-react';
import type { Student, StaffMember } from '../types';

interface HardwareSimulatorProps {
  students: Student[];
  staff: StaffMember[];
  biometricActive: boolean;
  faceAiActive: boolean;
  alreadyCheckedInCodes: string[];
  onSuccessfulCheckIn: (
    code: string, 
    type: 'Student' | 'Staff', 
    method: 'Face AI' | 'Fingerprint', 
    personName: string
  ) => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const HardwareSimulator: React.FC<HardwareSimulatorProps> = ({
  students,
  staff,
  biometricActive,
  faceAiActive,
  alreadyCheckedInCodes,
  onSuccessfulCheckIn,
  triggerToast
}) => {
  const [showSimulator, setShowSimulator] = useState<boolean>(true);
  const [simType, setSimType] = useState<'Student' | 'Staff'>('Student');
  const [selectedSimPerson, setSelectedSimPerson] = useState<string>(() => {
    return students[0]?.code || '';
  });
  const [simStatus, setSimStatus] = useState<'idle' | 'scanning' | 'success'>('idle');
  const [simMethod, setSimMethod] = useState<'Face AI' | 'Fingerprint'>('Face AI');

  const handleSimTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as 'Student' | 'Staff';
    setSimType(val);
    if (val === 'Student') {
      setSelectedSimPerson(students[0]?.code || '');
    } else {
      setSelectedSimPerson(staff[0]?.code || '');
    }
  };

  const handleSimulate = (method: 'Face AI' | 'Fingerprint') => {
    if (!faceAiActive && method === 'Face AI') {
      triggerToast('Face AI Recognition System is Offline in Settings.', 'info');
      return;
    }
    if (!biometricActive && method === 'Fingerprint') {
      triggerToast('Biometric Fingerprint Scanner is Offline in Settings.', 'info');
      return;
    }

    // Check if already checked in today
    const code = selectedSimPerson;
    const alreadyCheckedIn = alreadyCheckedInCodes.includes(code);

    if (alreadyCheckedIn) {
      triggerToast(`${selectedSimPerson} is already checked in for today!`, 'info');
      return;
    }

    setSimMethod(method);
    setSimStatus('scanning');

    // Simulate scanning network latency (1.5 seconds)
    setTimeout(() => {
      let name = '';
      if (simType === 'Student') {
        const found = students.find(s => s.code === code);
        name = found ? found.name : 'Unknown Student';
      } else {
        const found = staff.find(st => st.code === code);
        name = found ? found.name : 'Unknown Staff';
      }

      onSuccessfulCheckIn(code, simType, method, name);
      setSimStatus('success');

      // Reset simulator panel after success feedback
      setTimeout(() => {
        setSimStatus('idle');
      }, 1500);

    }, 1500);
  };

  if (!showSimulator) {
    return (
      <button 
        onClick={() => setShowSimulator(true)}
        className="pulse-indicator"
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
          border: '1px solid rgba(255,255,255,0.2)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 8px 24px rgba(139, 92, 246, 0.4)',
          zIndex: 1000,
          transition: 'all 0.3s ease'
        }}
        title="Open Biometric Simulator"
      >
        <Fingerprint size={20} />
      </button>
    );
  }

  return (
    <div className="glass-panel simulator-panel" style={{ borderRadius: '16px 16px 0 0', borderBottom: 'none' }}>
      <div className="simulator-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div 
          className="simulator-title" 
          onClick={() => triggerToast('Select person and click Scan to simulate check-in.', 'info')}
          style={{ cursor: 'pointer', flex: 1 }}
        >
          <Fingerprint size={16} />
          <span>Biometric Hardware Simulator</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="menu-badge-green" style={{ fontSize: '9px' }}>Online</span>
          <button 
            onClick={() => setShowSimulator(false)}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'inherit', 
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
              alignItems: 'center',
              opacity: 0.8
            }}
            title="Minimize Simulator"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="simulator-body">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label className="simulator-label">Simulate For</label>
          <select className="simulator-select" onChange={handleSimTypeChange} value={simType}>
            <option value="Student">Student (Check-In)</option>
            <option value="Staff">Trainer / Staff</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label className="simulator-label">Select Person</label>
          <select className="simulator-select" value={selectedSimPerson} onChange={(e) => setSelectedSimPerson(e.target.value)}>
            {simType === 'Student' ? (
              students.map(s => <option key={s.id} value={s.code}>{s.name} ({s.code})</option>)
            ) : (
              staff.map(st => <option key={st.id} value={st.code}>{st.name} ({st.code})</option>)
            )}
          </select>
        </div>

        {simStatus === 'idle' ? (
          <div className="simulator-btn-grid">
            <button className="sim-button fingerprint" onClick={() => handleSimulate('Fingerprint')}>
              <Fingerprint size={14} /> Scan Finger
            </button>
            <button className="sim-button face" onClick={() => handleSimulate('Face AI')}>
              <Eye size={14} /> Verify Face
            </button>
          </div>
        ) : simStatus === 'scanning' ? (
          <div className="scan-indicator scanning">
            <Clock size={16} className="pulse-indicator" />
            <span>Simulating {simMethod} Scan...</span>
          </div>
        ) : (
          <div className="scan-indicator success">
            <CheckCircle2 size={16} />
            <span>Verified Successfully!</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default HardwareSimulator;
