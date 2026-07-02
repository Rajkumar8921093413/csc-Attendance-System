import React, { useState, useEffect } from 'react';
import { DollarSign, Search, Filter } from 'lucide-react';
import { feeService } from '../services/feeService';
import PaymentModal from './PaymentModal';

interface FeeRecord {
  id: number;
  student: {
    first_name: string;
    last_name: string;
    student_code: string;
  };
  package: {
    package_name: string;
  };
  total_amount: string;
  discount: string;
  final_amount: string;
  paid_amount: string;
  pending_amount: string;
  payment_status: 'Paid' | 'Partial' | 'Pending';
  created_at: string;
}

const FeesTab: React.FC = () => {
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFee, setSelectedFee] = useState<FeeRecord | null>(null);

  const fetchFees = async () => {
    try {
      setLoading(true);
      const data = await feeService.getFees();
      setFees(data);
    } catch (err) {
      console.error('Failed to fetch fees', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const filteredFees = fees.filter(fee => {
    const studentName = `${fee.student?.first_name} ${fee.student?.last_name}`.toLowerCase();
    const studentCode = fee.student?.student_code?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    return studentName.includes(q) || studentCode.includes(q);
  });

  const getStatusBadge = (status: string) => {
    if (status === 'Paid') return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>Paid</span>;
    if (status === 'Partial') return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-orange)' }}>Partial</span>;
    return <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)' }}>Pending</span>;
  };

  return (
    <div style={{ padding: '32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '700', margin: '0 0 8px 0', color: 'var(--text-primary)' }}>Fees Management</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Track student fee ledgers and collect payments.</p>
        </div>
      </div>

      {/* Header Actions */}
      <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '16px', flex: 1 }}>
          <div className="search-bar" style={{ flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search by student name or code..." 
              style={{ background: 'none', border: 'none', color: 'var(--text-primary)', outline: 'none', width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={18} /> Filter Status
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-glass)', backgroundColor: 'rgba(255, 255, 255, 0.02)' }}>
              <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '13px' }}>Student</th>
              <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '13px' }}>Package</th>
              <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '13px' }}>Total Amount</th>
              <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '13px' }}>Paid</th>
              <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '13px' }}>Pending</th>
              <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '13px' }}>Status</th>
              <th style={{ padding: '16px 20px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '13px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading fee records...
                </td>
              </tr>
            ) : filteredFees.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No fee records found.
                </td>
              </tr>
            ) : (
              filteredFees.map(fee => (
                <tr key={fee.id} style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s ease' }} className="hover-row">
                  <td style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{fee.student?.first_name} {fee.student?.last_name}</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{fee.student?.student_code}</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{fee.package?.package_name}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>₹{fee.final_amount}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--success)' }}>₹{fee.paid_amount}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--accent-pink)', fontWeight: '600' }}>₹{fee.pending_amount}</td>
                  <td style={{ padding: '16px 20px' }}>
                    {getStatusBadge(fee.payment_status)}
                  </td>
                  <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                    {fee.payment_status !== 'Paid' && (
                      <button 
                        onClick={() => setSelectedFee(fee)}
                        className="btn-primary" 
                        style={{ padding: '6px 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <DollarSign size={14} /> Collect
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedFee && (
        <PaymentModal 
          feeId={selectedFee.id}
          studentName={`${selectedFee.student?.first_name} ${selectedFee.student?.last_name}`}
          pendingAmount={Number(selectedFee.pending_amount)}
          onClose={() => setSelectedFee(null)}
          onSuccess={() => {
            setSelectedFee(null);
            fetchFees();
          }}
        />
      )}
    </div>
  );
};

export default FeesTab;
