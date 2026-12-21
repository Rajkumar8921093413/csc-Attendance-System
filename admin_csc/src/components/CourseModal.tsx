import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, BookOpen } from 'lucide-react';
import type { CourseItem } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useFormHotkeys } from '../hooks/useFormHotkeys';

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
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  useEscapeKey(show, onClose);
  useFormHotkeys({
    isOpen: show,
    onSubmit: () => formRef.current?.requestSubmit(),
  });

  useEffect(() => {
    if (show) {
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [show, editingCourse]);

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
    <div className="forgot-overlay" style={{ padding: '16px' }}>
      <div className="modern-modal-shell page-transition" style={{ maxWidth: '520px' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="modern-modal-icon">
              <BookOpen size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {editingCourse ? 'Edit Course Details' : 'Add New Course'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                Configure duration, daily hours, and curriculum topics.
              </p>
            </div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close course modal">
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="login-form-group">
              <label className="login-label">Course Name <span className="required-star">*</span></label>
              <input 
                ref={nameInputRef}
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
                <label className="login-label">Duration <span className="required-star">*</span></label>
                <input 
                  type="text" 
                  placeholder="e.g. 45 Days, 3 Months" 
                  className="glass-input"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  required
                />
              </div>

              <div className="login-form-group">
                <label className="login-label">Daily Hours (Hours/Day) <span className="required-star">*</span></label>
                <input 
                  type="number" 
                  placeholder="e.g. 3" 
                  className="glass-input"
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <div className="login-form-group">
              <label className="login-label">Description <span className="required-star">*</span></label>
              <textarea 
                placeholder="Enter a brief syllabus outline..." 
                className="glass-input"
                style={{ minHeight: '64px', resize: 'vertical' }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="login-form-group">
              <label className="login-label">Topics Curriculum <span className="required-star">*</span> (Comma-separated)</label>
              <input 
                type="text" 
                placeholder="e.g. OOP, Collections, Multi-threading, JPA, API" 
                className="glass-input"
                value={topics}
                onChange={(e) => setTopics(e.target.value)}
                required
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Enter topics separated by commas (e.g. Loop, Array, Class)</span>
            </div>
          </div>

          <div className="modern-modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary">
              <span>Cancel</span>
              <kbd className="kbd-hint">Esc</kbd>
            </button>
            <button type="submit" className="btn-primary">
              <Plus size={16} />
              <span>{editingCourse ? 'Save Changes' : 'Create & Publish Course'}</span>
              <kbd className="kbd-hint">Ctrl ↵</kbd>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CourseModal;
