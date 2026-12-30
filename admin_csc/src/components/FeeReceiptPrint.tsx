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

  const isSinglePayment = Boolean(paymentData);
  const rawPayments: any[] = Array.isArray(feeData.payments) ? feeData.payments : [];
  const sortedPayments = [...rawPayments].sort((a, b) => {
    const da = a?.payment_date ? new Date(a.payment_date).getTime() : 0;
    const db = b?.payment_date ? new Date(b.payment_date).getTime() : 0;
    if (da !== db) return da - db;
    return Number(a?.id || 0) - Number(b?.id || 0);
  });

  const currentPayment =
    paymentData || (sortedPayments.length > 0 ? sortedPayments[sortedPayments.length - 1] : null);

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

  const systemReceiptRef =
    currentPayment?.receipt_no ||
    (currentPayment
      ? `REC-${String(currentPayment.id).padStart(6, '0')}`
      : `FEE-${String(feeData.id).padStart(6, '0')}`);

  const uniqueHoBills = Array.from(
    new Set(
      sortedPayments
        .map((p) => (p?.manual_bill_no ? String(p.manual_bill_no).trim() : ''))
        .filter(Boolean)
    )
  );

  const hoBillHeader = isSinglePayment
    ? (currentPayment?.manual_bill_no ? String(currentPayment.manual_bill_no).trim() : '—')
    : uniqueHoBills.length === 0
    ? '—'
    : uniqueHoBills.length <= 4
    ? uniqueHoBills.join(', ')
    : `${uniqueHoBills.slice(0, 3).join(', ')} (+${uniqueHoBills.length - 3} more)`;

  const receiptDate = formatInvoiceDate(currentPayment?.payment_date || feeData.created_at);
  const paymentModeSummary = isSinglePayment
    ? currentPayment?.payment_mode || '—'
    : Array.from(new Set(sortedPayments.map((p) => p?.payment_mode).filter(Boolean))).join(', ') || '—';
  const refNoSummary = isSinglePayment
    ? currentPayment?.reference_no || '—'
    : Array.from(new Set(sortedPayments.map((p) => p?.reference_no).filter(Boolean))).join(', ') || '—';

  const combinedNotes = isSinglePayment
    ? String(currentPayment?.bill_notes || '').trim()
    : sortedPayments
        .map((p, idx) => {
          const note = String(p?.bill_notes || '').trim();
          if (!note) return '';
          const tag = p?.manual_bill_no ? `HO ${p.manual_bill_no}` : `#${idx + 1}`;
          return `${tag}: ${note}`;
        })
        .filter(Boolean)
        .join(' | ');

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

  const invoiceRows = isSinglePayment
    ? [paymentData]
    : sortedPayments;

  const computedRows = invoiceRows.map((p, idx) => {
    const amt = Number(p?.amount || 0);
    const { baseFee, cgst, sgst } = calculateCustomGST(amt);
    const sysRef = p?.receipt_no || (p?.id ? `REC-${String(p.id).padStart(6, '0')}` : `FEE-${feeData.id}`);
    return {
      key: p?.id ?? idx,
      slNo: idx + 1,
      hoBillNo: p?.manual_bill_no ? String(p.manual_bill_no).trim() : '—',
      sysRef,
      paymentDate: formatInvoiceDate(p?.payment_date || feeData.created_at),
      description: isSinglePayment
        ? `${packageName} — Tuition Fee (${p?.payment_mode || 'Cash'}${p?.reference_no ? ` • Ref: ${p.reference_no}` : ''})`
        : `Installment #${idx + 1} — ${packageName} (${p?.payment_mode || 'Cash'}${p?.reference_no ? ` • Ref: ${p.reference_no}` : ''})`,
      taxable: baseFee,
      cgst,
      sgst,
      amount: amt,
    };
  });

  const receiptAmount =
    computedRows.length > 0
      ? computedRows.reduce((sum, r) => sum + r.amount, 0)
      : isSinglePayment
      ? Number(paymentData?.amount || 0)
      : totalPaid;

  const fallbackGst = calculateCustomGST(receiptAmount);
  const totalTaxable =
    computedRows.length > 0
      ? computedRows.reduce((sum, r) => sum + r.taxable, 0)
      : fallbackGst.baseFee;
  const totalCgst =
    computedRows.length > 0
      ? computedRows.reduce((sum, r) => sum + r.cgst, 0)
      : fallbackGst.cgst;
  const totalSgst =
    computedRows.length > 0
      ? computedRows.reduce((sum, r) => sum + r.sgst, 0)
      : fallbackGst.sgst;

  return (
    <div
      className="tax-invoice-sheet"
      style={{
        padding: '10px 14px',
        fontFamily: "'Inter', 'Segoe UI', Arial, sans-serif",
        color: '#111111',
        backgroundColor: '#ffffff',
        maxWidth: '794px',
        margin: '0 auto',
        fontSize: '10.5px',
        lineHeight: 1.35,
        boxSizing: 'border-box',
      }}
    >
      {/* TOP AMAZON-STYLE HEADER */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '14px',
          borderBottom: '2px solid #111111',
          paddingBottom: '9px',
          marginBottom: '9px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1 }}>
          <img
            src={instLogo}
            alt={instName}
            style={{
              width: '48px',
              height: '48px',
              objectFit: 'contain',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              padding: '3px',
              background: '#ffffff',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#111111', letterSpacing: '-0.02em' }}>
              {instName}
            </div>
            <div style={{ fontSize: '10.5px', color: '#374151', marginTop: '1px' }}>{instAddress}</div>
            <div style={{ fontSize: '10.5px', color: '#374151' }}>
              Phone: <strong>{instPhone}</strong> | Email: {instEmail}
            </div>
            {instGstin && (
              <div style={{ fontSize: '10.5px', color: '#111111', marginTop: '1px' }}>
                GSTIN: <strong>{instGstin}</strong>
              </div>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div
            style={{
              fontSize: '15px',
              fontWeight: 900,
              color: '#111111',
              letterSpacing: '0.03em',
              textTransform: 'uppercase',
            }}
          >
            TAX INVOICE / FEE RECEIPT
          </div>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#111111', marginTop: '1px' }}>
            (Original for Recipient)
          </div>
          <div
            style={{
              marginTop: '4px',
              display: 'inline-block',
              padding: '2px 8px',
              border: '1px solid #111111',
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
            }}
          >
            {isSinglePayment ? 'Installment Receipt' : `Full Fee Statement (${sortedPayments.length})`}
          </div>
        </div>
      </div>

      {/* 2x3 INVOICE METADATA GRID — HO BILL NO PROMINENTLY BOXED */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          border: '1px solid #111111',
          marginBottom: '9px',
        }}
      >
        {[
          { label: 'HO Bill No', value: hoBillHeader, bold: true, highlight: true },
          { label: 'System Receipt Ref', value: systemReceiptRef, bold: true },
          { label: isSinglePayment ? 'Receipt Date' : 'Statement Date', value: receiptDate },
          { label: 'Payment Mode', value: paymentModeSummary },
          { label: 'Transaction / Ref No', value: refNoSummary },
          { label: 'Student Enrollment No', value: enrollmentNo, bold: true },
        ].map((cell, idx) => (
          <div
            key={cell.label}
            style={{
              padding: '5px 8px',
              borderRight: idx % 3 !== 2 ? '1px solid #111111' : 'none',
              borderBottom: idx < 3 ? '1px solid #111111' : 'none',
              background: cell.highlight ? '#fef3c7' : idx < 3 ? '#f9fafb' : '#ffffff',
              boxShadow: cell.highlight ? 'inset 0 0 0 1.5px #111111' : 'none',
            }}
          >
            <div style={{ fontSize: '9px', fontWeight: 800, color: '#374151', textTransform: 'uppercase' }}>
              {cell.label}
            </div>
            <div
              style={{
                fontSize: cell.highlight ? '12.5px' : '11px',
                fontWeight: cell.highlight ? 900 : cell.bold ? 800 : 600,
                color: '#111111',
                fontFamily: cell.bold ? 'monospace' : 'inherit',
                marginTop: '1px',
                wordBreak: 'break-word',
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
          gap: '10px',
          marginBottom: '9px',
        }}
      >
        <div style={{ border: '1px solid #111111', padding: '7px 10px' }}>
          <div
            style={{
              fontSize: '9.5px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#111111',
              borderBottom: '1px solid #d1d5db',
              paddingBottom: '3px',
              marginBottom: '4px',
            }}
          >
            Billed By (Institute)
          </div>
          <div style={{ fontWeight: 800, fontSize: '11.5px', color: '#111111' }}>{instName}</div>
          <div style={{ fontSize: '10.5px', color: '#374151', marginTop: '1px' }}>{instAddress}</div>
          <div style={{ fontSize: '10.5px', color: '#111111', marginTop: '2px' }}>
            <strong>State / UT Code:</strong> Tamil Nadu (33) &nbsp;|&nbsp; <strong>SAC:</strong> 999293
          </div>
          {instGstin && (
            <div style={{ fontSize: '10.5px', color: '#111111' }}>
              <strong>GSTIN:</strong> {instGstin}
            </div>
          )}
          <div style={{ fontSize: '10.5px', color: '#374151' }}>
            <strong>Contact:</strong> {instPhone} | {instEmail}
          </div>
        </div>

        <div style={{ border: '1px solid #111111', padding: '7px 10px' }}>
          <div
            style={{
              fontSize: '9.5px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#111111',
              borderBottom: '1px solid #d1d5db',
              paddingBottom: '3px',
              marginBottom: '4px',
            }}
          >
            Billed To (Student)
          </div>
          <div style={{ fontWeight: 800, fontSize: '11.5px', color: '#111111' }}>{studentFullName}</div>
          <div style={{ fontSize: '10.5px', color: '#111111', marginTop: '1px' }}>
            <strong>Enroll No:</strong> {enrollmentNo}
            {studentData.common_ent_no ? (
              <>
                {' '}
                &nbsp;|&nbsp; <strong>Common Ent:</strong> {studentData.common_ent_no}
              </>
            ) : null}
          </div>
          <div style={{ fontSize: '10.5px', color: '#111111' }}>
            <strong>Mobile:</strong> {studentMobile}
            {studentEmail !== '—' ? (
              <>
                {' '}
                &nbsp;|&nbsp; <strong>Email:</strong> {studentEmail}
              </>
            ) : null}
          </div>
          <div style={{ fontSize: '10.5px', color: '#374151' }}>
            <strong>Address:</strong> {studentAddress}
          </div>
          <div style={{ fontSize: '10.5px', color: '#111111', marginTop: '1px' }}>
            <strong>Package:</strong> {packageName}
          </div>
        </div>
      </div>

      {/* ITEMIZED MULTI-INSTALLMENT / TAX BREAKDOWN TABLE */}
      <table
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          border: '1px solid #111111',
          marginBottom: '8px',
          fontSize: '10px',
        }}
      >
        <thead>
          <tr style={{ backgroundColor: '#f3f4f6' }}>
            <th style={{ border: '1px solid #111111', padding: '5px 5px', textAlign: 'center', width: '36px' }}>
              Sl.No
            </th>
            <th style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'left', width: '102px' }}>
              HO Bill No
            </th>
            <th style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'center', width: '78px' }}>
              Payment Date
            </th>
            <th style={{ border: '1px solid #111111', padding: '5px 7px', textAlign: 'left' }}>
              Description &amp; Mode
            </th>
            <th style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right', width: '82px' }}>
              Taxable Amt (₹)
            </th>
            <th style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right', width: '68px' }}>
              CGST (9%)
            </th>
            <th style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right', width: '68px' }}>
              SGST (9%)
            </th>
            <th style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right', width: '86px' }}>
              Amount Paid (₹)
            </th>
          </tr>
        </thead>
        <tbody>
          {computedRows.length === 0 ? (
            <tr>
              <td colSpan={8} style={{ border: '1px solid #111111', padding: '10px', textAlign: 'center', color: '#4b5563' }}>
                No payment installments recorded yet for this ledger.
              </td>
            </tr>
          ) : (
            computedRows.map((row) => (
              <tr key={row.key}>
                <td style={{ border: '1px solid #111111', padding: '5px 5px', textAlign: 'center' }}>
                  {row.slNo}
                </td>
                <td style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'left' }}>
                  <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: '10.5px', color: '#111111' }}>
                    {row.hoBillNo}
                  </div>
                  <div style={{ fontSize: '8.5px', fontFamily: 'monospace', color: '#4b5563' }}>
                    {row.sysRef}
                  </div>
                </td>
                <td style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                  {row.paymentDate}
                </td>
                <td style={{ border: '1px solid #111111', padding: '5px 7px', textAlign: 'left' }}>
                  {row.description}
                </td>
                <td style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right' }}>
                  {row.taxable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right' }}>
                  {row.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right' }}>
                  {row.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td style={{ border: '1px solid #111111', padding: '5px 6px', textAlign: 'right', fontWeight: 700 }}>
                  {row.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            ))
          )}
          <tr style={{ backgroundColor: '#f3f4f6', fontWeight: 800 }}>
            <td colSpan={4} style={{ border: '1px solid #111111', padding: '6px 8px', textAlign: 'right' }}>
              TOTAL
            </td>
            <td style={{ border: '1px solid #111111', padding: '6px 6px', textAlign: 'right' }}>
              ₹{totalTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '6px 6px', textAlign: 'right' }}>
              ₹{totalCgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '6px 6px', textAlign: 'right' }}>
              ₹{totalSgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td style={{ border: '1px solid #111111', padding: '6px 6px', textAlign: 'right', fontSize: '11.5px' }}>
              ₹{receiptAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
          </tr>
        </tbody>
      </table>

      {/* AMOUNT IN WORDS */}
      <div
        style={{
          border: '1px solid #111111',
          padding: '5px 9px',
          marginBottom: '9px',
          backgroundColor: '#fafafa',
        }}
      >
        <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: '#4b5563' }}>
          Amount in Words:{' '}
        </span>
        <strong style={{ fontSize: '11px', color: '#111111' }}>{numberToIndianWords(receiptAmount)}</strong>
      </div>

      {/* NOTES (LEFT) + FEE LEDGER SUMMARY (RIGHT) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: '10px',
          marginBottom: '12px',
        }}
      >
        <div style={{ border: '1px solid #111111', padding: '7px 10px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '9.5px', fontWeight: 800, textTransform: 'uppercase', color: '#111111', marginBottom: '3px' }}>
              Bill Notes &amp; Declaration
            </div>
            {combinedNotes ? (
              <p style={{ margin: '0 0 4px 0', fontSize: '10.5px', color: '#111111', fontWeight: 600 }}>
                {combinedNotes}
              </p>
            ) : (
              <p style={{ margin: '0 0 4px 0', fontSize: '10.5px', color: '#4b5563' }}>
                Received with thanks towards CSC Computer Education course tuition fee.
              </p>
            )}
          </div>
          <div style={{ fontSize: '9.5px', color: '#4b5563', borderTop: '1px dashed #d1d5db', paddingTop: '4px' }}>
            Note: Fees once paid are non-refundable and non-transferable. Subject to local jurisdiction.
          </div>
        </div>

        <div style={{ border: '1px solid #111111', padding: '7px 10px' }}>
          <div
            style={{
              fontSize: '9.5px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#111111',
              borderBottom: '1px solid #d1d5db',
              paddingBottom: '3px',
              marginBottom: '4px',
            }}
          >
            Fee Ledger Summary
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
            <span>Course Net Payable:</span>
            <strong>₹{netPayable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
          </div>
          {totalDiscount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px', color: '#374151' }}>
              <span>Discount Applied:</span>
              <span>-₹{totalDiscount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
            <span>Paid in This {isSinglePayment ? 'Receipt' : 'Statement'}:</span>
            <strong>₹{receiptAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span>Total Paid Till Date:</span>
            <strong>₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1.5px solid #111111',
              fontSize: '11.5px',
              fontWeight: 900,
              background: '#f3f4f6',
              padding: '4px 6px',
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
          marginTop: '16px',
          paddingTop: '4px',
        }}
      >
        <div style={{ width: '38%', textAlign: 'center' }}>
          <div style={{ borderTop: '1px solid #111111', paddingTop: '4px', fontSize: '10.5px', fontWeight: 700 }}>
            Student / Guardian Signature
          </div>
        </div>
        <div style={{ width: '42%', textAlign: 'center' }}>
          <div style={{ fontSize: '10px', fontWeight: 700, marginBottom: '18px' }}>For {instName}</div>
          <div style={{ borderTop: '1px solid #111111', paddingTop: '4px', fontSize: '10.5px', fontWeight: 700 }}>
            Authorized Signatory
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: '10px',
          paddingTop: '6px',
          borderTop: '1px solid #d1d5db',
          textAlign: 'center',
          fontSize: '9.5px',
          color: '#6b7280',
        }}
      >
        This is a computer-generated Tax Invoice / Fee Receipt.
      </div>
    </div>
  );
};

export default FeeReceiptPrint;
