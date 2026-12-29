import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Webcam from 'react-webcam';
import { Camera, Upload, RotateCcw, Check, X, FlipHorizontal2, AlertCircle } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { studentService } from '../services/studentService';
import AppLoader from './AppLoader';
import App3DIcon from './App3DIcon';

interface StudentPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId?: string | number;
  studentName?: string;
  onPhotoUpdated?: (res: { photo: string; photo_url: string }) => void;
  onSelectFile?: (file: File) => void;
  triggerToast?: (message: string, type?: 'success' | 'info' | 'warning') => void;
  initialMode?: 'webcam' | 'upload';
}

const StudentPhotoModal: React.FC<StudentPhotoModalProps> = ({
  isOpen,
  onClose,
  studentId,
  studentName,
  onPhotoUpdated,
  onSelectFile,
  triggerToast,
  initialMode = 'webcam',
}) => {
  const [mode, setMode] = useState<'webcam' | 'upload'>(initialMode);
  const [isMirrored, setIsMirrored] = useState(true);
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const webcamRef = useRef<Webcam | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEscapeKey(isOpen && !saving, onClose);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setCapturedDataUrl(null);
      setCameraError(null);
      setSelectedFile(null);
      setUploadPreviewUrl(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!selectedFile) {
      setUploadPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setUploadPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleCapture = useCallback(() => {
    const shot = webcamRef.current?.getScreenshot();
    if (!shot) {
      triggerToast?.('Unable to capture frame from webcam. Please check camera access.', 'warning');
      return;
    }
    setCapturedDataUrl(shot);
  }, [triggerToast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      triggerToast?.('Please choose a valid image file (JPG, PNG, WebP).', 'warning');
      return;
    }
    setSelectedFile(file);
  };

  const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], filename, { type: blob.type || 'image/jpeg' });
  };

  const handleSave = async () => {
    if (mode === 'webcam' && !capturedDataUrl) {
      triggerToast?.('Please capture a photo first.', 'info');
      return;
    }
    if (mode === 'upload' && !selectedFile) {
      triggerToast?.('Please select an image file first.', 'info');
      return;
    }

    // Form-picker mode (Add/Edit Student form)
    if (onSelectFile && !studentId) {
      try {
        setSaving(true);
        if (mode === 'webcam' && capturedDataUrl) {
          const file = await dataUrlToFile(capturedDataUrl, `webcam_${Date.now()}.jpg`);
          onSelectFile(file);
        } else if (mode === 'upload' && selectedFile) {
          onSelectFile(selectedFile);
        }
        onClose();
      } finally {
        setSaving(false);
      }
      return;
    }

    // Direct API update mode (StudentProfilePage)
    if (!studentId) return;
    try {
      setSaving(true);
      const res = await studentService.updateStudentPhoto(studentId, {
        file: mode === 'upload' ? selectedFile || undefined : undefined,
        dataUrl: mode === 'webcam' ? capturedDataUrl || undefined : undefined,
      });
      triggerToast?.('Student photo updated successfully.', 'success');
      onPhotoUpdated?.({ photo: res.photo, photo_url: res.photo_url });
      onClose();
    } catch (err: any) {
      triggerToast?.(err?.message || 'Failed to update student photo.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const canSave = (mode === 'webcam' && Boolean(capturedDataUrl)) || (mode === 'upload' && Boolean(selectedFile));

  return createPortal(
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!saving) onClose();
      }}
      style={{ zIndex: 3500, backgroundColor: 'var(--bg-modal-overlay)' }}
    >
      <div
        className="glass-panel modern-modal-shell"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '540px', maxWidth: '95vw' }}
      >
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <App3DIcon name="user-male-circle" size={22} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Update Student Photo
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                {studentName ? `Student: ${studentName}` : 'Capture from live webcam or upload a photo'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close photo modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Mode Switcher */}
          <div className="pos-segmented-bar" style={{ position: 'static', alignSelf: 'flex-start' }}>
            <button
              type="button"
              className={`pos-segmented-btn${mode === 'webcam' ? ' active' : ''}`}
              onClick={() => {
                setMode('webcam');
                setCameraError(null);
              }}
            >
              <Camera size={15} />
              <span>Capture via Webcam</span>
            </button>
            <button
              type="button"
              className={`pos-segmented-btn${mode === 'upload' ? ' active' : ''}`}
              onClick={() => setMode('upload')}
            >
              <Upload size={15} />
              <span>Upload Image</span>
            </button>
          </div>

          {mode === 'webcam' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '4 / 3',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  background: '#090d16',
                  border: '1px solid var(--border-glass)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {cameraError ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#e2e8f0', maxWidth: '340px' }}>
                    <AlertCircle size={32} style={{ color: 'var(--warning)', marginBottom: '10px' }} />
                    <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '6px' }}>
                      Webcam Unavailable
                    </div>
                    <div style={{ fontSize: '12.5px', color: '#cbd5e1', marginBottom: '14px' }}>
                      {cameraError}
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setMode('upload')}
                    >
                      <Upload size={14} /> Switch to Image Upload
                    </button>
                  </div>
                ) : capturedDataUrl ? (
                  <img
                    src={capturedDataUrl}
                    alt="Captured webcam snapshot"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    screenshotQuality={0.92}
                    mirrored={isMirrored}
                    videoConstraints={{ facingMode: 'user', width: 640, height: 480 }}
                    onUserMediaError={(err) => {
                      const msg =
                        typeof err === 'string'
                          ? err
                          : err?.message || 'Camera permission denied or no webcam detected.';
                      setCameraError(msg);
                    }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
              </div>

              {!cameraError && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                  {!capturedDataUrl ? (
                    <>
                      <button
                        type="button"
                        className="glass-btn"
                        onClick={() => setIsMirrored((m) => !m)}
                      >
                        <FlipHorizontal2 size={15} />
                        <span>Mirror: {isMirrored ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={handleCapture}
                      >
                        <Camera size={15} />
                        <span>Capture Photo</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="glass-btn"
                        onClick={() => setCapturedDataUrl(null)}
                      >
                        <RotateCcw size={15} />
                        <span>Retake</span>
                      </button>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Check size={15} /> Ready to save
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  padding: '28px 20px',
                  borderRadius: '14px',
                  border: '2px dashed var(--border-glass)',
                  background: 'var(--bg-main)',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                {uploadPreviewUrl ? (
                  <img
                    src={uploadPreviewUrl}
                    alt="Selected preview"
                    style={{
                      width: '150px',
                      height: '150px',
                      borderRadius: '18px',
                      objectFit: 'cover',
                      border: '2px solid var(--primary)',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '16px',
                      background: 'var(--primary-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--primary)',
                    }}
                  >
                    <Upload size={26} />
                  </div>
                )}
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
                    {selectedFile ? selectedFile.name : 'Click to choose student photo'}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                    Supports JPG, PNG, WebP up to 5 MB
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modern-modal-footer">
          <button type="button" className="glass-btn" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleSave} disabled={!canSave || saving}>
            {saving && <AppLoader variant="button" />}
            <Check size={15} />
            <span>{saving ? 'Saving...' : onSelectFile && !studentId ? 'Use This Photo' : 'Save Photo'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default StudentPhotoModal;
