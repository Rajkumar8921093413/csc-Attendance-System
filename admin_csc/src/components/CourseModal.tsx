import React, { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import type { CourseItem } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface CourseModalProps {
  show: boolean;
  editingCourse: CourseItem | null;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    category: string;
    description: string;
    duration: string;
    hours: number;
    topics: string[];
  }) => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const CourseModal: React.FC<CourseModalProps> = ({
  show,
  editingCourse,
  onClose,
  onSubmit,
  triggerToast
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [hours, setHours] = useState<number>(3);
  const [topics, setTopics] = useState('');
  useEscapeKey(show, onClose);

  useEffect(() => {
    if (editingCourse) {
      setName(editingCourse.name);
      setDescription(editingCourse.description);
      setDuration(editingCourse.duration);
      setHours(editingCourse.hours);
      setTopics(editingCourse.topics.join(', '));
    } else {
      setName('');
      setDescription('');
      setDuration('');
      setHours(3);
      setTopics('');
    }
  }, [editingCourse, show]);

  if (!show) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim() || !topics.trim()) {
      triggerToast('Please fill in all required fields.', 'info');
      return;
    }

    const topicsArray = topics
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    if (topicsArray.length === 0) {
      triggerToast('Please specify at least one topic.', 'info');
      return;
    }

    onSubmit({
      name: name.trim(),
      category: 'General',
      description: description.trim(),
      duration,
      hours: Number(hours) || 3,
      topics: topicsArray
    });
  };

  return (
    <div className="forgot-overlay">
      <div className="glass-panel page-transition" style={{ width: '500px', padding: '32px' }}>
        <div className="forgot-header">
          <h3 className="forgot-title">{editingCourse ? 'Edit Course Details' : 'Add New Course'}</h3>
          <button className="forgot-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="login-form" style={{ gap: '14px' }}>
          <div className="login-form-group">
            <label className="login-label">Course Name *</label>
            <input 
              type="text" 
              placeholder="e.g. Advanced Java & Spring Boot" 
              className="glass-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="responsive-grid-2" style={{ gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Duration *</label>
              <input 
                type="text" 
                placeholder="e.g. 45 Days, 3 Months" 
                className="glass-input"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="responsive-grid-2" style={{ gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Daily Hours (Hours/Day) *</label>
              <input 
                type="number" 
                placeholder="e.g. 3" 
                className="glass-input"
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                required
              />
            </div>
            
            <div className="login-form-group">
              <label className="login-label">Status</label>
              <div style={{ color: 'var(--success)', fontWeight: '600', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', height: '40px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }}></span>
                Active (Default)
              </div>
            </div>
          </div>

          <div className="login-form-group">
            <label className="login-label">Description *</label>
            <textarea 
              placeholder="Enter a brief syllabus outline..." 
              className="glass-input"
              style={{ minHeight: '60px', resize: 'vertical' }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="login-form-group">
            <label className="login-label">Topics Curriculum * (Comma-separated)</label>
            <input 
              type="text" 
              placeholder="e.g. OOP, Collections, Multi-threading, JPA, API" 
              className="glass-input"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              required
            />
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Enter topics separated by commas (e.g. Loop, Array, Class)</span>
          </div>

          <button type="submit" className="login-submit-btn" style={{ marginTop: '6px' }}>
            <Plus size={16} />
            <span>{editingCourse ? 'Save Changes' : 'Create & Publish Course'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default CourseModal;
