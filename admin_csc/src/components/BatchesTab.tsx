import React from 'react';
import { FolderGit2, Plus, Calendar, Clock, Users, Building } from 'lucide-react';

interface BatchesTabProps {
  batches: any[];
  batchesLoading: boolean;
  onAddBatchTrigger: () => void;
  onEditBatchTrigger: (batch: any) => void;
  onViewBatchTrigger: (batch: any) => void;
}

const BatchesTab: React.FC<BatchesTabProps> = ({ 
  batches, 
  batchesLoading, 
  onAddBatchTrigger, 
  onEditBatchTrigger,
  onViewBatchTrigger
}) => {
  
  if (batchesLoading) {
    return (
      <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div className="pulse-indicator" style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
        <p style={{ marginTop: '16px', color: 'var(--text-muted)' }}>Loading operational batches...</p>
      </div>
    );
  }

  const formatTime = (timeString: string) => {
    // If it's already "10:00 AM" format, just return it
    if (timeString.includes('AM') || timeString.includes('PM')) return timeString;
    // Otherwise it's likely "10:00:00" from SQL, convert it
    try {
      const [hour, minute] = timeString.split(':');
      const h = parseInt(hour, 10);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const formattedHour = h % 12 || 12;
      return `${formattedHour}:${minute} ${ampm}`;
    } catch {
      return timeString;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'var(--success)';
      case 'Upcoming': return 'var(--primary)';
      case 'Completed': return 'var(--text-muted)';
      case 'Cancelled': return 'var(--danger)';
      default: return 'var(--text-secondary)';
    }
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '40px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FolderGit2 className="text-primary" />
            Operational Batches
          </h2>
          <p className="page-subtitle">Manage class schedules, trainers, and student capacity.</p>
        </div>
        <button className="tab-button active" onClick={onAddBatchTrigger} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={16} /> New Batch
        </button>
      </div>

      {batches.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <FolderGit2 size={48} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Batches Configured</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            Create your first batch to start assigning students to packages and scheduling trainers.
          </p>
          <button className="tab-button active" onClick={onAddBatchTrigger} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={16} /> Create First Batch
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '24px' }}>
          {batches.map(batch => (
            <div key={batch.id} className="glass-panel" style={{ padding: '24px', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              
              {/* Status Indicator */}
              <div style={{ position: 'absolute', top: 0, right: 0, padding: '6px 12px', background: `rgba(255,255,255,0.05)`, borderBottomLeftRadius: '10px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.5px', textTransform: 'uppercase', color: getStatusColor(batch.status), borderBottom: `1px solid rgba(255,255,255,0.05)`, borderLeft: `1px solid rgba(255,255,255,0.05)` }}>
                {batch.status}
              </div>

              {/* Title & Package */}
              <div style={{ marginBottom: '20px', paddingRight: '70px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                  {batch.batch_name}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: '600' }}>
                  {batch.package?.package_name || 'Unknown Package'}
                </p>
              </div>

              {/* Details Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', flex: 1, marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <Users size={16} style={{ color: 'var(--text-muted)', marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Trainer</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '500' }}>{batch.trainer?.name || 'Unassigned'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <Building size={16} style={{ color: 'var(--text-muted)', marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Room</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '500' }}>{batch.room_name || 'N/A'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <Clock size={16} style={{ color: 'var(--text-muted)', marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Timings</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '500' }}>
                      {formatTime(batch.start_time)} - {formatTime(batch.end_time)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <Calendar size={16} style={{ color: 'var(--text-muted)', marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Schedule</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '500' }}>
                      {batch.start_date ? new Date(batch.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''} 
                      {' → '} 
                      {batch.end_date ? new Date(batch.end_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' }) : 'Ongoing'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress & Actions */}
              <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-glass)', paddingTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(56, 189, 248, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontSize: '12px', fontWeight: '700' }}>
                    0 {/* Pending relationship fetch for count */}
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/ {batch.max_students} Students</span>
                </div>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="tab-button" onClick={() => onViewBatchTrigger(batch)} style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    View
                  </button>
                  <button className="tab-button active" onClick={() => onEditBatchTrigger(batch)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                    Edit
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default BatchesTab;
