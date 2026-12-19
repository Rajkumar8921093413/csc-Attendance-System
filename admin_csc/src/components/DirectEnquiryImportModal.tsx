import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload, Download, FileSpreadsheet, CheckCircle, AlertTriangle } from 'lucide-react';
import {
  downloadDirectEnquirySampleExcel,
  importBulkDirectEnquiries,
  parseSpreadsheetFile,
} from '../services/directEnquiryService';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface DirectEnquiryImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg: string) => void;
  triggerToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

const DirectEnquiryImportModal: React.FC<DirectEnquiryImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  triggerToast,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<Record<string, any>[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<{
    imported_count: number;
    skipped_count: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const rows = await parseSpreadsheetFile(file);
      if (rows.length === 0) {
        triggerToast('No readable data rows found in the selected file.', 'error');
        return;
      }
      setSelectedFile(file);
      setParsedRows(rows);
      setResult(null);
    } catch (err: any) {
      triggerToast(err.message || 'Could not parse the uploaded Excel/CSV file.', 'error');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || parsedRows.length === 0) {
      triggerToast('Please choose an Excel (.xlsx/.xls) or CSV file first.', 'error');
      return;
    }

    setIsImporting(true);
    try {
      const res = await importBulkDirectEnquiries(parsedRows);
      setResult({
        imported_count: res.imported_count,
        skipped_count: res.skipped_count,
        errors: res.errors || [],
      });
      if (res.imported_count > 0) {
        onSuccess(res.message);
      }
    } catch (err: any) {
      triggerToast(err.message || 'Bulk import failed.', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setParsedRows([]);
    setResult(null);
    onClose();
  };

  return createPortal(
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 3000,
        padding: '16px',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '620px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '24px',
          position: 'relative',
          borderRadius: '16px',
          background: 'var(--bg-card)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            borderBottom: '1px solid var(--border-glass)',
            paddingBottom: '14px',
            marginBottom: '20px',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Bulk Import Direct Enquiries
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              Upload Excel (.xlsx, .xls) or CSV spreadsheets. Enquiry codes generate automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="icon-button"
            style={{ background: 'transparent', border: '1px solid var(--border-glass)' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Sample Template */}
        <div
          style={{
            background: 'var(--bg-main)',
            border: '1px solid var(--border-glass)',
            borderRadius: '12px',
            padding: '14px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 220px' }}>
            <div style={{ padding: '10px', borderRadius: '10px', background: 'var(--primary-muted)', color: 'var(--primary)', flexShrink: 0 }}>
              <FileSpreadsheet size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Download Excel Template
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Includes all columns & sample rows (Name + Mobile required).
              </div>
            </div>
          </div>
          <button type="button" onClick={downloadDirectEnquirySampleExcel} className="btn-secondary">
            <Download size={14} /> Sample .xlsx
          </button>
        </div>

        {/* File Drop / Picker */}
        <div
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: '2px dashed var(--border-glass)',
            borderRadius: '12px',
            padding: '28px 18px',
            textAlign: 'center',
            cursor: 'pointer',
            background: selectedFile ? 'var(--primary-muted)' : 'transparent',
            borderColor: selectedFile ? 'var(--primary)' : 'var(--border-glass)',
            marginBottom: '18px',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <Upload size={28} style={{ color: 'var(--primary)', marginBottom: '8px' }} />
          {selectedFile ? (
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', overflowWrap: 'anywhere' }}>
                {selectedFile.name}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--accent-cyan)', marginTop: '4px', fontWeight: 600 }}>
                {parsedRows.length} rows ready to import
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Click to select Excel (.xlsx / .xls) or CSV file
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Supports UTF-8 CSV and standard Microsoft Excel workbooks
              </div>
            </div>
          )}
        </div>

        {/* Result Summary */}
        {result && (
          <div
            style={{
              background: 'var(--bg-main)',
              border: '1px solid var(--border-glass)',
              borderRadius: '12px',
              padding: '14px',
              marginBottom: '18px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--success)', fontWeight: 600, fontSize: '14px' }}>
              <CheckCircle size={16} /> Imported: {result.imported_count} | Skipped: {result.skipped_count}
            </div>
            {result.errors.length > 0 && (
              <div style={{ marginTop: '10px', maxHeight: '140px', overflowY: 'auto', fontSize: '12px', color: 'var(--warning)' }}>
                {result.errors.map((err, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <AlertTriangle size={12} /> {err}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            flexWrap: 'wrap',
            gap: '12px',
            borderTop: '1px solid var(--border-glass)',
            paddingTop: '14px',
          }}
        >
          <button type="button" onClick={handleClose} className="tab-button">
            Close
          </button>
          <button
            type="button"
            disabled={!selectedFile || parsedRows.length === 0 || isImporting}
            onClick={handleUpload}
            className="btn-primary"
          >
            {isImporting ? <span className="spinner spinner-sm" /> : <Upload size={15} />}
            {isImporting ? 'Importing...' : `Import ${parsedRows.length > 0 ? parsedRows.length : ''} Rows`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DirectEnquiryImportModal;
