import React from 'react';
import type { InstituteProfile } from '../types';

interface FeeStatementPrintProps {
  filteredFees: any[];
  totalExpected: number;
  totalCollected: number;
  totalPending: number;
  dateRangeText?: string;
  instituteSettings?: InstituteProfile;
}

const FeeStatementPrint: React.FC<FeeStatementPrintProps> = ({ 
  filteredFees, 
  totalExpected,
  totalCollected,
  totalPending,
  dateRangeText,
  instituteSettings
}) => {
  if (!filteredFees) return null;

  // Default Institute Settings if not provided
  const instName = instituteSettings?.name || 'CSC Computer Education';
  const instAddress = instituteSettings?.address || '123 Tech Park, Chennai, Tamil Nadu, 600001';
  const instPhone = instituteSettings?.phone || '+91 98765 43210';
  const instEmail = instituteSettings?.email || 'contact@csceducation.com';
  const instGstin = instituteSettings?.gstin || '33ABCDE1234F1Z5';

  const printDate = new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString();

  return (
    <div className="print-only print-container" style={{ padding: '40px', fontFamily: 'Arial, sans-serif', color: '#000', backgroundColor: '#fff', minHeight: '100vh' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: '20px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', margin: '0 0 5px 0', color: '#000' }}>{instName}</h1>
          <p style={{ margin: '0 0 3px 0', fontSize: '14px', color: '#333' }}>{instAddress}</p>
          <p style={{ margin: '0 0 3px 0', fontSize: '14px', color: '#333' }}>Phone: {instPhone} | Email: {instEmail}</p>
          {instGstin && <p style={{ margin: '0', fontSize: '14px', color: '#333' }}>GSTIN: <strong>{instGstin}</strong></p>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 10px 0', color: '#000', textTransform: 'uppercase' }}>FINANCIAL STATEMENT</h2>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '20px' }}>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px' }}><strong>Generated On:</strong></p>
              {dateRangeText && <p style={{ margin: '0', fontSize: '14px' }}><strong>Period:</strong></p>}
            </div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px' }}>{printDate}</p>
              {dateRangeText && <p style={{ margin: '0', fontSize: '14px' }}>{dateRangeText}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Snapshot */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '30px' }}>
        <div style={{ flex: 1, padding: '15px', border: '1px solid #ccc', borderRadius: '4px', textAlign: 'center' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '12px', color: '#666', textTransform: 'uppercase', fontWeight: 'bold' }}>Total Expected</p>
          <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>₹{totalExpected.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>
        <div style={{ flex: 1, padding: '15px', border: '1px solid #ccc', borderRadius: '4px', textAlign: 'center', backgroundColor: '#f0fdf4' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '12px', color: '#666', textTransform: 'uppercase', fontWeight: 'bold' }}>Total Collected</p>
          <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#166534' }}>₹{totalCollected.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>
        <div style={{ flex: 1, padding: '15px', border: '1px solid #ccc', borderRadius: '4px', textAlign: 'center', backgroundColor: '#fef2f2' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '12px', color: '#666', textTransform: 'uppercase', fontWeight: 'bold' }}>Total Pending</p>
          <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#991b1b' }}>₹{totalPending.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
        </div>
      </div>

      {/* Ledger Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '40px', fontSize: '13px' }}>
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6', borderBottom: '2px solid #ccc' }}>
            <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Date</th>
            <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Student Name</th>
            <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #ddd' }}>Enrollment No</th>
            <th style={{ padding: '10px', textAlign: 'right', borderBottom: '1px solid #ddd' }}>Expected</th>
            <th style={{ padding: '10px', textAlign: 'right', borderBottom: '1px solid #ddd' }}>Paid</th>
            <th style={{ padding: '10px', textAlign: 'right', borderBottom: '1px solid #ddd' }}>Pending</th>
            <th style={{ padding: '10px', textAlign: 'center', borderBottom: '1px solid #ddd' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {filteredFees.map((fee, index) => (
            <tr key={fee.id || index} style={{ backgroundColor: index % 2 === 0 ? '#fff' : '#fafafa', borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '10px' }}>{new Date(fee.created_at).toLocaleDateString()}</td>
              <td style={{ padding: '10px', fontWeight: 'bold' }}>{`${fee.student?.first_name || ''} ${fee.student?.last_name || ''}`.trim() || 'Student'}</td>
              <td style={{ padding: '10px' }}>{fee.student?.enrollment_no || '-'}</td>
              <td style={{ padding: '10px', textAlign: 'right' }}>₹{Number(fee.final_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              <td style={{ padding: '10px', textAlign: 'right', color: '#166534' }}>₹{Number(fee.paid_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              <td style={{ padding: '10px', textAlign: 'right', color: '#991b1b' }}>₹{Number(fee.pending_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              <td style={{ padding: '10px', textAlign: 'center' }}>{fee.payment_status}</td>
            </tr>
          ))}
          {filteredFees.length === 0 && (
            <tr>
              <td colSpan={7} style={{ padding: '20px', textAlign: 'center', color: '#666' }}>No records found for the selected period.</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Footer */}
      <div style={{ marginTop: '50px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div style={{ fontSize: '12px', color: '#666' }}>
          <p style={{ margin: '0 0 4px 0' }}>This is a computer-generated statement.</p>
          <p style={{ margin: 0 }}>Any discrepancies must be reported immediately.</p>
        </div>
        <div style={{ textAlign: 'center', width: '200px' }}>
          <div style={{ borderBottom: '1px solid #000', marginBottom: '8px' }}></div>
          <span style={{ fontSize: '14px', fontWeight: 'bold' }}>Authorized Signatory</span>
        </div>
      </div>
      
    </div>
  );
};

export default FeeStatementPrint;
