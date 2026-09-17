import React from 'react';
import type { InstituteProfile } from '../types';
import { calculateCustomGST } from '../utils/gst';

interface FeeReceiptPrintProps {
  feeData: any;
  paymentData?: any; // If null, print full fee summary, else print specific payment receipt
  studentData: any;
  instituteSettings?: InstituteProfile;
}

const FeeReceiptPrint: React.FC<FeeReceiptPrintProps> = ({ 
  feeData, 
  paymentData, 
  studentData,
  instituteSettings
}) => {
  if (!feeData || !studentData) return null;

  // Default Institute Settings if not provided
  const instName = instituteSettings?.name || 'CSC Computer Education';
  const instAddress = instituteSettings?.address || '123 Tech Park, Chennai, Tamil Nadu, 600001';
  const instPhone = instituteSettings?.phone || '+91 98765 43210';
  const instEmail = instituteSettings?.email || 'contact@csceducation.com';
  const instGstin = instituteSettings?.gstin || '33ABCDE1234F1Z5';

  // If no specific payment is passed (Print Summary), use the latest payment for the Receipt No and Date
  let currentPayment = paymentData;
  if (!currentPayment && feeData.payments && feeData.payments.length > 0) {
    currentPayment = feeData.payments[feeData.payments.length - 1];
  }

  const receiptDate = currentPayment ? new Date(currentPayment.payment_date).toLocaleDateString() : new Date().toLocaleDateString();
  const receiptNo = currentPayment ? `REC-${currentPayment.id.toString().padStart(6, '0')}` : `FEE-${feeData.id.toString().padStart(6, '0')}`;
  
  // Calculations
  const discount = Number(feeData.discount || 0);
  const gstPercentage = Number(feeData.package?.gst_percentage || 0);
  
  const totalAmount = Number(feeData.total_amount);
  
  // Reverse GST Calculations
  const receiptAmount = paymentData ? Number(paymentData.amount) : Number(feeData.paid_amount);
  const { baseFee: calcBaseFee, cgst: calcCgst, sgst: calcSgst } = calculateCustomGST(receiptAmount);
  
  return (
    <div className="print-container" style={{ padding: '40px', fontFamily: 'Arial, sans-serif', color: '#000', backgroundColor: '#fff', minHeight: '100vh' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: '20px', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', margin: '0 0 5px 0', color: '#000' }}>{instName}</h1>
          <p style={{ margin: '0 0 3px 0', fontSize: '14px', color: '#333' }}>{instAddress}</p>
          <p style={{ margin: '0 0 3px 0', fontSize: '14px', color: '#333' }}>Phone: {instPhone} | Email: {instEmail}</p>
          {instGstin && <p style={{ margin: '0', fontSize: '14px', color: '#333' }}>GSTIN: <strong>{instGstin}</strong></p>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 10px 0', color: '#000', textTransform: 'uppercase' }}>FEE RECEIPT</h2>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '20px' }}>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px' }}><strong>Receipt No:</strong></p>
              <p style={{ margin: '0', fontSize: '14px' }}><strong>Date:</strong></p>
            </div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px' }}>{receiptNo}</p>
              <p style={{ margin: '0', fontSize: '14px' }}>{receiptDate}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Student Details */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
        <div style={{ width: '48%', border: '1px solid #ddd', padding: '15px', borderRadius: '4px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#555', textTransform: 'uppercase' }}>Student Details</h4>
          <p style={{ margin: '0 0 5px 0', fontSize: '16px', fontWeight: 'bold' }}>{studentData.name}</p>
          <p style={{ margin: '0 0 5px 0', fontSize: '14px' }}><strong>Phone:</strong> {studentData.phone}</p>
          <p style={{ margin: '0', fontSize: '14px' }}><strong>Email:</strong> {studentData.email}</p>
        </div>
        <div style={{ width: '48%', border: '1px solid #ddd', padding: '15px', borderRadius: '4px' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#555', textTransform: 'uppercase' }}>Course Details</h4>
          <p style={{ margin: '0 0 5px 0', fontSize: '16px', fontWeight: 'bold' }}>{feeData.package?.package_name || 'Standard Package'}</p>
          <p style={{ margin: '0 0 5px 0', fontSize: '14px' }}><strong>Duration:</strong> {feeData.package?.duration_hours || 0} Hours</p>
          <p style={{ margin: '0', fontSize: '14px' }}><strong>Status:</strong> {studentData.status}</p>
        </div>
      </div>

      {/* Payment Details Table */}
      <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '30px' }}>
        <thead>
          <tr style={{ backgroundColor: '#f5f5f5' }}>
            <th style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'left' }}>Description</th>
            <th style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', width: '20%' }}>Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ padding: '12px', border: '1px solid #ddd' }}>Base Course Fee</td>
            <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right' }}>{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
          </tr>
          {discount > 0 && (
            <tr>
              <td style={{ padding: '12px', border: '1px solid #ddd' }}>Discount Applied</td>
              <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', color: '#d32f2f' }}>-{discount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
          )}
          {gstPercentage > 0 && (
            <tr>
              <td style={{ padding: '12px', border: '1px solid #ddd', fontSize: '13px', color: '#555' }}>
                Note: Above amount includes {gstPercentage}% GST. Please see the tax breakdown below.
              </td>
              <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right' }}></td>
            </tr>
          )}
          
          {/* If printing a specific payment */}
          {paymentData ? (
            <>
              <tr style={{ backgroundColor: '#f9f9f9', fontWeight: 'bold' }}>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right' }}>Total Fee Payable</td>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right' }}>{(totalAmount - discount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr>
                <td style={{ padding: '12px', border: '1px solid #ddd' }}>
                  <strong>Amount Paid This Transaction</strong><br/>
                  <span style={{ fontSize: '12px', color: '#555' }}>Mode: {paymentData.payment_mode} | Ref: {paymentData.reference_no || 'N/A'}</span>
                </td>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontWeight: 'bold', fontSize: '18px' }}>
                  {Number(paymentData.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </>
          ) : (
            // If printing overall fee summary
            <>
              <tr style={{ backgroundColor: '#f9f9f9', fontWeight: 'bold' }}>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right' }}>Total Fee Payable</td>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right' }}>{(totalAmount - discount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right' }}>Total Amount Paid</td>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontWeight: 'bold', color: '#2e7d32' }}>
                  {Number(feeData.paid_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </>
          )}

          {/* Reverse GST Breakdown Table Rows */}
          {receiptAmount > 0 && (
            <>
              <tr>
                <td style={{ padding: '12px', border: '1px solid #ddd', fontSize: '13px', color: '#555', textAlign: 'right' }}>Tax Breakdown - Base Fee</td>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontSize: '13px' }}>{calcBaseFee.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td style={{ padding: '12px', border: '1px solid #ddd', fontSize: '13px', color: '#555', textAlign: 'right' }}>Add: CGST @ 9%</td>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontSize: '13px' }}>{calcCgst.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td style={{ padding: '12px', border: '1px solid #ddd', fontSize: '13px', color: '#555', textAlign: 'right' }}>Add: SGST @ 9%</td>
                <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontSize: '13px' }}>{calcSgst.toLocaleString('en-IN')}</td>
              </tr>
            </>
          )}

          {paymentData ? (
            <tr style={{ backgroundColor: '#f5f5f5' }}>
              <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontWeight: 'bold' }}>Total Pending Balance</td>
              <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontWeight: 'bold', color: '#d32f2f' }}>
                {Number(feeData.pending_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          ) : (
            <tr style={{ backgroundColor: '#f5f5f5' }}>
              <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontWeight: 'bold' }}>Pending Balance</td>
              <td style={{ padding: '12px', border: '1px solid #ddd', textAlign: 'right', fontWeight: 'bold', color: '#d32f2f' }}>
                {Number(feeData.pending_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Footer / Signature */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '60px', paddingBottom: '20px' }}>
        <div style={{ width: '40%' }}>
          <div style={{ borderTop: '1px solid #000', paddingTop: '10px' }}>
            <p style={{ margin: '0', fontSize: '14px', textAlign: 'center' }}>Student / Guardian Signature</p>
          </div>
        </div>
        <div style={{ width: '40%' }}>
          <div style={{ borderTop: '1px solid #000', paddingTop: '10px' }}>
            <p style={{ margin: '0', fontSize: '14px', textAlign: 'center' }}>Authorized Signatory</p>
            <p style={{ margin: '0', fontSize: '12px', textAlign: 'center', color: '#555' }}>For {instName}</p>
          </div>
        </div>
      </div>

      <div style={{ marginTop: '40px', fontSize: '12px', color: '#777', textAlign: 'center', borderTop: '1px solid #eee', paddingTop: '20px' }}>
        <p style={{ margin: '0 0 5px 0' }}>Thank you for your business.</p>
        <p style={{ margin: '0' }}>Fees once paid will not be refunded under any circumstances. This is a computer generated receipt.</p>
      </div>

    </div>
  );
};

export default FeeReceiptPrint;
