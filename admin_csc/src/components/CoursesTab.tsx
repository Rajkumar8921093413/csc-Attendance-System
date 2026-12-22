import React, { useState, useEffect, useRef } from 'react';
import { LayoutGrid, List as ListIcon } from 'lucide-react';
import App3DIcon from './App3DIcon';
import type { CourseItem, User } from '../types';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';
import TableSkeleton from './TableSkeleton';

interface CoursesTabProps {
  courses: CourseItem[];
  coursesLoading: boolean;
  hasMoreCourses?: boolean;
  loadMore?: () => void;
  currentUser: User | null;
  onAddCourse: () => void;
  onEditCourse: (course: CourseItem) => void;
  courseStats?: { total: number, active: number, inactive: number };
  onSearch?: (query: string) => void;
}

const CoursesTab: React.FC<CoursesTabProps> = ({
  courses,
  coursesLoading,
  hasMoreCourses,
  loadMore,
  currentUser,
  onAddCourse,
  onEditCourse,
  courseStats,
  onSearch
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('newest');
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(
    tableCardRef,
    tableScrollRef,
    viewMode === 'list' && !coursesLoading && courses.length > 0
  );

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: Boolean(hasMoreCourses),
    isLoading: coursesLoading,
    onLoadMore: loadMore,
    enabled: !searchQuery,
    rootRef: viewMode === 'list' ? tableScrollRef : undefined,
    rootMargin: '160px',
  });

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  useEffect(() => {
    if (!onSearch) return;
    const timeoutId = setTimeout(() => {
      onSearch(searchQuery);
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, onSearch]);

  const filteredCourses = [...courses].sort((a, b) => {
    switch (sortBy) {
      case 'name-asc':
        return a.name.localeCompare(b.name);
      case 'name-desc':
        return b.name.localeCompare(a.name);
      case 'hours-desc':
        return (b.hours || 0) - (a.hours || 0);
      case 'hours-asc':
        return (a.hours || 0) - (b.hours || 0);
      case 'newest':
      default:
        // Assuming newer courses are added at the end, or IDs are sequential/time-based
        // If IDs are numeric strings:
        if (!isNaN(Number(a.id)) && !isNaN(Number(b.id))) {
            return Number(b.id) - Number(a.id);
        }
        return b.id.localeCompare(a.id);
    }
  });

  return (
    <div className="page-transition">
      <div className="page-title-section">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="books" size={28} />
            </span>
            <span>Course Catalog</span>
          </h1>
          <p className="page-subtitle">Configure syllabus, durations, hours and topic structures.</p>
        </div>
        {checkPermission('courses', 'add') && (
          <button className="tab-button active" onClick={onAddCourse} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <App3DIcon name="plus" size={16} /> Add New Course
          </button>
        )}
      </div>

      {/* STATS CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '20px', marginBottom: '24px' }}>
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--primary-muted)' }}>
            <App3DIcon name="books" size={30} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Total Courses</div>
            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>{courseStats?.total || 0}</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--success-badge-bg)' }}>
            <App3DIcon name="ok" size={30} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Active Courses</div>
            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>{courseStats?.active || 0}</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--danger-badge-bg)' }}>
            <App3DIcon name="error" size={30} />
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Inactive Courses</div>
            <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>{courseStats?.inactive || 0}</div>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '12px', marginBottom: '24px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <App3DIcon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input 
            type="text" 
            placeholder="Search courses by name or description..." 
            className="glass-input" 
            style={{ width: '100%', paddingLeft: '38px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div style={{ position: 'relative' }}>
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="glass-input"
            style={{ appearance: 'none', paddingRight: '32px', minWidth: '160px', cursor: 'pointer' }}
          >
            <option value="newest">Newest Added</option>
            <option value="name-asc">Course Name (A-Z)</option>
            <option value="name-desc">Course Name (Z-A)</option>
            <option value="hours-desc">Highest Hours</option>
            <option value="hours-asc">Lowest Hours</option>
          </select>
          <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', flexDirection: 'column', gap: '2px', color: 'var(--text-muted)' }}>
             <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </div>
        </div>
        <div style={{ display: 'flex', background: 'var(--bg-main)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
          <button 
            onClick={() => setViewMode('grid')}
            style={{ 
              padding: '6px 12px', 
              borderRadius: '6px', 
              border: 'none', 
              background: viewMode === 'grid' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'grid' ? 'var(--btn-primary-text)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            <LayoutGrid size={14} /> Grid
          </button>
          <button 
            onClick={() => setViewMode('list')}
            style={{ 
              padding: '6px 12px', 
              borderRadius: '6px', 
              border: 'none', 
              background: viewMode === 'list' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'list' ? 'var(--btn-primary-text)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: '600',
              transition: 'all 0.2s'
            }}
          >
            <ListIcon size={14} /> List
          </button>
        </div>
      </div>
      
      {/* COURSES DISPLAY */}
      {coursesLoading && courses.length === 0 && viewMode === 'grid' ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '16px' }}>
          <div className="pulse-indicator" style={{ 
            width: '48px', 
            height: '48px', 
            borderRadius: '50%', 
            border: '3px solid var(--border-glass-hover)', 
            borderTopColor: 'var(--primary)', 
            animation: 'spin 1s linear infinite' 
          }}></div>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500', letterSpacing: '0.5px' }}>
            Fetching Course Catalog from Database...
          </span>
        </div>
      ) : (
        <>
          {!coursesLoading && filteredCourses.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No courses found matching your search.
            </div>
          ) : viewMode === 'grid' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
              {filteredCourses.map(course => (
                <div className="glass-panel" key={course.id} style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: course.status === 'Active' ? 'var(--success)' : 'var(--danger)', fontWeight: '600' }}>
                        {course.status}
                      </span>
                      {checkPermission('courses', 'edit') && (
                        <button 
                          type="button"
                          onClick={() => onEditCourse(course)} 
                          style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center', transition: 'color 0.2s' }}
                          onMouseOver={(e) => (e.currentTarget.style.color = 'var(--primary)')}
                          onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
                          title="Edit Course"
                        >
                          <App3DIcon name="edit" size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-primary)' }}>{course.name}</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px', minHeight: '36px' }}>{course.description}</p>
                  
                  <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '16px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <div><span style={{ color: 'var(--text-muted)' }}>Duration:</span> <span style={{ fontWeight: '600' }}>{course.duration}</span></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Daily Hours:</span> <span style={{ fontWeight: '600' }}>{course.hours} Hrs/Day</span></div>
                  </div>

                  {/* Topics breakdown */}
                  <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-glass)', padding: '12px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>Topics Curriculum</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {course.topics.map(t => (
                        <span key={t} style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'var(--border-glass)', color: 'var(--text-secondary)' }}>{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div ref={tableCardRef} className="glass-panel sticky-table-card">
              <div
                ref={tableScrollRef}
                className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
              >
              <table className="glass-table sticky-header-table" style={{ minWidth: '720px' }}>
                <thead>
                  <tr className="sticky-col-header-row">
                    <th style={{ width: '50px' }}>S.No</th>
                    <th>Course Name</th>
                    <th>Category</th>
                    <th>Duration</th>
                    <th>Daily Hours</th>
                    <th>Topics</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coursesLoading && courses.length === 0 ? (
                    <TableSkeleton rows={6} columns={8} />
                  ) : (
                    filteredCourses.map((course, index) => (
                    <tr key={course.id}>
                      <td style={{ color: 'var(--text-muted)', fontWeight: '600' }}>{index + 1}</td>
                      <td>
                        <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{course.name}</div>
                      </td>
                      <td>{course.category}</td>
                      <td>{course.duration}</td>
                      <td>{course.hours} Hrs/Day</td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '200px' }}>
                          {course.topics.slice(0, 3).map((t, i) => (
                            <span key={i} style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'var(--border-glass)', color: 'var(--text-secondary)' }}>{t}</span>
                          ))}
                          {course.topics.length > 3 && (
                            <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'var(--border-glass)', color: 'var(--text-secondary)' }}>+{course.topics.length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span style={{ 
                          fontSize: '11px', 
                          fontWeight: '600',
                          padding: '4px 8px', 
                          borderRadius: '12px', 
                          background: course.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                          color: course.status === 'Active' ? 'var(--success)' : 'var(--danger)' 
                        }}>
                          {course.status}
                        </span>
                      </td>
                      <td>
                        {checkPermission('courses', 'edit') && (
                          <button 
                            type="button"
                            onClick={() => onEditCourse(course)} 
                            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'color 0.2s' }}
                            onMouseOver={(e) => (e.currentTarget.style.color = 'var(--primary)')}
                            onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
                          >
                            <App3DIcon name="edit" size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                    ))
                  )}
                </tbody>
              </table>

                {hasMoreCourses && !searchQuery && (
                  <div ref={observerTarget} style={{ textAlign: 'center', padding: '14px 16px', color: 'var(--text-muted)' }}>
                    {coursesLoading ? (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                        <span className="spinner spinner-sm" /> Loading more courses...
                      </div>
                    ) : (
                      <span style={{ fontSize: '12px' }}>Scroll for more courses...</span>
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
                  Showing {filteredCourses.length} courses
                </span>
                {!hasMoreCourses && (
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    All courses loaded
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Infinite Scroll Sentinel (Grid mode only; list mode sentinel is inside sticky-table-scroll) */}
      {viewMode === 'grid' && hasMoreCourses && !searchQuery && (
        <div ref={observerTarget} style={{ textAlign: 'center', marginTop: '24px', padding: '16px', color: 'var(--text-muted)' }}>
          {coursesLoading ? (
            <>
              <div className="loader" style={{ margin: '0 auto 10px' }}></div>
              <span style={{ fontSize: '13px' }}>Loading more courses...</span>
            </>
          ) : (
            <span style={{ fontSize: '12px' }}>Scroll for more courses...</span>
          )}
        </div>
      )}
    </div>
  );
};

export default CoursesTab;
