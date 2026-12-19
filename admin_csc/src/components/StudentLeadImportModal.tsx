import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload, Download, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { studentLeadService } from '../services/studentLeadService';
import { STUDENT_LEAD_CLASS_OPTIONS } from '../constants/studentLeadClasses';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface StudentLeadImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const StudentLeadImportModal: React.FC<StudentLeadImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      setResultMessage(null);
      setErrorMessage(null);
    }
  };

  const handleDownloadSample = () => {
    const csvContent =
      'Name,DOB,Gender,School Name,Standard,Section,Father Guardian Name,Father Guardian Mobile,Residential Address,Pincode,Student Mobile Number,Instagram ID\n' +
      'Karthik R,2008-05-15,Male,St. Xavier Hr Sec School,XE - 10th English,A,Ramesh Kumar,9840123456,"12, Anna Nagar, Chennai",600040,9876543210,@karthik_01\n' +
      'Priya S,2007-11-20,Female,Government Girls Hr Sec School,BE - Maths Bio - English,B,Suresh M,9840987654,"45, Gandhi Street, Madurai",625001,9876501234,@priya_s\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'school_leads_sample_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Please select a CSV file to upload');
      return;
    }

    try {
      setIsUploading(true);
      setErrorMessage(null);
      setResultMessage(null);

      const res = await studentLeadService.importCsv(selectedFile);
      setResultMessage(res.message);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to import CSV file');
    } finally {
      setIsUploading(false);
    }
  };

  return createPortal(
    <div 
      className="modal-overlay" 
      style={{ 
        position: 'fixed', 
        inset: 0, 
        width: '100%', 
        height: '100%', 
        zIndex: 3000, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        backdropFilter: 'blur(10px)', 
        backgroundColor: 'var(--bg-modal-overlay)' 
      }}
    >
      <div 
        className="glass-panel" 
        style={{ 
          width: '95%', 
          maxWidth: '560px', 
          padding: '24px', 
          borderRadius: '16px',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-lg)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'linear-gradient(135deg, #10b981, #34d399)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <Upload size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Bulk Import School Leads
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                Upload school database CSV to import hundreds of prospective students instantly.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="tab-button" style={{ padding: '6px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Sample Template Section */}
        <div 
          style={{ 
            padding: '12px 16px', 
            borderRadius: '10px', 
            background: 'rgba(56, 189, 248, 0.08)', 
            border: '1px solid rgba(56, 189, 248, 0.2)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            marginBottom: '20px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileText size={20} style={{ color: '#38bdf8' }} />
            <div>
              <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', display: 'block' }}>Sample CSV Template</span>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Download to match the expected format</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="tab-button"
            style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.3)' }}
          >
            <Download size={14} /> Download Sample
          </button>
        </div>

        {/* Supported Class Codes Tip for Auto Admit Card */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: 'var(--bg-main)',
            border: '1px solid var(--border-glass)',
            marginBottom: '16px',
            fontSize: '11.5px',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ fontWeight: 600, color: '#38bdf8', marginBottom: '4px' }}>
            Auto Admit Card Generation (Standard / Class Column):
          </div>
          <div style={{ lineHeight: 1.5 }}>
            Use class codes or full names (e.g. <code>XE</code> or <code>XE - 10th English</code>):{' '}
            {STUDENT_LEAD_CLASS_OPTIONS.map(o => o.code).join(', ')}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleUpload}>
          <div 
            style={{ 
              border: '2px dashed var(--border-glass)', 
              borderRadius: '12px', 
              padding: '30px 20px', 
              textAlign: 'center',
              backgroundColor: 'var(--bg-main)',
              cursor: 'pointer',
              marginBottom: '20px'
            }}
            onClick={() => document.getElementById('csv-upload-input')?.click()}
          >
            <Upload size={32} style={{ color: 'var(--text-muted)', marginBottom: '10px' }} />
            <p style={{ fontSize: '14px', color: 'var(--text-primary)', margin: '0 0 6px 0', fontWeight: 500 }}>
              {selectedFile ? selectedFile.name : 'Click to browse or drag and drop your CSV file'}
            </p>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Supports .csv files up to 10MB
            </span>
            <input
              id="csv-upload-input"
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>

          {errorMessage && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', marginBottom: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} /> {errorMessage}
            </div>
          )}

          {resultMessage && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', marginBottom: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={16} /> {resultMessage}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={onClose} disabled={isUploading} className="tab-button">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading || !selectedFile}
              className="tab-button active"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Upload size={16} />
              {isUploading ? 'Importing...' : 'Upload & Import'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default StudentLeadImportModal;
