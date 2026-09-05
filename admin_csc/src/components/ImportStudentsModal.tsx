import React, { useState } from 'react';
import { UploadCloud, X, Download, AlertCircle, CheckCircle2 } from 'lucide-react';


const API_URL = import.meta.env.VITE_API_URL ?? '/api';

interface ImportStudentsModalProps {
  onClose: () => void;
  onSuccess: () => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const ImportStudentsModal: React.FC<ImportStudentsModalProps> = ({ onClose, onSuccess, triggerToast }) => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.csv') || selectedFile.name.endsWith('.CSV')) {
        setFile(selectedFile);
        setError(null);
      } else {
        setFile(null);
        setError('Please select a valid CSV file.');
      }
    }
  };

  const downloadTemplate = () => {
    const csvContent = "NAME,MOB.NO,DOJ,COURSE,E.NO,fees,PAID,GENDER\nKRIISH H,9942437162,06.08.2026,AI FOUNDATION,2608O7610,5900,5000,MALE";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'students_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = async () => {
    if (!file) {
      setError('Please select a file first.');
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      // Create a specific fetch without JSON content-type since it's FormData
      const token = sessionStorage.getItem('csc_token');
      const response = await fetch(`${API_URL}/students/import-csv`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Import failed.');
      }

      triggerToast(data.message || 'Import successful', 'success');
      onSuccess();
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred during import.');
      triggerToast('Import failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)',
      display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
    }}>
      <div className="modal-content glass-panel" style={{ maxWidth: '600px', width: '100%', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UploadCloud size={24} color="var(--primary)" /> Import Students
          </h2>
          <button className="icon-btn" onClick={onClose} disabled={loading} style={{ background: 'rgba(255,255,255,0.05)' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ marginBottom: '24px', background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)', padding: '16px', borderRadius: '12px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertCircle size={16} /> Important Instructions
          </h4>
          <ul style={{ fontSize: '13px', color: 'var(--text-secondary)', marginLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li><strong>COURSE</strong> must match an existing package name in your system EXACTLY (e.g., AI FOUNDATION).</li>
            <li><strong>DOJ</strong> (Date of Joining) can be in DD.MM.YYYY or DD-MM-YYYY format.</li>
            <li><strong>E.NO</strong> (Enrollment No) will be assigned to the student. If left empty, a new one is auto-generated.</li>
            <li>Only <strong>CSV (.csv)</strong> files are supported. In Excel, go to File -{'>'} Save As -{'>'} CSV (Comma delimited).</li>
          </ul>
          <button 
            onClick={downloadTemplate}
            style={{ marginTop: '12px', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--primary)', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
          >
            <Download size={14} /> Download Template
          </button>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>Select CSV File</label>
          <div style={{ 
            border: '2px dashed var(--border-glass)', 
            borderRadius: '12px', 
            padding: '32px', 
            textAlign: 'center',
            background: file ? 'rgba(16, 185, 129, 0.05)' : 'rgba(0,0,0,0.2)',
            transition: 'all 0.2s',
            position: 'relative'
          }}>
            <input 
              type="file" 
              accept=".csv" 
              onChange={handleFileChange}
              disabled={loading}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} 
            />
            
            {file ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={32} color="var(--success)" />
                <span style={{ fontWeight: 600, color: 'var(--success)' }}>{file.name}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{(file.size / 1024).toFixed(2)} KB</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <UploadCloud size={32} color="var(--text-muted)" />
                <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Click to browse or drag and drop</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Supported format: CSV</span>
              </div>
            )}
          </div>
          {error && <div style={{ color: 'var(--accent-pink)', fontSize: '13px', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={14} /> {error}</div>}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '32px' }}>
          <button className="btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button 
            className="btn-primary" 
            onClick={handleImport} 
            disabled={!file || loading}
            style={{ minWidth: '120px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
          >
            {loading ? (
               <><div className="pulse-indicator" style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid white', borderTopColor: 'transparent', animation: 'spin 1s linear infinite' }}></div> Importing...</>
            ) : (
              <><UploadCloud size={18} /> Start Import</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportStudentsModal;
