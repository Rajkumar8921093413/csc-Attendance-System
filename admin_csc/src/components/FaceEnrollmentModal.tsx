import React, { useState, useRef, useEffect } from 'react';
import { X, Camera, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';
import { loadFaceModels } from '../utils/faceApiHelper';
import axios from 'axios';
import { API_URL } from '../services/attendanceService';

interface FaceEnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: number;
  onSuccess: (faceEncoding: string) => void;
  triggerToast: (msg: string, type?: 'success' | 'info') => void;
}

const FaceEnrollmentModal: React.FC<FaceEnrollmentModalProps> = ({
  isOpen,
  onClose,
  studentId,
  onSuccess,
  triggerToast
}) => {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStatus('idle');
      setErrorMsg('');
      setProgress(0);
      loadFaceModels().then(() => setModelsLoaded(true)).catch(err => {
        console.error(err);
        triggerToast("Failed to load face AI models", 'info');
      });
    }
  }, [isOpen, triggerToast]);

  const enrollFaceDescriptor = async (descriptorArray: number[]) => {
    try {
      const faceEncoding = JSON.stringify(descriptorArray);
      const response = await axios.post(`${API_URL}/biometric/enroll`, {
        student_id: studentId,
        face_encoding: faceEncoding
      });

      if (response.data.success || response.status === 200) {
        setStatus('success');
        triggerToast("Face biometrics enrolled successfully!", 'success');
        
        // Clear canvas
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }

        setTimeout(() => {
          onSuccess(faceEncoding);
        }, 1500);
      } else {
        throw new Error(response.data.message || 'Failed to save face encoding');
      }
    } catch (err: any) {
      console.error(err);
      setStatus('error');
      setErrorMsg(err.message || 'An error occurred during enrollment');
      triggerToast(err.message || 'Face enrollment failed', 'info');
    }
  };

  useEffect(() => {
    let scanTimeout: any;
    let isMounted = true;

    if (status === 'scanning' && modelsLoaded) {
      let currentProgress = 0;
      let finalDescriptor: Float32Array | null = null;

      const performScan = async () => {
        if (!isMounted || !webcamRef.current || !webcamRef.current.video || !canvasRef.current) {
            if (isMounted && status === 'scanning' && modelsLoaded) {
                scanTimeout = setTimeout(performScan, 150);
            }
            return;
        }
        const video = webcamRef.current.video;
        const canvas = canvasRef.current;

        // Ensure canvas dimensions match video
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        try {
          const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
          const ctx = canvas.getContext('2d');
          
          if (detection) {
            const dims = faceapi.matchDimensions(canvas, video, true);
            const resizedDetection = faceapi.resizeResults(detection, dims);
            
            ctx?.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw box and landmarks
            faceapi.draw.drawDetections(canvas, resizedDetection);
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetection);

            // Increment progress
            currentProgress += 15; // Complete in about 7 successful frames
            if (currentProgress > 100) currentProgress = 100;
            setProgress(currentProgress);

            finalDescriptor = detection.descriptor;

            if (currentProgress === 100) {
               // Proceed to enrollment
               if (finalDescriptor) {
                 await enrollFaceDescriptor(Array.from(finalDescriptor));
               }
               return; // Do not schedule next scan
            }
          } else {
            // No face detected, clear canvas drawings
            ctx?.clearRect(0, 0, canvas.width, canvas.height);
          }
        } catch (err) {
          console.error("Scanning error", err);
        }

        if (isMounted && status === 'scanning' && modelsLoaded) {
            scanTimeout = setTimeout(performScan, 150);
        }
      };

      scanTimeout = setTimeout(performScan, 150);
    }

    return () => {
      isMounted = false;
      if (scanTimeout) clearTimeout(scanTimeout);
    };
  }, [status, modelsLoaded, studentId]);

  const startScanning = () => {
    if (!modelsLoaded) {
      triggerToast('Models are still loading...', 'info');
      return;
    }
    setStatus('scanning');
    setProgress(0);
    setErrorMsg('');
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(8px)',
      zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
    }}>
      <div className="glass-panel fade-in" style={{
        backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-glass)',
        borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        width: '100%', maxWidth: '500px', overflow: 'hidden', display: 'flex', flexDirection: 'column'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-glass)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Camera size={20} color="var(--primary)" />
            Enroll Face Biometrics
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', transition: 'color 0.2s' }} onMouseOver={(e) => e.currentTarget.style.color = '#fff'} onMouseOut={(e) => e.currentTarget.style.color = 'var(--text-muted)'}>
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '350px', position: 'relative' }}>
          {!modelsLoaded ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--text-muted)', gap: '12px' }}>
              <Loader2 size={32} className="animate-spin" color="var(--primary)" />
              <p>Loading AI Models...</p>
            </div>
          ) : status === 'success' ? (
             <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--success)', gap: '12px' }}>
              <CheckCircle2 size={64} />
              <p style={{ fontSize: '18px', fontWeight: '500', color: 'var(--text-primary)' }}>Enrollment Complete!</p>
            </div>
          ) : (
            <div style={{ width: '100%', borderRadius: '12px', overflow: 'hidden', border: '2px solid var(--border-glass)', position: 'relative', backgroundColor: '#000', aspectRatio: '4/3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Webcam
                ref={webcamRef}
                audio={false}
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: "user" }}
                style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }}
                mirrored={true}
              />
              {/* Canvas Overlay for Face Tracking */}
              <canvas
                ref={canvasRef}
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', transform: 'scaleX(-1)' }}
              />
              
              {/* Overlay Frame */}
              <div style={{ position: 'absolute', top: '24px', left: '24px', right: '24px', bottom: '24px', pointerEvents: 'none', border: '3px solid rgba(109, 40, 217, 0.3)', borderRadius: '12px', boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.7)' }}></div>

              {/* Scanning Progress */}
              {status === 'scanning' && (
                <div style={{ position: 'absolute', bottom: '16px', left: '32px', right: '32px', backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', borderRadius: '9999px', height: '24px', border: '1px solid rgba(255,255,255,0.2)', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
                  <div 
                    style={{ height: '100%', background: 'linear-gradient(to right, var(--primary), var(--accent-purple))', borderRadius: '9999px', transition: 'width 0.3s ease-out', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold', color: '#fff', width: `${Math.max(progress, 5)}%` }}
                  >
                    {progress > 10 ? `${Math.round(progress)}%` : ''}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border-glass)', backgroundColor: 'rgba(255,255,255,0.02)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {status === 'error' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-pink)', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '10px 14px', borderRadius: '8px', fontSize: '14px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <p style={{ margin: 0 }}>{errorMsg}</p>
            </div>
          )}
          
          <button
            onClick={startScanning}
            disabled={!modelsLoaded || status === 'scanning' || status === 'success'}
            className="btn-primary"
            style={{ width: '100%', padding: '14px', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: (!modelsLoaded || status === 'scanning' || status === 'success') ? 0.5 : 1 }}
          >
            {status === 'scanning' ? (
              <><Loader2 size={18} className="animate-spin" /> Scanning Face... ({progress}%)</>
            ) : status === 'success' ? (
              <><CheckCircle2 size={18} /> Enrolled</>
            ) : (
              <><Camera size={18} /> Capture & Enroll</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FaceEnrollmentModal;
