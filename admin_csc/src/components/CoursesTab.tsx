import React, { useState } from 'react';
import { Plus, Edit2, Search } from 'lucide-react';
import type { CourseItem, User } from '../types';

interface CoursesTabProps {
  courses: CourseItem[];
  coursesLoading: boolean;
  hasMoreCourses?: boolean;
  loadMore?: () => void;
  currentUser: User | null;
  onAddCourse: () => void;
  onEditCourse: (course: CourseItem) => void;
}

const CoursesTab: React.FC<CoursesTabProps> = ({
  courses,
  coursesLoading,
  hasMoreCourses,
  loadMore,
  currentUser,
  onAddCourse,
  onEditCourse
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCourses = courses.filter(course => 
    course.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (course.description && course.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (coursesLoading) {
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
          <h1 className="page-title">Course Catalog</h1>
          <p className="page-subtitle">Configure syllabus, durations, hours and topic structures.</p>
        </div>
        <button className="tab-button active" onClick={onAddCourse} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Plus size={14} /> Add New Course
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
          <input 
            type="text" 
            placeholder="Search courses by name or description..." 
            className="glass-input" 
            style={{ width: '100%', paddingLeft: '38px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>
      
      {/* COURSE TILES GRID */}
      {coursesLoading ? (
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
          {filteredCourses.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No courses found matching your search.
            </div>
          ) : (
            filteredCourses.map(course => (
            <div className="glass-panel" key={course.id} style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', color: course.status === 'Active' ? 'var(--success)' : 'var(--danger)', fontWeight: '600' }}>
                    {course.status}
                  </span>
                  {currentUser?.role === 'Admin' && (
                    <button 
                      type="button"
                      onClick={() => onEditCourse(course)} 
                      style={{ 
                        background: 'none', 
                        border: 'none', 
                        color: 'var(--text-secondary)', 
                        cursor: 'pointer', 
                        padding: '2px', 
                        display: 'flex', 
                        alignItems: 'center', 
                        transition: 'color 0.2s' 
                      }}
                      onMouseOver={(e) => (e.currentTarget.style.color = 'var(--primary)')}
                      onMouseOut={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
                      title="Edit Course"
                    >
                      <Edit2 size={12} />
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
          )))}
        </div>
      )}

      {/* Load More Button */}
      {!coursesLoading && hasMoreCourses && !searchQuery && (
        <div style={{ textAlign: 'center', marginTop: '24px', marginBottom: '24px' }}>
          <button 
            className="btn-secondary" 
            onClick={loadMore}
            style={{ minWidth: '200px' }}
          >
            Load More Courses
          </button>
        </div>
      )}
      
      {coursesLoading && courses.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: '24px', padding: '20px', color: 'var(--text-muted)' }}>
          <div className="loader" style={{ margin: '0 auto 12px' }}></div>
          Loading more courses...
        </div>
      )}
    </div>
  );
};

export default CoursesTab;
