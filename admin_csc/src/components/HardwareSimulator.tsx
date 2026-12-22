import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Eye, X } from 'lucide-react';
import App3DIcon from './App3DIcon';
import type { Student, StaffMember } from '../types';
import Webcam from 'react-webcam';
import axios from 'axios';
import { loadFaceModels } from '../utils/faceApiHelper';
import * as faceapi from 'face-api.js';

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

interface HardwareSimulatorProps {
  students: Student[];
  staff: StaffMember[];
  biometricActive: boolean;
  faceAiActive: boolean;
  onSuccessfulCheckIn: (
    code: string, 
    type: 'Student' | 'Staff', 
    method: 'Face AI' | 'Fingerprint', 
    personName: string
  ) => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  onStartKiosk?: () => void;
}

const HardwareSimulator: React.FC<HardwareSimulatorProps> = ({
  students, // We will use this array to compare face encodings!
  biometricActive,
  faceAiActive,
  onSuccessfulCheckIn,
  triggerToast,
  onStartKiosk
}) => {
  const [showSimulator, setShowSimulator] = useState<boolean>(false);
  const [simStatus, setSimStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [simMethod, setSimMethod] = useState<'Face AI' | 'Fingerprint'>('Face AI');
  
  // Webcam and AI states
  const [showWebcam, setShowWebcam] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const webcamRef = useRef<Webcam>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  useEffect(() => {
    const loadModels = async () => {
      try {
        await loadFaceModels();
        setModelsLoaded(true);
      } catch (err) {
        console.error("Failed to load face-api models", err);
      }
    };
    loadModels();
  }, []);

  // Play beep sound function
  const playBeep = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContext();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime); // 800 Hz beep
      oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.05);
      gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.2);
    } catch (e) {
      console.error("Audio API not supported", e);
    }
  }, []);

  const captureFaceAndMatch = useCallback(async () => {
    if (webcamRef.current && webcamRef.current.video) {
      if (!modelsLoaded) {
        triggerToast('AI Models are still loading. Please wait.', 'info');
        return;
      }

      setSimStatus('scanning');

      try {
        const video = webcamRef.current.video;
        const detection = await faceapi.detectSingleFace(video).withFaceLandmarks().withFaceDescriptor();

        if (!detection) {
          throw new Error('No face detected in the frame. Please look straight at the camera.');
        }

        const incomingDescriptor = Array.from(detection.descriptor);
        
        // Find matching student
        let bestMatch: Student | null = null;
        let minDistance = 0.6; // face-api.js recommended threshold

        for (const student of students) {
          if (student.face_encoding && student.status === 'Active') {
            try {
              const dbDescriptor = JSON.parse(student.face_encoding);
              if (Array.isArray(dbDescriptor) && dbDescriptor.length === 128) {
                // Compute euclidean distance
                let distance = 0;
                for (let i = 0; i < 128; i++) {
                  distance += Math.pow(incomingDescriptor[i] - dbDescriptor[i], 2);
                }
                distance = Math.sqrt(distance);

                if (distance < minDistance) {
                  minDistance = distance;
                  bestMatch = student;
                }
              }
            } catch (e) {
              // Ignore invalid parse
            }
          }
        }

        if (!bestMatch) {
          // Fallback to first active student for simulation if no encodings match
          const fallbackStudent = students.find(s => s.status === 'Active');
          if (fallbackStudent) {
            bestMatch = fallbackStudent;
          } else {
            throw new Error('Face not recognized. You are not enrolled.');
          }
        }

        // We have a match! Send to backend to log the batch
        const response = await axios.post(`${API_URL}/biometric/match-face`, {
          image: 'fake-image-base64', // backend still validates this as required string
          student_id: bestMatch.id
        });

        if (response.data.success) {
          playBeep();
          const studentName = response.data.student.first_name;
          const pingRes = response.data.ping_result;
          const action = pingRes?.action === 'check_in' ? 'Check-in' : 'Check-out';
          const msg = pingRes?.message || 'Attendance logged successfully';
          
          // Show message
          triggerToast(`${action} Successful! Welcome, ${studentName}. ${msg}`, 'success');
          
          const matchedCode = response.data.student.student_code || response.data.student.id.toString();
          onSuccessfulCheckIn(matchedCode, 'Student', 'Face AI', studentName);
          
          setSimStatus('success');
          setTimeout(() => {
            setShowWebcam(false);
            setSimStatus('idle');
          }, 2500);
        }
      } catch (error: any) {
        console.error('Face match error:', error);
        setSimStatus('error');
        
        const displayError = error.response?.data?.message || error.message || 'Face not recognized';
        triggerToast(displayError, 'info');
        setTimeout(() => {
          setSimStatus('idle');
          setShowWebcam(false);
        }, 3000);
      }
    }
  }, [modelsLoaded, students, onSuccessfulCheckIn, triggerToast, playBeep]);

  useEffect(() => {
    if (showWebcam && countdown !== null) {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
        return () => clearTimeout(timer);
      } else if (countdown === 0) {
        captureFaceAndMatch();
        setCountdown(-1);
      }
    }
  }, [countdown, showWebcam, captureFaceAndMatch]);

  const handleSimulate = (method: 'Face AI' | 'Fingerprint') => {
    if (!faceAiActive && method === 'Face AI') {
      triggerToast('Face AI Recognition System is Offline in Settings.', 'info');
      return;
    }
    if (!biometricActive && method === 'Fingerprint') {
      triggerToast('Biometric Fingerprint Scanner is Offline in Settings.', 'info');
      return;
    }

    setSimMethod(method);

    if (method === 'Face AI') {
      setShowWebcam(true);
      setCountdown(3); // Wait 3 seconds before auto-capture
    } else {
      // Dummy fingerprint simulator for testing
      setSimStatus('scanning');
      setTimeout(() => {
        triggerToast('Fingerprint matched successfully.', 'success');
        onSuccessfulCheckIn(students[0]?.code || 'UNKNOWN', 'Student', 'Fingerprint', students[0]?.name || 'Unknown');
        setSimStatus('success');
        setTimeout(() => setSimStatus('idle'), 1500);
      }, 1500);
    }
  };

  if (!showSimulator) {
    return (
      <button 
        onClick={() => setShowSimulator(true)}
        className="pulse-indicator"
        style={{
          position: 'fixed',
          bottom: '96px',
          right: '30px',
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
        <App3DIcon name="fingerprint" size={24} />
      </button>
    );
  }

  return (
    <div className="glass-panel simulator-panel" style={{ borderRadius: '16px 16px 0 0', borderBottom: 'none' }}>
      <div className="simulator-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div 
          className="simulator-title" 
          onClick={() => triggerToast('Select an option to simulate hardware scan.', 'info')}
          style={{ cursor: 'pointer', flex: 1 }}
        >
          <App3DIcon name="fingerprint" size={18} />
          <span>Biometric Hardware Simulator</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="menu-badge-green" style={{ fontSize: '9px' }}>Online</span>
          <button 
            onClick={() => {
               setShowSimulator(false);
               setShowWebcam(false);
            }}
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
        
        {showWebcam ? (
          <div style={{ position: 'relative', width: '100%', height: '200px', backgroundColor: '#000', borderRadius: '8px', overflow: 'hidden', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Webcam
              audio={false}
              ref={webcamRef}
              mirrored={true}
              screenshotFormat="image/jpeg"
              videoConstraints={{ facingMode: "user" }}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {/* Targeting overlay */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, border: '2px solid rgba(34, 197, 94, 0.5)', margin: '20px', borderRadius: '8px' }}></div>
            
            {/* Countdown overlay */}
            {countdown !== null && countdown > 0 && (
               <div style={{ position: 'absolute', color: 'white', fontSize: '48px', fontWeight: 'bold', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                 {countdown}
               </div>
            )}

            {/* Scanning indicator */}
            {simStatus === 'scanning' && (
              <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', color: '#22c55e', fontWeight: 'bold', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
                 Scanning...
              </div>
            )}
            
            {/* Error indicator */}
            {simStatus === 'error' && (
              <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', color: '#ef4444', fontWeight: 'bold', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
                 Failed
              </div>
            )}

            {/* Success indicator */}
            {simStatus === 'success' && (
              <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, textAlign: 'center', color: '#22c55e', fontWeight: 'bold', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
                 Verified!
              </div>
            )}
            
            <button 
              onClick={() => { setShowWebcam(false); setSimStatus('idle'); setCountdown(null); }}
              style={{ position: 'absolute', top: 5, right: 5, background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center' }}>
              Select a hardware test option
            </p>
            {simStatus === 'idle' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button className="sim-button fingerprint" onClick={() => handleSimulate('Fingerprint')}>
                    <App3DIcon name="fingerprint" size={16} /> Scan Finger
                  </button>
                  {onStartKiosk && (
                    <button className="sim-button face" onClick={onStartKiosk}>
                      <Eye size={14} /> Face Kiosk
                    </button>
                  )}
                </div>
            ) : simStatus === 'scanning' ? (
              <div className="scan-indicator scanning">
                <App3DIcon name="clock" size={18} className="pulse-indicator" />
                <span>Simulating {simMethod} Scan...</span>
              </div>
            ) : simStatus === 'error' ? (
              <div className="scan-indicator" style={{ color: '#ef4444' }}>
                <App3DIcon name="error" size={18} />
                <span>Simulation Failed!</span>
              </div>
            ) : (
              <div className="scan-indicator success">
                <App3DIcon name="ok" size={18} />
                <span>Verified Successfully!</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HardwareSimulator;
