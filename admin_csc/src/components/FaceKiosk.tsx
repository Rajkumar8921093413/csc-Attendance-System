import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, X, CheckCircle2, Loader2, UserX, UserCheck, Clock, ShieldAlert } from 'lucide-react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';
import { loadFaceModels } from '../utils/faceApiHelper';
import axios from 'axios';
import { API_URL } from '../services/attendanceService';
import type { Student, StaffMember } from '../types';

interface FaceKioskProps {
  students: Student[];
  staff: StaffMember[];
  onSuccessfulCheckIn: (
    code: string, 
    type: 'Student' | 'Staff', 
    method: 'Face AI' | 'Fingerprint', 
    personName: string
  ) => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  isOpen: boolean;
  onClose: () => void;
}

interface RecentScan {
  id: string;
  name: string;
  time: string;
  status: 'success' | 'error';
  message: string;
  type?: 'Student' | 'Staff' | 'Unknown';
}

const FaceKiosk: React.FC<FaceKioskProps> = ({
  onSuccessfulCheckIn,
  isOpen,
  onClose
}) => {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [enrolledStudents, setEnrolledStudents] = useState<Array<{ id: string; first_name?: string; name?: string; student_code?: string; parsedDescriptor?: any; [key: string]: any }>>([]);
  const [scanStatus, setScanStatus] = useState<'idle' | 'success' | 'error' | 'cooldown'>('idle');
  const [scanMessage, setScanMessage] = useState('Position your face in the camera');
  const [lastMatchedName, setLastMatchedName] = useState('');
  const [recentScans, setRecentScans] = useState<RecentScan[]>([]);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioContext();
    }
    return audioCtxRef.current;
  };

  // Play success beep
  const playSuccessBeep = useCallback(() => {
    try {
      const audioCtx = getAudioContext();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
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

  // Play error buzzer
  const playErrorBuzz = useCallback(() => {
    try {
      const audioCtx = getAudioContext();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
      
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
      gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.4);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.error("Audio API not supported", e);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      if (!modelsLoaded) {
        loadFaceModels().then(() => setModelsLoaded(true)).catch(e => console.error(e));
      }
      
      const fetchFaces = async () => {
        try {
          const res = await axios.get(`${API_URL}/biometric/faces`);
          const parsedData = res.data.map((student: { face_encoding?: string; [key: string]: unknown }) => {
            let parsedDescriptor = null;
            if (student.face_encoding) {
              try {
                parsedDescriptor = JSON.parse(student.face_encoding);
              } catch(error) {}
            }
            return { ...student, parsedDescriptor };
          });
          setEnrolledStudents(parsedData);
        } catch (err) {
          console.error("Failed to load enrolled faces", err);
        }
      };
      fetchFaces();
    }
  }, [isOpen, modelsLoaded]);

  // Handle Video Resize for Canvas Mapping
  const handleVideoResize = () => {
    if (webcamRef.current?.video && canvasRef.current) {
      const video = webcamRef.current.video;
      canvasRef.current.width = video.videoWidth;
      canvasRef.current.height = video.videoHeight;
    }
  };

  // Continuous scanning loop
  useEffect(() => {
    let scanTimeout: ReturnType<typeof setTimeout>;
    let isMounted = true;
    
    const performScan = async () => {
      if (!isMounted || !webcamRef.current || !webcamRef.current.video || scanStatus !== 'idle') {
        if (canvasRef.current && scanStatus !== 'success' && scanStatus !== 'error') {
            const ctx = canvasRef.current.getContext('2d');
            ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
        if (isMounted && isOpen && modelsLoaded && isScanning && scanStatus === 'idle') {
            scanTimeout = setTimeout(performScan, 200);
        }
        return;
      }
      
      try {
        const video = webcamRef.current.video;
        const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();

        if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                
                if (detection) {
                    const dims = faceapi.matchDimensions(canvasRef.current, video, true);
                    const resizedDetection = faceapi.resizeResults(detection, dims);
                    const { box } = resizedDetection.detection;

                    // Sci-Fi Target Corners
                    const cornerLength = Math.min(box.width, box.height) * 0.25;
                    ctx.strokeStyle = '#8b5cf6'; // Primary neon purple
                    ctx.lineWidth = 4;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.beginPath();
                    
                    // Top-Left
                    ctx.moveTo(box.x, box.y + cornerLength);
                    ctx.lineTo(box.x, box.y);
                    ctx.lineTo(box.x + cornerLength, box.y);
                    // Top-Right
                    ctx.moveTo(box.x + box.width - cornerLength, box.y);
                    ctx.lineTo(box.x + box.width, box.y);
                    ctx.lineTo(box.x + box.width, box.y + cornerLength);
                    // Bottom-Right
                    ctx.moveTo(box.x + box.width, box.y + box.height - cornerLength);
                    ctx.lineTo(box.x + box.width, box.y + box.height);
                    ctx.lineTo(box.x + box.width - cornerLength, box.y + box.height);
                    // Bottom-Left
                    ctx.moveTo(box.x + cornerLength, box.y + box.height);
                    ctx.lineTo(box.x, box.y + box.height);
                    ctx.lineTo(box.x, box.y + box.height - cornerLength);
                    
                    ctx.stroke();

                    // Subtle crosshair
                    ctx.lineWidth = 1;
                    ctx.strokeStyle = 'rgba(139, 92, 246, 0.3)';
                    ctx.beginPath();
                    ctx.moveTo(box.x + box.width/2, box.y + box.height/2 - 10);
                    ctx.lineTo(box.x + box.width/2, box.y + box.height/2 + 10);
                    ctx.moveTo(box.x + box.width/2 - 10, box.y + box.height/2);
                    ctx.lineTo(box.x + box.width/2 + 10, box.y + box.height/2);
                    ctx.stroke();
                }
            }
        }

        if (detection) {
          setScanMessage('Analyzing face...');
          const incomingDescriptor = Array.from(detection.descriptor);
          let bestMatch: { id: string; first_name?: string; name?: string; student_code?: string; [key: string]: any } | null = null;
          let minDistance = 0.55;

          for (const student of enrolledStudents) {
            if (student.parsedDescriptor) {
              try {
                const dbDescriptor = student.parsedDescriptor;
                if (Array.isArray(dbDescriptor) && dbDescriptor.length === 128) {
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
              } catch (error) {}
            }
          }

          if (bestMatch) {
            setScanStatus('success');
            const matchName = bestMatch.first_name || bestMatch.name || 'Student';
            setLastMatchedName(matchName);
            playSuccessBeep();
            
            if (canvasRef.current) {
                const ctx = canvasRef.current.getContext('2d');
                if (ctx) {
                    const dims = faceapi.matchDimensions(canvasRef.current, video, true);
                    const resizedDetection = faceapi.resizeResults(detection, dims);
                    const { box } = resizedDetection.detection;
                    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                    // Sci-Fi Target Corners for Success
                    const cornerLength = Math.min(box.width, box.height) * 0.25;
                    ctx.strokeStyle = '#10b981'; // Success neon green
                    ctx.lineWidth = 5;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.beginPath();
                    // Top-Left
                    ctx.moveTo(box.x, box.y + cornerLength);
                    ctx.lineTo(box.x, box.y);
                    ctx.lineTo(box.x + cornerLength, box.y);
                    // Top-Right
                    ctx.moveTo(box.x + box.width - cornerLength, box.y);
                    ctx.lineTo(box.x + box.width, box.y);
                    ctx.lineTo(box.x + box.width, box.y + cornerLength);
                    // Bottom-Right
                    ctx.moveTo(box.x + box.width, box.y + box.height - cornerLength);
                    ctx.lineTo(box.x + box.width, box.y + box.height);
                    ctx.lineTo(box.x + box.width - cornerLength, box.y + box.height);
                    // Bottom-Left
                    ctx.moveTo(box.x + cornerLength, box.y + box.height);
                    ctx.lineTo(box.x, box.y + box.height);
                    ctx.lineTo(box.x, box.y + box.height - cornerLength);
                    ctx.stroke();
                    
                    // Name Tag Un-mirrored
                    ctx.save();
                    ctx.translate(box.x + box.width/2, box.y - 30);
                    ctx.scale(-1, 1);
                    
                    ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
                    const textWidth = ctx.measureText(matchName).width;
                    ctx.beginPath();
                    ctx.roundRect(-textWidth/2 - 15, -18, textWidth + 30, 36, 8);
                    ctx.fill();
                    
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 20px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(matchName, 0, 0);
                    ctx.restore();
                }
            }

            try {
               const response = await axios.post(`${API_URL}/biometric/match-face`, {
                 image: 'face-kiosk-scan',
                 student_id: bestMatch.id
               });
               
               let displayMessage = 'Check-in recorded';
               let displayStatus: 'success' | 'error' = 'success';
               
               if (response.data.success) {
                 const pingResult = response.data.ping_result;
                 if (pingResult) {
                     if (pingResult.action === 'ignored') {
                         displayMessage = pingResult.message;
                         displayStatus = 'error';
                     } else if (pingResult.action === 'check_out') {
                         displayMessage = 'Check-out recorded';
                     } else {
                         displayMessage = 'Check-in recorded';
                     }
                 }
                 
                 setRecentScans(prev => [{
                   id: Date.now().toString(),
                   name: matchName,
                   time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                   status: displayStatus,
                   message: displayMessage,
                   type: 'Student' as const
                 }, ...prev].slice(0, 15));
                 
                 const matchedCode = response.data.student?.student_code || bestMatch.id.toString();
                 if (displayStatus !== 'error') {
                     onSuccessfulCheckIn(matchedCode, 'Student', 'Face AI', matchName);
                 }
               }
            } catch(error) {
                 setRecentScans(prev => [{
                   id: Date.now().toString(),
                   name: matchName,
                   time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                   status: 'error' as const,
                   message: 'Network error',
                   type: 'Student' as const
                 }, ...prev].slice(0, 15));
            }

            setTimeout(() => {
                setScanStatus('idle');
                setLastMatchedName('');
                setScanMessage('Position your face in the camera');
            }, 1500);
            
            // Do not schedule next scan until this timeout completes
            return;
            
          } else {
            setScanStatus('error');
            playErrorBuzz();
            
            if (canvasRef.current) {
                const ctx = canvasRef.current.getContext('2d');
                if (ctx) {
                    const dims = faceapi.matchDimensions(canvasRef.current, video, true);
                    const resizedDetection = faceapi.resizeResults(detection, dims);
                    const { box } = resizedDetection.detection;
                    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
                    // Sci-Fi Target Corners for Error
                    const cornerLength = Math.min(box.width, box.height) * 0.25;
                    ctx.strokeStyle = '#ef4444'; // Danger neon red
                    ctx.lineWidth = 5;
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                    ctx.beginPath();
                    ctx.moveTo(box.x, box.y + cornerLength);
                    ctx.lineTo(box.x, box.y);
                    ctx.lineTo(box.x + cornerLength, box.y);
                    ctx.moveTo(box.x + box.width - cornerLength, box.y);
                    ctx.lineTo(box.x + box.width, box.y);
                    ctx.lineTo(box.x + box.width, box.y + cornerLength);
                    ctx.moveTo(box.x + box.width, box.y + box.height - cornerLength);
                    ctx.lineTo(box.x + box.width, box.y + box.height);
                    ctx.lineTo(box.x + box.width - cornerLength, box.y + box.height);
                    ctx.moveTo(box.x + cornerLength, box.y + box.height);
                    ctx.lineTo(box.x, box.y + box.height);
                    ctx.lineTo(box.x, box.y + box.height - cornerLength);
                    ctx.stroke();
                    
                    // Unknown Tag Un-mirrored
                    ctx.save();
                    ctx.translate(box.x + box.width/2, box.y - 30);
                    ctx.scale(-1, 1);
                    
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
                    const textWidth = ctx.measureText("Unknown").width;
                    ctx.beginPath();
                    ctx.roundRect(-textWidth/2 - 15, -18, textWidth + 30, 36, 8);
                    ctx.fill();
                    
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 20px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText("Unknown", 0, 0);
                    ctx.restore();
                }
            }

            setRecentScans(prev => [{
              id: Date.now().toString(),
              name: 'Unknown Person',
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              status: 'error' as const,
              message: 'Face not recognized',
              type: 'Unknown' as const
            }, ...prev].slice(0, 15));

            setTimeout(() => {
                setScanStatus('idle');
                setScanMessage('Position your face in the camera');
            }, 1500);

            // Do not schedule next scan until timeout completes
            return;
          }
        } else {
          setScanMessage('Looking for a face...');
        }
      } catch (err) {
        console.error("Scan error", err);
      }

      // Schedule next scan ONLY after current one is fully processed
      if (isMounted && isOpen && modelsLoaded && isScanning && scanStatus === 'idle') {
          scanTimeout = setTimeout(performScan, 200);
      }
    };

    if (isOpen && modelsLoaded && isScanning && scanStatus === 'idle') {
      scanTimeout = setTimeout(performScan, 200); 
    }

    return () => {
        isMounted = false;
        clearTimeout(scanTimeout);
    };
  }, [isOpen, modelsLoaded, isScanning, scanStatus, enrolledStudents, onSuccessfulCheckIn, playSuccessBeep, playErrorBuzz]);

  if (!isOpen) return null;

  return (
    <div className="kiosk-wrapper" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 60%)' }}>
      
      {/* CSS Styles for Layout guarantee */}
      <style>{`
        .kiosk-wrapper {
          width: 100%;
          height: 100vh;
          background-color: var(--bg-main);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          font-family: var(--font-sans);
          position: relative;
        }
        .kiosk-bg-orb-1 {
          position: absolute; top: -10%; left: -10%; width: 40%; height: 40%; border-radius: 50%; opacity: 0.2; filter: blur(100px); pointer-events: none; background-color: var(--primary);
        }
        .kiosk-bg-orb-2 {
          position: absolute; bottom: -10%; right: -10%; width: 30%; height: 30%; border-radius: 50%; opacity: 0.1; filter: blur(80px); pointer-events: none; background-color: var(--accent-cyan);
        }
        .kiosk-header {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 32px;
          z-index: 20;
          border-bottom: 1px solid var(--border-glass);
          background: rgba(15, 23, 42, 0.4);
          backdrop-filter: blur(12px);
        }
        .kiosk-header-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .kiosk-main-grid {
          flex: 1;
          width: 100%;
          padding: 24px;
          display: grid;
          grid-template-columns: 320px 1fr 380px;
          gap: 24px;
          z-index: 10;
          overflow: hidden;
          max-width: 1920px;
          margin: 0 auto;
        }
        @media (max-width: 1200px) {
          .kiosk-main-grid { grid-template-columns: 280px 1fr 300px; gap: 16px; }
        }
        @media (max-width: 900px) {
          .kiosk-main-grid { grid-template-columns: 1fr; overflow-y: auto; }
        }
        .kiosk-column {
          display: flex;
          flex-direction: column;
          gap: 24px;
          overflow: hidden;
        }
        .kiosk-card-inner {
          display: flex;
          flex-direction: column;
          gap: 20px;
          padding: 24px;
          border: 1px solid var(--border-glass);
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        .kiosk-card-title {
          font-size: 14px;
          font-weight: bold;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 1px;
          border-bottom: 1px solid var(--border-glass);
          padding-bottom: 16px;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .kiosk-status-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: var(--bg-main);
          padding: 12px;
          border-radius: 12px;
          border: 1px solid var(--border-glass);
        }
        .kiosk-badge {
          font-size: 12px;
          font-weight: bold;
          padding: 4px 8px;
          border-radius: 6px;
          border: 1px solid;
        }
        .badge-success { background: rgba(16,185,129,0.1); border-color: var(--success); color: var(--success); box-shadow: 0 0 10px var(--success-glow); }
        .badge-warning { background: rgba(245,158,11,0.1); border-color: var(--warning); color: var(--warning); animation: pulse 2s infinite; }
        .kiosk-camera-card {
          padding: 12px;
          border-radius: 24px;
          box-shadow: 0 10px 50px -15px rgba(139,92,246,0.4);
          display: flex;
          flex-direction: column;
          position: relative;
          border: 1px solid var(--border-glass);
          overflow: hidden;
        }
        .kiosk-activity-header {
          padding: 24px;
          border-bottom: 1px solid var(--border-glass);
          background: rgba(255,255,255,0.02);
          display: flex;
          align-items: center;
          gap: 16px;
          position: relative;
          overflow: hidden;
        }
        .kiosk-activity-list {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: rgba(0,0,0,0.2);
        }
        .kiosk-activity-item {
          padding: 16px;
          border-radius: 16px;
          display: flex;
          align-items: flex-start;
          gap: 16px;
          transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
          border-left: 4px solid;
        }
        .activity-success { border-left-color: var(--success); background: rgba(16,185,129,0.03); }
        .activity-danger { border-left-color: var(--danger); background: rgba(239,68,68,0.03); }
        .animate-slide-in-right { animation: slideInRight 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateX(30px); }
        .animate-fade-in-down { animation: fadeInDown 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-scanner-line { animation: scanner 2.5s ease-in-out infinite alternate; }
        
        @keyframes slideInRight { to { opacity: 1; transform: translateX(0); } }
        @keyframes fadeInDown { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scanner { 0% { top: 5%; box-shadow: 0 0 20px var(--primary); } 100% { top: 95%; box-shadow: 0 0 20px var(--accent-cyan); background-color: var(--accent-cyan); } }
      `}</style>

      {/* Immersive Background Elements */}
      <div className="kiosk-bg-orb-1"></div>
      <div className="kiosk-bg-orb-2"></div>

      {/* Top Header Bar */}
      <div className="kiosk-header">
        <div className="kiosk-header-left animate-fade-in-down">
          <div className="pulse-indicator" style={{ padding: '8px', borderRadius: '12px', background: 'rgba(139,92,246,0.2)', border: '1px solid var(--primary)', boxShadow: '0 0 15px var(--primary)' }}>
             <Camera style={{ width: '24px', height: '24px', color: 'var(--primary)' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--text-primary)', margin: 0, lineHeight: 1.2 }}>Biometric Command Center</h1>
            <p style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '2px', margin: '4px 0 0 0' }}>Live Attendance Module</p>
          </div>
        </div>

        <button onClick={onClose} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', borderRadius: '12px' }}>
           <X style={{ width: '20px', height: '20px' }} /> Exit Kiosk
        </button>
      </div>

      {/* Main Grid Dashboard */}
      <div className="kiosk-main-grid">
        
        {/* Left Column: Data Cards */}
        <div className="kiosk-column">
           {/* Card 1: System Status */}
           <div className="glass-panel kiosk-card-inner" style={{ borderRadius: '24px' }}>
             <h3 className="kiosk-card-title">
               <ShieldAlert style={{ width: '16px', height: '16px', color: 'var(--primary)' }} /> Diagnostics Core
             </h3>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
               <div className="kiosk-status-row">
                 <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Neural Engines</span>
                 <span className={`kiosk-badge ${modelsLoaded ? 'badge-success' : 'badge-warning'}`}>
                   {modelsLoaded ? 'ONLINE' : 'BOOTING'}
                 </span>
               </div>
               <div className="kiosk-status-row">
                 <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Camera Feed</span>
                 <span className="kiosk-badge badge-success">ACTIVE</span>
               </div>
               <div className="kiosk-status-row">
                 <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Database Sync</span>
                 <span className="kiosk-badge badge-success">SECURE</span>
               </div>
             </div>
           </div>

           {/* Card 2: Date/Time */}
           <div className="glass-panel kiosk-card-inner" style={{ borderRadius: '24px', flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
             <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '160px', height: '160px', background: 'var(--primary)', opacity: 0.1, borderRadius: '50%', filter: 'blur(50px)' }}></div>
             <Clock style={{ width: '56px', height: '56px', color: 'var(--primary)', opacity: 0.9, marginBottom: '12px', filter: 'drop-shadow(0 0 15px var(--primary))' }} />
             <div style={{ textAlign: 'center', zIndex: 10 }}>
               <div style={{ fontSize: '48px', fontWeight: '900', color: 'var(--text-primary)', letterSpacing: '-1px', textShadow: '0 4px 10px rgba(0,0,0,0.3)' }}>
                 {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
               </div>
               <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '2px', marginTop: '8px', background: 'var(--bg-main)', padding: '6px 16px', borderRadius: '30px', border: '1px solid var(--primary)', display: 'inline-block' }}>
                 {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
               </div>
             </div>
           </div>
        </div>

        {/* Center Column: AI Scanner Card */}
        <div className="glass-panel kiosk-camera-card">
          {!modelsLoaded ? (
            <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '24px', background: 'rgba(0,0,0,0.5)', borderRadius: '22px' }}>
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', inset: 0, border: '4px solid var(--primary)', borderTopColor: 'transparent', borderRadius: '50%' }} className="animate-spin"></div>
                <Loader2 style={{ width: '80px', height: '80px', opacity: 0 }} />
                <Camera style={{ width: '40px', height: '40px', color: 'var(--primary)', position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
              </div>
              <p style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--text-primary)', textAlign: 'center' }}>Loading AI Models...<br/><span style={{ fontSize: '16px', fontWeight: '500', opacity: 0.7, color: 'var(--text-muted)' }}>Please stand by</span></p>
            </div>
          ) : (
            <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '20px', overflow: 'hidden', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: scanStatus === 'success' ? 'scale(1.02)' : 'scale(1)', transition: 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}>
              
              {/* Status Overlays */}
              <div style={{ position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none', transition: 'all 0.5s ease', background: scanStatus === 'success' ? 'var(--success-glow)' : scanStatus === 'error' ? 'var(--danger-glow)' : 'transparent', mixBlendMode: 'screen' }} />

              <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  videoConstraints={{ facingMode: "user" }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} 
                  onLoadedData={handleVideoResize}
                  onUserMedia={() => setIsScanning(true)}
                />
                <canvas 
                  ref={canvasRef} 
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', transform: 'scaleX(-1)' }}
                />
              </div>
              
              {/* Scanning Laser Line */}
              {scanStatus === 'idle' && (
                 <div className="animate-scanner-line" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '3px', background: 'var(--primary)', boxShadow: '0 0 20px var(--primary)', zIndex: 20, pointerEvents: 'none', opacity: 0.8 }}></div>
              )}

              {/* Dynamic Status Badge */}
              <div style={{ 
                  position: 'absolute', bottom: '32px', padding: '16px 32px', borderRadius: '50px', backdropFilter: 'blur(16px)', fontSize: '20px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '16px', border: '2px solid', boxShadow: '0 20px 40px rgba(0,0,0,0.5)', transition: 'all 0.5s ease', zIndex: 20,
                  ...(scanStatus === 'success' ? { background: 'rgba(16,185,129,0.3)', borderColor: 'var(--success)', color: 'var(--success)', boxShadow: '0 0 40px var(--success-glow)', transform: 'scale(1.1)' } :
                      scanStatus === 'error' ? { background: 'rgba(239,68,68,0.3)', borderColor: 'var(--danger)', color: 'var(--danger)', boxShadow: '0 0 40px var(--danger-glow)', transform: 'scale(1.1)' } :
                      { background: 'rgba(15,23,42,0.8)', borderColor: 'var(--border-glass)', color: 'var(--text-primary)', transform: 'scale(1)' })
              }}>
                {scanStatus === 'idle' && (
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div className="animate-ping" style={{ position: 'absolute', width: '100%', height: '100%', border: '2px solid var(--primary)', borderRadius: '50%', opacity: 0.6 }}></div>
                    <Loader2 className="animate-spin" style={{ width: '24px', height: '24px', color: 'var(--primary)' }} />
                  </div>
                )}
                {scanStatus === 'success' && <CheckCircle2 style={{ width: '32px', height: '32px', filter: 'drop-shadow(0 0 10px var(--success))' }} />}
                {scanStatus === 'error' && <ShieldAlert style={{ width: '32px', height: '32px', filter: 'drop-shadow(0 0 10px var(--danger))' }} />}
                
                <span style={{ textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                  {scanStatus === 'success' ? `Access Granted, ${lastMatchedName}` : 
                   scanStatus === 'error' ? 'Unrecognized Face' : 
                   scanMessage}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Activity Card */}
        <div className="glass-panel" style={{ borderRadius: '24px', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border-glass)' }}>
          <div className="kiosk-activity-header">
             <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'var(--accent-cyan)', opacity: 0.2, filter: 'blur(30px)', borderRadius: '50%' }}></div>
             <div style={{ padding: '12px', background: 'var(--bg-main)', borderRadius: '12px', boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)', border: '1px solid var(--border-glass)', flexShrink: 0 }}>
               <Clock style={{ width: '24px', height: '24px', color: 'var(--accent-cyan)' }} /> 
             </div>
             <div>
               <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-primary)', margin: 0, lineHeight: 1.2 }}>Live Log</h2>
               <p style={{ fontSize: '11px', color: 'var(--accent-cyan)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '2px', margin: '4px 0 0 0' }}>Real-time Feed</p>
             </div>
          </div>
          
          <div className="kiosk-activity-list custom-scrollbar">
            {recentScans.length === 0 ? (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '16px', opacity: 0.5, padding: '24px', textAlign: 'center' }}>
                 <UserCheck style={{ width: '64px', height: '64px', color: 'var(--border-glass-hover)' }} />
                 <p style={{ fontWeight: '600', fontSize: '14px', margin: 0 }}>System armed.<br/>Awaiting facial recognition streams...</p>
              </div>
            ) : (
              recentScans.map((scan, i) => (
                <div 
                  key={scan.id} 
                  className={`kiosk-activity-item animate-slide-in-right glass-panel ${scan.status === 'success' ? 'activity-success' : 'activity-danger'}`}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div style={{ padding: '12px', borderRadius: '12px', flexShrink: 0, boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.2)', ...(scan.status === 'success' ? { background: 'rgba(16,185,129,0.1)', color: 'var(--success)', border: '1px solid var(--success-glow)' } : { background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', border: '1px solid var(--danger-glow)' }) }}>
                    {scan.status === 'success' ? <UserCheck style={{ width: '20px', height: '20px' }} /> : <UserX style={{ width: '20px', height: '20px' }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', gap: '8px' }}>
                      <h4 style={{ fontWeight: 'bold', fontSize: '15px', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: scan.status === 'success' ? 'var(--text-primary)' : 'var(--danger)' }}>
                        {scan.name}
                      </h4>
                      <span style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)', background: 'var(--bg-main)', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-glass)', flexShrink: 0, boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.2)' }}>
                        {scan.time}
                      </span>
                    </div>
                    <p style={{ fontSize: '13px', fontWeight: '600', margin: 0, color: scan.status === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                      {scan.message}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default FaceKiosk;
