import React from 'react';
import type { InstituteProfile } from '../types';
import { calculateCustomGST } from '../utils/gst';

interface FeeReceiptPrintProps {
  feeData: any;
  paymentData?: any;
  studentData: any;
  instituteSettings?: InstituteProfile;
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ''}`;
}

function numberToIndianWords(amount: number): string {
  const rounded = Math.round(amount * 100);
  const rupees = Math.floor(rounded / 100);
  const paise = rounded % 100;

  if (rupees === 0 && paise === 0) return 'Rupees Zero Only';

  const parts: string[] = [];
  let rem = rupees;

  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  if (crore > 0) parts.push(`${twoDigitsToWords(crore % 100)} Crore`);

  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);

  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);

  const hundred = Math.floor(rem / 100);
  rem %= 100;
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);

  if (rem > 0) {
    if (parts.length > 0) parts.push('and');
    parts.push(twoDigitsToWords(rem));
  }

  let result = `Rupees ${parts.join(' ')}`;
  if (paise > 0) {
    result += ` and ${twoDigitsToWords(paise)} Paise`;
  }
  return `${result} Only`;
}

function formatInvoiceDate(raw?: string | null): string {
  const d = raw ? new Date(raw) : new Date();
  if (Number.isNaN(d.getTime())) return String(raw || '—');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  const mon = months[d.getMonth()];
  const yr = d.getFullYear();
  return `${day}-${mon}-${yr}`;
}

const FeeReceiptPrint: React.FC<FeeReceiptPrintProps> = ({
  feeData,
  paymentData,
  studentData,
  instituteSettings,
}) => {
  if (!feeData || !studentData) return null;

  const instName = instituteSettings?.name || 'CSC Computer Education';
  const instAddress = instituteSettings?.address || 'Mayiladuthurai, Tamil Nadu, India';
  const instPhone = instituteSettings?.phone || '+91 75984 61840';
  const instEmail = instituteSettings?.email || 'contact@csceducation.com';
  const instGstin = instituteSettings?.gstin || '33ABCDE1234F1Z5';
  const instLogo = instituteSettings?.logoUrl || '/csc-logo.png';

  const paymentsList: any[] = Array.isArray(feeData.payments) ? feeData.payments : [];
  const currentPayment =
    paymentData || (paymentsList.length > 0 ? paymentsList[paymentsList.length - 1] : null);

  const studentFullName =
    studentData.name ||
    `${studentData.first_name || ''} ${studentData.last_name || ''}`.trim() ||
    'Student';
  const studentMobile = studentData.mobile || studentData.phone || '—';
  const studentEmail = studentData.email || '—';
  const studentAddress = studentData.temp_address || studentData.perm_address || '—';
  const enrollmentNo = studentData.enrollment_no || studentData.student_code || '—';
  const packageName =
    feeData.package?.package_name || studentData.package?.package_name || 'Course Package Fee';

  const receiptNo =
    currentPayment?.receipt_no ||
    (currentPayment
      ? `REC-${String(currentPayment.id).padStart(6, '0')}`
      : `FEE-${String(feeData.id).padStart(6, '0')}`);

  const manualBillNo = currentPayment?.manual_bill_no || '—';
  const receiptDate = formatInvoiceDate(currentPayment?.payment_date || feeData.created_at);
  const paymentMode = currentPayment?.payment_mode || '—';
  const refNo = currentPayment?.reference_no || '—';
  const billNotes = currentPayment?.bill_notes || '';

  const totalCourseFee = Number(feeData.total_amount || 0);
  const totalDiscount =
    Number(feeData.discount || 0) +
    Number(feeData.discount_amount || 0) +
    Number(feeData.manual_discount || 0);
  const netPayable = Number(
    feeData.final_amount ?? feeData.net_payable ?? Math.max(0, totalCourseFee - totalDiscount)
  );
  const totalPaid = Number(feeData.paid_amount || 0);
  const pendingBalance = Number(feeData.pending_amount ?? Math.max(0, netPayable - totalPaid));

  const receiptAmount = paymentData ? Number(paymentData.amount || 0) : totalPaid;
  const { baseFee: taxableAmt, cgst, sgst } = calculateCustomGST(receiptAmount);

  return (
    <div
      className="tax-invoice-sheet"
      style={{
        padding: '22px 26px',
        fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
        color: '#111111',
        backgroundColor: '#ffffff',
        maxWidth: '794px',
        margin: '0 auto',
        fontSize: '11.5px',
        lineHeight: 1.45,
        boxSizing: 'border-box',
      }}
    >
      {/* TOP AMAZON-STYLE HEADER */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          borderBottom: '2px solid #111111',
          paddingBottom: '12px',
          marginBottom: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: 1 }}>
          <img
            src={instLogo}
            alt={instName}
            style={{
              width: '54px',
              height: '54px',
              objectFit: 'contain',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              padding: '3px',
              background: '#ffffff',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: '17px', fontWeight: 800, color: '#111111', letterSpacing: '-0.02em' }}>
              {instName}
            </div>
            <div style={{ fontSize: '11px', color: '#374151', marginTop: '2px' }}>{instAddress}</div>
            <div style={{ fontSize: '11px', color: '#374151' }}>
              Phone: <strong>{instPhone}</strong> | Email: {instEmail}
            </div>
            {instGstin && (
              <div style={{ fontSize: '11px', color: '#111111', marginTop: '2px' }}>
                GSTIN: <strong>{instGstin}</strong>
              </div>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div
            style={{
              fontSize: '16px',
              fontWeight: 900,
              color: '#111111',
              letterSpacing: '0.03em',
              textTransform: 'uppercase',
            }}
          >
            TAX INVOICE / FEE RECEIPT
          </div>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#111111', marginTop: '2px' }}>
            (Original for Recipient)
          </div>
          <div
            style={{
              marginTop: '6px',
              display: 'inline-block',
              padding: '2px 8px',
              border: '1px solid #111111',
              fontSize: '10.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
            }}
          >
            {paymentData ? 'Installment Receipt' : 'Full Fee Statement'}
          </div>
        </div>
      </div>

      {/* 2x3 INVOICE METADATA GRID */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          border: '1px solid #111111',
          marginBottom: '12px',
        }}
      >
        {[
          { label: 'Invoice / Receipt No', value: receiptNo, bold: true },
          { label: 'Manual / HO Bill No', value: manualBillNo, bold: manualBillNo !== '—' },
          { label: 'Receipt Date', value: receiptDate },
          { label: 'Payment Mode', value: paymentMode },
          { label: 'Transaction / Ref No', value: refNo },
          { label: 'Student Enrollment No', value: enrollmentNo, bold: true },
        ].map((cell, idx) => (
          <div
            key={cell.label}
            style={{
              padding: '6px 10px',
              borderRight: idx % 3 !== 2 ? '1px solid #111111' : 'none',
              borderBottom: idx < 3 ? '1px solid #111111' : 'none',
              background: idx < 3 ? '#f9fafb' : '#ffffff',
            }}
          >
            <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#4b5563', textTransform: 'uppercase' }}>
              {cell.label}
            </div>
            <div
              style={{
                fontSize: '11.5px',
                fontWeight: cell.bold ? 800 : 600,
                color: '#111111',
                fontFamily: cell.bold ? 'monospace' : 'inherit',
                marginTop: '1px',
              }}
            >
              {cell.value}
            </div>
          </div>
        ))}
      </div>

      {/* TWO-COLUMN BILLED BY / BILLED TO */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px',
          marginBottom: '12px',
        }}
      >
        <div style={{ border: '1px solid #111111', padding: '9px 11px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#111111',
              borderBottom: '1px solid #d1d5db',
              paddingBottom: '4px',
              marginBottom: '6px',
            }}
          >
            Billed By (Institute)
          </div>
          <div style={{ fontWeight: 800, fontSize: '12px', color: '#111111' }}>{instName}</div>
          <div style={{ fontSize: '11px', color: '#374151', marginTop: '2px' }}>{instAddress}</div>
          <div style={{ fontSize: '11px', color: '#111111', marginTop: '3px' }}>
            <strong>State / UT Code:</strong> Tamil Nadu (33)
          </div>
          {instGstin && (
            <div style={{ fontSize: '11px', color: '#111111' }}>
              <strong>GSTIN:</strong> {instGstin}
            </div>
          )}
          <div style={{ fontSize: '11px', color: '#374151' }}>
            <strong>Contact:</strong> {instPhone} | {instEmail}
          </div>
        </div>

        <div style={{ border: '1px solid #111111', padding: '9px 11px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#111111',
              borderBottom: '1px solid #d1d5db',
              paddingBottom: '4px',
              marginBottom: '6px',
            }}
          >
            Billed To (Student)
          </div>
          <div style={{ fontWeight: 800, fontSize: '12px', color: '#111111' }}>{studentFullName}</div>
          <div style={{ fontSize: '11px', color: '#111111', marginTop: '2px' }}>
            <strong>Student Code:</strong> {studentData.student_code || '—'} &nbsp;|&nbsp;{' '}
            <strong>Enroll:</strong> {enrollmentNo}
          </div>
          {studentData.common_ent_no && (
            <div style={{ fontSize: '11px', color: '#111111' }}>
              <strong>Common Ent No:</strong> {studentData.common_ent_no}
            </div>
          )}
          <div style={{ fontSize: '11px', color: '#111111' }}>
            <strong>Mobile:</strong> {studentMobile} &nbsp;|&nbsp; <strong>Email:</strong> {studentEmail}
          </div>
          <div style={{ fontSize: '11px', color: '#374151' }}>
            <strong>Address:</strong> {studentAddress}
          </div>
          <div style={{ fontSize: '11px', color: '#111111', marginTop: '2px' }}>
            <strong>Package:</strong> {packageName}
          </div>
        </div>
      </div>

      {/* AMAZON-STYLE ITEMIZED TAX BREAKDOWN TABLE */}
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          border: '1px solid #111111',
          marginBottom: '10px',
        }}
      >
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6' }}>
            <th style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'center', width: '44px' }}>
              Sl.No
            </th>
            <th style={{ border: '1px solid #111111', padding: '7px 9px', textAlign: 'left' }}>
              Description
            </th>
            <th style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'center', width: '78px' }}>
              SAC Code
            </th>
            <th style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right', width: '102px' }}>
              Taxable Amt (₹)
            </th>
            <th style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right', width: '82px' }}>
              CGST (9%)
            </th>
            <th style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right', width: '82px' }}>
              SGST (9%)
            </th>
            <th style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right', width: '104px' }}>
              Total Amt (₹)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ border: '1px solid #111111', padding: '8px', textAlign: 'center' }}>1</td>
            <td style={{ border: '1px solid #111111', padding: '8px 9px', textAlign: 'left' }}>
              <div style={{ fontWeight: 700, color: '#111111' }}>{packageName}</div>
              <div style={{ fontSize: '10.5px', color: '#4b5563', marginTop: '2px' }}>
                {paymentData
                  ? `Course Tuition Fee Payment (${paymentMode}${refNo !== '—' ? ` • Ref: ${refNo}` : ''})`
                  : `Consolidated Tuition Fee Receipt (${paymentsList.length} installment${paymentsList.length === 1 ? '' : 's'})`}
              </div>
            </td>
            <td style={{ border: '1px solid #111111', padding: '8px', textAlign: 'center', fontFamily: 'monospace' }}>
              999293
            </td>
            <td style={{ border: '1px solid #111111', padding: '8px', textAlign: 'right' }}>
              {taxableAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '8px', textAlign: 'right' }}>
              {cgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '8px', textAlign: 'right' }}>
              {sgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '8px', textAlign: 'right', fontWeight: 700 }}>
              {receiptAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
          </tr>
          <tr style={{ backgroundColor: '#f3f4f6', fontWeight: 800 }}>
            <td colSpan={3} style={{ border: '1px solid #111111', padding: '7px 9px', textAlign: 'right' }}>
              TOTAL
            </td>
            <td style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right' }}>
              ₹{taxableAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right' }}>
              ₹{cgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right' }}>
              ₹{sgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '7px 8px', textAlign: 'right', fontSize: '12.5px' }}>
              ₹{receiptAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
          </tr>
        </tbody>
      </table>

      {/* AMOUNT IN WORDS */}
      <div
        style={{
          border: '1px solid #111111',
          padding: '7px 10px',
          marginBottom: '12px',
          backgroundColor: '#fafafa',
        }}
      >
        <span style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: '#4b5563' }}>
          Amount in Words:{' '}
        </span>
        <strong style={{ fontSize: '11.5px', color: '#111111' }}>{numberToIndianWords(receiptAmount)}</strong>
      </div>

      {/* NOTES (LEFT) + FEE LEDGER SUMMARY (RIGHT) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <div style={{ border: '1px solid #111111', padding: '9px 11px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: '#111111', marginBottom: '4px' }}>
              Bill Notes &amp; Declaration
            </div>
            {billNotes ? (
              <p style={{ margin: '0 0 6px 0', fontSize: '11px', color: '#111111', fontWeight: 600 }}>
                {billNotes}
              </p>
            ) : (
              <p style={{ margin: '0 0 6px 0', fontSize: '11px', color: '#4b5563' }}>
                Received with thanks towards CSC Computer Education course tuition fee.
              </p>
            )}
          </div>
          <div style={{ fontSize: '10px', color: '#4b5563', borderTop: '1px dashed #d1d5db', paddingTop: '5px' }}>
            Note: Fees once paid are non-refundable and non-transferable. Subject to local jurisdiction.
          </div>
        </div>

        <div style={{ border: '1px solid #111111', padding: '9px 11px' }}>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#111111',
              borderBottom: '1px solid #d1d5db',
              paddingBottom: '4px',
              marginBottom: '6px',
            }}
          >
            Fee Ledger Summary
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
            <span>Course Net Payable:</span>
            <strong>₹{netPayable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
          </div>
          {totalDiscount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', color: '#374151' }}>
              <span>Discount Applied:</span>
              <span>-₹{totalDiscount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
            <span>Paid in This Receipt:</span>
            <strong>₹{receiptAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
            <span>Total Paid Till Date:</span>
            <strong>₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1.5px solid #111111',
              paddingTop: '5px',
              fontSize: '12px',
              fontWeight: 900,
              background: '#f3f4f6',
              padding: '5px 6px',
            }}
          >
            <span>Balance Due:</span>
            <span>₹{pendingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>

      {/* SIGNATURE & FOOTER */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '24px',
          marginTop: '34px',
          paddingTop: '10px',
        }}
      >
        <div style={{ width: '38%', textAlign: 'center' }}>
          <div style={{ borderTop: '1px solid #111111', paddingTop: '5px', fontSize: '11px', fontWeight: 700 }}>
            Student / Guardian Signature
          </div>
        </div>
        <div style={{ width: '42%', textAlign: 'center' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, marginBottom: '22px' }}>For {instName}</div>
          <div style={{ borderTop: '1px solid #111111', paddingTop: '5px', fontSize: '11px', fontWeight: 700 }}>
            Authorized Signatory
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: '16px',
          paddingTop: '8px',
          borderTop: '1px solid #d1d5db',
          textAlign: 'center',
          fontSize: '10px',
          color: '#6b7280',
        }}
      >
        This is a computer-generated Tax Invoice / Fee Receipt.
      </div>
    </div>
  );
};

export default FeeReceiptPrint;
