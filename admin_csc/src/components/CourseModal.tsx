import React, { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import type { CourseItem } from '../types';

interface CourseModalProps {
  show: boolean;
  editingCourse: CourseItem | null;
  courses: CourseItem[];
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

const defaultCategories = ['Java', 'Web', 'React', 'Python', 'Mobile'];

const CourseModal: React.FC<CourseModalProps> = ({
  show,
  editingCourse,
  courses,
  onClose,
  onSubmit,
  triggerToast
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Java');
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('3 Months');
  const [hours, setHours] = useState<number>(3);
  const [topics, setTopics] = useState('');

  const uniqueCategories = Array.from(new Set([
    ...defaultCategories,
    ...courses.map(c => c.category)
  ]));

  useEffect(() => {
    if (editingCourse) {
      setName(editingCourse.name);
      setDescription(editingCourse.description);
      setDuration(editingCourse.duration);
      setHours(editingCourse.hours);
      setTopics(editingCourse.topics.join(', '));

      if (defaultCategories.includes(editingCourse.category)) {
        setCategory(editingCourse.category);
        setCustomCategory('');
      } else {
        setCategory('custom');
        setCustomCategory(editingCourse.category);
      }
    } else {
      setName('');
      setCategory('Java');
      setCustomCategory('');
      setDescription('');
      setDuration('3 Months');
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

    const finalCategory = category === 'custom' ? customCategory.trim() : category;
    if (!finalCategory) {
      triggerToast('Please specify a valid category.', 'info');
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
      category: finalCategory,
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="login-form-group">
              <label className="login-label">Category *</label>
              <select 
                className="simulator-select" 
                value={category} 
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (e.target.value !== 'custom') {
                    setCustomCategory('');
                  }
                }}
              >
                {uniqueCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
                <option value="custom">+ Add Custom Category...</option>
              </select>
            </div>
            
            <div className="login-form-group">
              <label className="login-label">Duration *</label>
              <select 
                className="simulator-select" 
                value={duration} 
                onChange={(e) => setDuration(e.target.value)}
              >
                <option value="1 Month">1 Month</option>
                <option value="2 Months">2 Months</option>
                <option value="2.5 Months">2.5 Months</option>
                <option value="3 Months">3 Months</option>
                <option value="4 Months">4 Months</option>
                <option value="6 Months">6 Months</option>
              </select>
            </div>
          </div>

          {category === 'custom' && (
            <div className="login-form-group" style={{ animation: 'slideDown 0.2s ease' }}>
              <label className="login-label">Custom Category Name *</label>
              <input 
                type="text" 
                placeholder="e.g. Cloud Computing" 
                className="glass-input"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                required
              />
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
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
