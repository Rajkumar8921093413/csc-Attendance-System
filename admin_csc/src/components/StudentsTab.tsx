import React, { useRef } from 'react';
import App3DIcon from './App3DIcon';
import AppLoader from './AppLoader';
import type { Student, User } from '../types';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';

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
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(
    tableCardRef,
    tableScrollRef,
    !studentsLoading && students.length > 0
  );

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: Boolean(hasMoreStudents),
    isLoading: studentsLoading,
    onLoadMore: loadMore,
    rootRef: tableScrollRef,
    rootMargin: '160px',
  });

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  if (studentsLoading && students.length === 0) {
    return <AppLoader variant="section" label="Loading students directory..." minHeight="320px" />;
  }

  return (
    <div className="page-transition">
      <div className="page-title-section">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="conference-call" size={28} />
            </span>
            <span>Students Directory</span>
          </h1>
          <p className="page-subtitle">View, search, filter and manage admissions.</p>
        </div>
        {checkPermission('students', 'add') && (
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              className="tab-button active" 
              onClick={onAddStudent} 
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <App3DIcon name="plus" size={16} /> New Admission
            </button>
          </div>
        )}
      </div>

      {/* SEARCH & FILTERS */}
      <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <App3DIcon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input 
            type="text" 
            placeholder="Search by name, enrollment no (e.g. 7526) or common ent no (e.g. O127...)" 
            className="glass-input" 
            style={{ width: '100%', paddingLeft: '38px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className={`tab-button ${filterType === 'All' ? 'active' : ''}`} onClick={() => setFilterType('All')}>All Categories</button>
          <button className={`tab-button ${filterType === 'School' ? 'active' : ''}`} onClick={() => setFilterType('School')}>School</button>
          <button className={`tab-button ${filterType === 'College' ? 'active' : ''}`} onClick={() => setFilterType('College')}>College</button>
          <button className={`tab-button ${filterType === 'Employee' ? 'active' : ''}`} onClick={() => setFilterType('Employee')}>Employee</button>
        </div>
      </div>

      {/* STUDENTS TABLE */}
      {students.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <App3DIcon name="conference-call" size={50} style={{ marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Students Enrolled</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            There are no student records in the database. Create your first student profile to begin tracking attendance, fees, and batch assignments.
          </p>
          {checkPermission('students', 'add') && (
            <button className="tab-button active" onClick={onAddStudent} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <App3DIcon name="plus" size={16} /> Create First Student
            </button>
          )}
        </div>
      ) : (
      <div ref={tableCardRef} className="glass-panel sticky-table-card">
        <div
          ref={tableScrollRef}
          className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
        >
          <table className="glass-table sticky-header-table" style={{ fontSize: '13px', minWidth: '880px' }}>
          <thead>
            <tr className="sticky-col-header-row">
              <th>S.No</th>
              <th>Student Code</th>
              <th>Full Name</th>
              <th>Category</th>
              <th>Institute/Company</th>
              <th>Sub Details</th>
              <th>Contact No</th>
              <th>Enrolled Package</th>
              <th>Status</th>
              <th>Book</th>
              <th className="sticky-action-col">Certificate</th>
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
                    {(() => {
                      const summary = stu.book_summary;
                      const bookStatus = summary?.book_status || stu.book_status || 'Not Issued';
                      const reqCount = summary?.required_count ?? 0;
                      const issuedCount = summary?.issued_count ?? 0;
                      const needsAttention = Boolean(summary?.needs_book_attention);
                      const tooltip = summary?.required_books?.length
                        ? summary.required_books
                            .map((b) => `${b.is_issued ? '✓ Issued' : '✗ Not Issued'}: ${b.name}${b.issued_date ? ` (${b.issued_date})` : ''}`)
                            .join('\n')
                        : undefined;

                      if (bookStatus === 'Issued') {
                        return (
                          <span
                            title={tooltip}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              color: 'var(--success)',
                              fontWeight: 600,
                              fontSize: '12px',
                              background: 'var(--success-badge-bg)',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: '1px solid var(--success-badge-border)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <App3DIcon name="books" size={14} />
                            <span>{reqCount > 0 ? `All Issued (${issuedCount}/${reqCount})` : 'Book Given'}</span>
                          </span>
                        );
                      }

                      if (needsAttention) {
                        return (
                          <span
                            title={tooltip || 'Full fees paid — books pending issuance'}
                            className="book-alert-blink"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              color: 'var(--danger)',
                              fontWeight: 800,
                              fontSize: '11.5px',
                              background: 'var(--danger-badge-bg)',
                              padding: '4px 9px',
                              borderRadius: '6px',
                              border: '1px solid var(--danger)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span className="book-alert-dot" />
                            <span>
                              {reqCount > 0 && issuedCount > 0
                                ? `${issuedCount}/${reqCount} Issued — Pending`
                                : reqCount > 0
                                ? `0/${reqCount} Pending`
                                : 'Book Pending'}
                            </span>
                          </span>
                        );
                      }

                      return (
                        <span
                          title={tooltip}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            color: bookStatus === 'Partial' ? 'var(--warning)' : 'var(--text-muted)',
                            fontWeight: 600,
                            fontSize: '12px',
                            background: bookStatus === 'Partial' ? 'var(--warning-badge-bg)' : 'var(--bg-main)',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: `1px solid ${bookStatus === 'Partial' ? 'var(--warning-badge-border)' : 'var(--border-glass)'}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {reqCount > 0 ? `${issuedCount}/${reqCount} Issued` : 'Not Issued'}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="sticky-action-col" style={{ padding: '16px 20px' }}>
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
                      {stu.certificate_status === 'Issued' ? (
                        <>
                          <App3DIcon name="diploma" size={15} /> Issued
                        </>
                      ) : 'Pending'}
                    </span>
                  </td>
                </tr>
            ))}
          </tbody>
        </table>

          {/* Infinite Scroll Observer Target inside scroll container */}
          {hasMoreStudents && (
            <div ref={observerTarget} style={{ padding: '14px 16px', textAlign: 'center' }}>
              {studentsLoading ? (
                <AppLoader variant="inline" label="Loading more students..." />
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Scroll for more...</span>
              )}
            </div>
          )}
        </div>

        <div
          className="sticky-table-footer"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 18px',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            Showing {students.length} enrolled students
          </span>
          {!hasMoreStudents && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              All students loaded
            </span>
          )}
        </div>
      </div>
      )}
    </div>
  );
};

export default StudentsTab;
