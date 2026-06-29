import React from 'react';
import { Plus, Edit2 } from 'lucide-react';
import type { CourseItem, User } from '../types';

interface CoursesTabProps {
  courses: CourseItem[];
  coursesLoading: boolean;
  currentUser: User | null;
  onAddCourse: () => void;
  onEditCourse: (course: CourseItem) => void;
}

const CoursesTab: React.FC<CoursesTabProps> = ({
  courses,
  coursesLoading,
  currentUser,
  onAddCourse,
  onEditCourse
}) => {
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
          {courses.map(course => (
            <div className="glass-panel" key={course.id} style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div style={{ 
                  padding: '8px 12px', 
                  borderRadius: '8px', 
                  background: course.category.toLowerCase() === 'java' ? 'rgba(139,92,246,0.1)' : 
                              course.category.toLowerCase() === 'web' ? 'rgba(236,72,153,0.1)' : 'rgba(6,182,212,0.1)', 
                  color: course.category.toLowerCase() === 'java' ? 'var(--primary)' : 
                         course.category.toLowerCase() === 'web' ? 'var(--secondary)' : 'var(--accent-cyan)', 
                  fontWeight: '800', 
                  fontSize: '12px',
                  textTransform: 'uppercase'
                }}>
                  {course.category}
                </div>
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
          ))}
        </div>
      )}
    </div>
  );
};

export default CoursesTab;
