import React, { useEffect, useRef, useState } from 'react';
import { Search, Plus, Users, UploadCloud } from 'lucide-react';
import ImportStudentsModal from './ImportStudentsModal';
import type { Student, User } from '../types';

interface StudentsTabProps {
  students: Student[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterType: string;
  setFilterType: (type: string) => void;
  currentUser: User | null;
  studentsLoading: boolean;
  hasMoreStudents?: boolean;
  loadMore?: () => void;
  onStudentClick?: (id: string) => void;
  onAddStudent: () => void;
}

const StudentsTab: React.FC<StudentsTabProps> = ({
  students,
  searchQuery,
  setSearchQuery,
  filterType,
  setFilterType,
  currentUser,
  studentsLoading,
  hasMoreStudents,
  loadMore,
  onStudentClick,
  onAddStudent
}) => {
  const observerTarget = useRef<HTMLTableRowElement>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && loadMore) {
          loadMore();
        }
      },
      { threshold: 1.0 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [observerTarget, loadMore]);

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  if (studentsLoading && students.length === 0) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '64px' }}>
        <div className="pulse-indicator" style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
      </div>
    );
  }

  return (
    <div className="page-transition">
      <div className="page-title-section">
        <div>
          <h1 className="page-title">Students Directory</h1>
          <p className="page-subtitle">View, search, filter and manage admissions.</p>
        </div>
        {checkPermission('students', 'add') && (
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              className="tab-button" 
              onClick={() => setShowImportModal(true)} 
              style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--primary)' }}
            >
              <UploadCloud size={16} /> Import Data
            </button>
            <button 
              className="tab-button active" 
              onClick={onAddStudent} 
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Plus size={16} /> New Admission
            </button>
          </div>
        )}
      </div>

      {/* SEARCH & FILTERS */}
      <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
          <input 
            type="text" 
            placeholder="Search by name, enrollment no (e.g. 7526) or common ent no (e.g. O127...)" 
            className="glass-input" 
            style={{ width: '100%', paddingLeft: '38px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className={`tab-button ${filterType === 'All' ? 'active' : ''}`} onClick={() => setFilterType('All')}>All Categories</button>
          <button className={`tab-button ${filterType === 'School' ? 'active' : ''}`} onClick={() => setFilterType('School')}>School</button>
          <button className={`tab-button ${filterType === 'College' ? 'active' : ''}`} onClick={() => setFilterType('College')}>College</button>
          <button className={`tab-button ${filterType === 'Employee' ? 'active' : ''}`} onClick={() => setFilterType('Employee')}>Employee</button>
        </div>
      </div>

      {/* STUDENTS TABLE */}
      {students.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Users size={48} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Students Enrolled</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            There are no student records in the database. Create your first student profile to begin tracking attendance, fees, and batch assignments.
          </p>
          {checkPermission('students', 'add') && (
            <button className="tab-button active" onClick={onAddStudent} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={16} /> Create First Student
            </button>
          )}
        </div>
      ) : (
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-glass)' }}>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>S.No</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Student Code</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Full Name</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Category</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Institute/Company</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Sub Details</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Contact No</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Enrolled Package</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Status</th>
              <th style={{ padding: '16px 20px', textAlign: 'left', fontWeight: '700', color: 'var(--text-muted)' }}>Certificate</th>
            </tr>
          </thead>
          <tbody>
            {students.map((stu, index) => (
                <tr 
                  key={stu.id} 
                  style={{ borderBottom: '1px solid var(--border-glass)', transition: 'background 0.2s', cursor: 'pointer' }} 
                  className="activity-row-tr"
                  onClick={() => onStudentClick && onStudentClick(stu.id)}
                >
                  <td style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontWeight: '600' }}>{index + 1}</td>
                  <td style={{ padding: '16px 20px' }}>
                    <div style={{ fontWeight: '700', color: 'var(--primary)' }}>{stu.code}</div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                      {stu.enrollment_no && (
                        <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--accent-cyan)', background: 'rgba(6, 182, 212, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                          {stu.enrollment_no}
                        </div>
                      )}
                      {stu.common_ent_no && (
                        <div style={{ fontSize: '11px', fontWeight: '600', color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                          {stu.common_ent_no}
                        </div>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '16px 20px', fontWeight: '600', color: 'var(--text-primary)' }}>{stu.name}</td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600',
                      backgroundColor: stu.type === 'School' ? 'rgba(236,72,153,0.1)' : stu.type === 'College' ? 'rgba(6,182,212,0.1)' : 'rgba(16,185,129,0.1)',
                      color: stu.type === 'School' ? 'var(--secondary)' : stu.type === 'College' ? 'var(--accent-cyan)' : 'var(--success)'
                    }}>
                      {stu.type}
                    </span>
                  </td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{stu.schoolCollegeCompany}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-muted)' }}>{stu.detail}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{stu.mobile}</td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-primary)', fontWeight: '500' }}>{stu.package}</td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '4px', 
                      color: stu.status === 'Completed' ? 'var(--accent-purple)' : stu.status === 'Transfer' ? 'var(--accent-orange)' : stu.status === 'Dropout' ? 'var(--accent-pink)' : stu.status === 'Active' ? 'var(--success)' : 'var(--text-muted)', 
                      fontWeight: '600', 
                      fontSize: '12px',
                      background: stu.status === 'Completed' ? 'rgba(168, 85, 247, 0.1)' : stu.status === 'Transfer' ? 'rgba(245, 158, 11, 0.1)' : stu.status === 'Dropout' ? 'rgba(239, 68, 68, 0.1)' : stu.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                      padding: '4px 8px',
                      borderRadius: '6px'
                    }}>
                      <span style={{ 
                        width: '6px', 
                        height: '6px', 
                        borderRadius: '50%', 
                        backgroundColor: stu.status === 'Completed' ? 'var(--accent-purple)' : stu.status === 'Transfer' ? 'var(--accent-orange)' : stu.status === 'Dropout' ? 'var(--accent-pink)' : stu.status === 'Active' ? 'var(--success)' : 'var(--text-muted)' 
                      }}></span>
                      {stu.status}
                    </span>
                  </td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '4px', 
                      color: stu.certificate_status === 'Issued' ? 'var(--success)' : 'var(--text-muted)', 
                      fontWeight: '600', 
                      fontSize: '12px',
                      background: stu.certificate_status === 'Issued' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      border: stu.certificate_status === 'Issued' ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid transparent'
                    }}>
                      {stu.certificate_status === 'Issued' ? '✓ Issued' : 'Pending'}
                    </span>
                  </td>
                </tr>
            ))}
            {/* Infinite Scroll Observer Target */}
            {hasMoreStudents && (
              <tr ref={observerTarget}>
                <td colSpan={10} style={{ padding: '16px', textAlign: 'center' }}>
                  {studentsLoading ? (
                    <div className="pulse-indicator" style={{ display: 'inline-block', width: '20px', height: '20px', borderRadius: '50%', border: '2px solid rgba(56, 189, 248, 0.2)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
                  ) : (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Scroll for more...</span>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      )}
      {showImportModal && (
        <ImportStudentsModal 
          onClose={() => setShowImportModal(false)}
          onSuccess={() => {
            setShowImportModal(false);
            window.location.reload();
          }}
          triggerToast={(msg) => {
             // Basic fallback toast, since triggerToast is not in StudentsTab props
             alert(msg);
          }}
        />
      )}
    </div>
  );
};

export default StudentsTab;
