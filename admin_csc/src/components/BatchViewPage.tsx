import React, { useState } from 'react';
import { ArrowLeft, Users, Building, Clock, UserSquare2 } from 'lucide-react';
import App3DIcon from './App3DIcon';
import ConfirmDialog from './ConfirmDialog';

interface BatchViewPageProps {
  batch: any;
  onBack: () => void;
  currentUser?: any;
  onEdit?: (batch: any) => void;
  onDelete?: (batch: any) => Promise<void>;
}

const BatchViewPage: React.FC<BatchViewPageProps> = ({
  batch,
  onBack,
  currentUser,
  onEdit,
  onDelete,
}) => {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!batch) return null;

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (!currentUser) return false;
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const buildDeleteMessage = (): string => {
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
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      await onDelete(batch);
      setConfirmDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return '';
    if (timeString.includes('AM') || timeString.includes('PM')) return timeString;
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0 }}>
          <button type="button" onClick={onBack} className="glass-btn" style={{ borderRadius: '50%', width: '40px', height: '40px', padding: 0 }} aria-label="Back to batches">
            <ArrowLeft size={18} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
                <App3DIcon name="school" size={28} />
              </span>
              <h2 className="page-title" style={{ margin: 0 }}>{batch.batch_name}</h2>
              <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: getStatusColor(batch.status), background: 'var(--bg-card)', border: '1px solid var(--border-glass)', padding: '4px 10px', borderRadius: '12px' }}>
                {batch.status}
              </span>
            </div>
            <p className="page-subtitle">Detailed operational overview and enrolled students.</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {onEdit && checkPermission('batches', 'edit') && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onEdit(batch)}
            >
              <App3DIcon name="edit" size={15} />
              <span>Edit Batch</span>
            </button>
          )}
          {onDelete && checkPermission('batches', 'delete') && (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <App3DIcon name="trash" size={15} />
              <span>Delete Batch</span>
            </button>
          )}
        </div>
      </div>

      <div className="responsive-grid-2" style={{ gap: '24px', marginBottom: '24px' }}>
        
        {/* Academic Details Card */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <App3DIcon name="books" size={18} />
            Academic Details
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Associated Course</div>
              <div style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: '500' }}>{batch.course?.course_name || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Assigned Trainer</div>
              <div style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <UserSquare2 size={16} />
                {batch.trainer?.name || 'Unassigned'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Facility / Room</div>
              <div style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building size={16} />
                {batch.room_name || 'N/A'}
              </div>
            </div>
          </div>
        </div>

        {/* Schedule Details Card */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <App3DIcon name="calendar" size={18} />
            Schedule Details
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="responsive-grid-2" style={{ gap: '16px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Start Date</div>
                <div style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: '500' }}>
                  {batch.start_date ? new Date(batch.start_date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'N/A'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>End Date</div>
                <div style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: '500' }}>
                  {batch.end_date ? new Date(batch.end_date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Ongoing'}
                </div>
              </div>
            </div>
            
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Daily Timings</div>
              <div style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={16} />
                {formatTime(batch.start_time)} - {formatTime(batch.end_time)}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '4px' }}>Student Capacity</div>
              <div style={{ fontSize: '15px', color: 'var(--text-primary)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={16} />
                {batch.students?.length || 0} / {batch.max_students} Enrolled
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Students List */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Users size={18} className="text-primary" />
          Enrolled Students ({batch.students?.length || 0})
        </h3>

        {!batch.students || batch.students.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            No students have been assigned to this batch yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
            {batch.students.map((student: any) => {
              const studentFullName = `${student.first_name || ''} ${student.last_name || ''}`.trim() || 'Student';
              const parts = studentFullName.split(/\s+/).filter(Boolean);
              const studentInitials =
                parts.length >= 2
                  ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
                  : (parts[0]?.slice(0, 2) || 'S').toUpperCase();
              return (
                <div key={student.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '10px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(56, 189, 248, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontWeight: '700', fontSize: '14px' }}>
                    {studentInitials}
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentFullName}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{student.student_code}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        title="Delete Batch"
        message={buildDeleteMessage()}
        confirmLabel="Delete Permanently"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setConfirmDeleteOpen(false);
        }}
      />

    </div>
  );
};

export default BatchViewPage;
