import React, { useState } from 'react';
import { Calendar, Clock, Users, Building } from 'lucide-react';
import App3DIcon from './App3DIcon';
import CardGridSkeleton from './CardGridSkeleton';
import EmptyState from './EmptyState';
import AppLoader from './AppLoader';
import ConfirmDialog from './ConfirmDialog';

import type { User } from '../types';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';

interface BatchesTabProps {
  batches: any[];
  batchesLoading: boolean;
  hasMoreBatches?: boolean;
  loadMore?: () => void;
  onAddBatchTrigger: () => void;
  onEditBatchTrigger: (batch: any) => void;
  onViewBatchTrigger: (batch: any) => void;
  onDeleteBatchTrigger: (batch: any) => Promise<void>;
  currentUser: User | null;
}

const BatchesTab: React.FC<BatchesTabProps> = ({ 
  batches, 
  batchesLoading, 
  hasMoreBatches,
  loadMore,
  onAddBatchTrigger, 
  onEditBatchTrigger,
  onViewBatchTrigger,
  onDeleteBatchTrigger,
  currentUser
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: Boolean(hasMoreBatches),
    isLoading: batchesLoading,
    onLoadMore: loadMore,
    enabled: !searchQuery,
  });

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const buildDeleteMessage = (batch: any): string => {
    if (!batch) return '';
    const enrolledCount = Number(batch.students?.length ?? 0);
    const attendanceCount = Number(batch.student_attendance_count ?? 0);
    const parts: string[] = [`Are you sure you want to delete "${batch.batch_name}"?`];
    if (enrolledCount > 0) {
      parts.push(
        `${enrolledCount} enrolled student(s) will be unlinked from this batch (student profiles will NOT be deleted).`
      );
    }
    if (attendanceCount > 0) {
      parts.push(
        `WARNING: ${attendanceCount} attendance record(s) linked to this batch will be permanently deleted. If you want to preserve attendance history, edit the batch status to "Completed" or "Cancelled" instead.`
      );
    }
    if (enrolledCount === 0 && attendanceCount === 0) {
      parts.push('This batch has no enrolled students or attendance records and can be safely removed.');
    }
    return parts.join('\n\n');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await onDeleteBatchTrigger(deleteTarget);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (batchesLoading && batches.length === 0) {
    return (
      <div className="fade-in" style={{ paddingBottom: '40px' }}>
        <div className="page-title-section">
          <div>
            <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
                <App3DIcon name="school" size={28} />
              </span>
              <span>Operational Batches</span>
            </h2>
            <p className="page-subtitle">Manage class schedules, trainers, and student capacity.</p>
          </div>
        </div>
        <CardGridSkeleton count={6} columns={3} height={180} />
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

  const processedBatches = [...batches]
    .sort((a, b) => b.id - a.id)
    .filter(batch => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        batch.batch_name?.toLowerCase().includes(q) ||
        batch.course?.course_name?.toLowerCase().includes(q) ||
        batch.trainer?.name?.toLowerCase().includes(q)
      );
    });

  return (
    <div className="fade-in" style={{ paddingBottom: '40px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="school" size={28} />
            </span>
            <span>Operational Batches</span>
          </h2>
          <p className="page-subtitle">Manage class schedules, trainers, and student capacity.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div className="search-bar" style={{ margin: 0, minWidth: '300px', backgroundColor: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', padding: '0 16px', height: '44px' }}>
            <App3DIcon name="search" size={18} />
            <input 
              type="text" 
              placeholder="Search batches..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', width: '100%', padding: '0 12px', outline: 'none' }}
            />
          </div>
          {checkPermission('batches', 'add') && (
            <button className="btn-primary" onClick={onAddBatchTrigger} style={{ height: '44px' }}>
              <App3DIcon name="plus" size={16} /> New Batch
            </button>
          )}
        </div>
      </div>

      {batches.length === 0 ? (
        <div className="glass-panel">
          <EmptyState
            icon="school"
            title="No Batches Configured"
            description="Create your first batch to start assigning students to courses and scheduling trainers."
            actionLabel={checkPermission('batches', 'add') ? 'Create First Batch' : undefined}
            onAction={checkPermission('batches', 'add') ? onAddBatchTrigger : undefined}
          />
        </div>
      ) : processedBatches.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <App3DIcon name="search" size={48} style={{ marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Results Found</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            No batches match your search query "{searchQuery}".
          </p>
          <button className="btn-secondary" onClick={() => setSearchQuery('')}>
            Clear Search
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '24px' }}>
          {processedBatches.map(batch => (
            <div key={batch.id} className="glass-panel" style={{ padding: '24px', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              
              {/* Status Indicator */}
              <div style={{ position: 'absolute', top: 0, right: 0, padding: '6px 12px', background: 'var(--bg-main)', borderBottomLeftRadius: '10px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.5px', textTransform: 'uppercase', color: getStatusColor(batch.status), borderBottom: '1px solid var(--border-glass)', borderLeft: '1px solid var(--border-glass)' }}>
                {batch.status}
              </div>

              {/* Title & Course */}
              <div style={{ marginBottom: '20px', paddingRight: '70px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                  {batch.batch_name}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: '600' }}>
                  {batch.course?.course_name || 'Unknown Course'}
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
                    {batch.students?.length || 0}
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/ {batch.max_students} Students</span>
                </div>
                
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="glass-btn glass-btn-sm"
                    onClick={() => onViewBatchTrigger(batch)}
                  >
                    <App3DIcon name="visible" size={15} />
                    <span>View</span>
                  </button>
                  {checkPermission('batches', 'edit') && (
                    <button
                      type="button"
                      className="btn-primary glass-btn-sm"
                      onClick={() => onEditBatchTrigger(batch)}
                    >
                      <App3DIcon name="edit" size={15} />
                      <span>Edit</span>
                    </button>
                  )}
                  {checkPermission('batches', 'delete') && (
                    <button
                      type="button"
                      className="btn-danger glass-btn-sm"
                      onClick={() => setDeleteTarget(batch)}
                      title="Delete Batch"
                    >
                      <App3DIcon name="trash" size={15} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Infinite Scroll Sentinel */}
      {hasMoreBatches && !searchQuery && (
        <div ref={observerTarget} style={{ textAlign: 'center', marginTop: '24px', padding: '16px', color: 'var(--text-muted)' }}>
          {batchesLoading ? (
            <AppLoader variant="inline" label="Loading more batches..." />
          ) : (
            <span style={{ fontSize: '12px' }}>Scroll for more batches...</span>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Batch"
        message={buildDeleteMessage(deleteTarget)}
        confirmLabel="Delete Permanently"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />

    </div>
  );
};

export default BatchesTab;
