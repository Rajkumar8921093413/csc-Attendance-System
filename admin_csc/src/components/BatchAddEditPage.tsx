import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, AlertTriangle } from 'lucide-react';
import { batchService } from '../services/batchService';
import SearchableSelect from './SearchableSelect';

import { courseService } from '../services/courseService';
import { staffService } from '../services/staffService';

interface BatchAddEditPageProps {
  editingBatch: any | null;
  onBack: () => void;
  onSubmit: (batchData: any) => Promise<void>;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const BatchAddEditPage: React.FC<BatchAddEditPageProps> = ({ 
  editingBatch, 
  onBack, 
  onSubmit, 
  triggerToast 
}) => {
  const [courses, setCourses] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [staffSearchTerm, setStaffSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    batch_name: '',
    course_id: '',
    trainer_id: '',
    room_name: '',
    start_date: '',
    end_date: '',
    start_time: '',
    end_time: '',
    max_students: 30,
    status: 'Upcoming'
  });

  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await courseService.getCoursesList(courseSearchTerm);
        if (editingBatch && editingBatch.course && !res.some(c => c.id.toString() === editingBatch.course_id.toString())) {
          res.unshift({ id: editingBatch.course.id.toString(), name: editingBatch.course.course_name });
        }
        setCourses(res);
      } catch (err) {
        console.error("Failed to fetch courses", err);
      }
    };
    const timer = setTimeout(fetchCourses, 300);
    return () => clearTimeout(timer);
  }, [courseSearchTerm, editingBatch]);

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const res = await staffService.getStaffList(staffSearchTerm);
        if (editingBatch && editingBatch.trainer && !res.some(s => s.id.toString() === editingBatch.trainer_id.toString())) {
          res.unshift({ 
            id: editingBatch.trainer.id.toString(), 
            name: editingBatch.trainer.name, 
            code: '',
            status: 'Active',
            shift_time_from: '',
            shift_time_to: ''
          });
        }
        setStaff(res);
      } catch (err) {
        console.error("Failed to fetch staff", err);
      }
    };
    const timer = setTimeout(fetchStaff, 300);
    return () => clearTimeout(timer);
  }, [staffSearchTerm, editingBatch]);

  useEffect(() => {
    if (editingBatch) {
      setFormData({
        batch_name: editingBatch.batch_name || '',
        course_id: editingBatch.course_id?.toString() || '',
        trainer_id: editingBatch.trainer_id?.toString() || '',
        room_name: editingBatch.room_name || '',
        start_date: editingBatch.start_date ? new Date(editingBatch.start_date).toISOString().split('T')[0] : '',
        end_date: editingBatch.end_date ? new Date(editingBatch.end_date).toISOString().split('T')[0] : '',
        start_time: editingBatch.start_time || '',
        end_time: editingBatch.end_time || '',
        max_students: editingBatch.max_students || 30,
        status: editingBatch.status || 'Upcoming'
      });
      if (editingBatch.students) {
        setSelectedStudentIds(editingBatch.students.map((s: any) => s.id));
      }
    } else {
      setFormData({
        batch_name: '',
        course_id: courses.length > 0 ? courses[0].id.toString() : '',
        trainer_id: staff.length > 0 ? staff[0].id.toString() : '',
        room_name: '',
        start_date: '',
        end_date: '',
        start_time: '',
        end_time: '',
        max_students: 30,
        status: 'Upcoming'
      });
    }
  }, [editingBatch, courses, staff]);

  // Fetch students whenever the course_id changes
  useEffect(() => {
    const fetchStudents = async () => {
      if (!formData.course_id) return;
      setIsLoadingStudents(true);
      try {
        const data = await batchService.getStudentsByCourse(formData.course_id);
        setStudents(data);
      } catch (err) {
        console.error(err);
        triggerToast('Failed to load students for this course.', 'info');
      } finally {
        setIsLoadingStudents(false);
      }
    };
    fetchStudents();
  }, [formData.course_id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleStudentToggle = (studentId: number) => {
    setSelectedStudentIds(prev => 
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  // Helper to check if two time ranges overlap
  const checkConflict = (student: any) => {
    if (!formData.start_date || !formData.start_time || !formData.end_time) return null;

    const newStart = new Date(`${formData.start_date}T${formData.start_time}`);
    const newEnd = new Date(`${formData.start_date}T${formData.end_time}`);
    const newStartDateObj = new Date(formData.start_date);
    const newEndDateObj = formData.end_date ? new Date(formData.end_date) : new Date('2099-12-31');

    for (let existingBatch of student.batches) {
      if (editingBatch && existingBatch.id === editingBatch.id) continue;

      const exStartDateObj = new Date(existingBatch.start_date);
      const exEndDateObj = existingBatch.end_date ? new Date(existingBatch.end_date) : new Date('2099-12-31');

      // Check date overlap
      if (newStartDateObj <= exEndDateObj && exStartDateObj <= newEndDateObj) {
        // Check daily time overlap
        const exStart = new Date(`${formData.start_date}T${existingBatch.start_time}`);
        const exEnd = new Date(`${formData.start_date}T${existingBatch.end_time}`);

        if (newStart < exEnd && exStart < newEnd) {
          return existingBatch.batch_name; // Conflict found
        }
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.batch_name || !formData.course_id || !formData.trainer_id || !formData.start_date) {
      triggerToast('Please fill out all required fields.', 'info');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const payload = { ...formData, student_ids: selectedStudentIds };
      await onSubmit(payload);
    } catch (error) {
      // Handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '40px' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
        <button onClick={onBack} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-primary)' }}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="page-title">{editingBatch ? 'Edit Operational Batch' : 'Create New Batch'}</h2>
          <p className="page-subtitle">Configure schedule, trainer, and enroll students.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        
        {/* Left Column: Form Details */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>Batch Configuration</h3>
          
          <form id="batch-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="form-group">
              <label className="form-label">Batch Name / Code *</label>
              <input type="text" name="batch_name" className="glass-input" value={formData.batch_name} onChange={handleChange} required placeholder="e.g. JAVA-MORN-B1" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Course *</label>
                <SearchableSelect
                  name="course_id"
                  value={formData.course_id.toString()}
                  onChange={(val) => handleChange({ target: { name: 'course_id', value: val } } as any)}
                  options={courses.map(course => ({ value: course.id.toString(), label: course.name }))}
                  placeholder="Select Course"
                  disabled={!!editingBatch}
                  isAsync={true}
                  onSearchChange={setCourseSearchTerm}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Trainer *</label>
                <SearchableSelect
                  name="trainer_id"
                  value={formData.trainer_id.toString()}
                  onChange={(val) => handleChange({ target: { name: 'trainer_id', value: val } } as any)}
                  options={staff.map(member => ({ value: member.id.toString(), label: member.code ? `${member.name} (${member.code})` : member.name }))}
                  placeholder="Select Trainer"
                  isAsync={true}
                  onSearchChange={setStaffSearchTerm}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Start Date *</label>
                <input type="date" name="start_date" className="glass-input" value={formData.start_date} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" name="end_date" className="glass-input" value={formData.end_date} onChange={handleChange} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Start Time *</label>
                <input type="time" name="start_time" className="glass-input" value={formData.start_time} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Time *</label>
                <input type="time" name="end_time" className="glass-input" value={formData.end_time} onChange={handleChange} required />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Room / Lab Name</label>
                <input type="text" name="room_name" className="glass-input" value={formData.room_name} onChange={handleChange} placeholder="e.g. Lab 1" />
              </div>
              <div className="form-group">
                <label className="form-label">Max Students</label>
                <input type="number" name="max_students" className="glass-input" value={formData.max_students} onChange={handleChange} min="1" />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select name="status" className="glass-input" value={formData.status} onChange={handleChange}>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </form>
        </div>

        {/* Right Column: Student Checklist */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>Student Assignment</h3>
            <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '700', background: 'rgba(56, 189, 248, 0.1)', padding: '4px 10px', borderRadius: '12px' }}>
              {selectedStudentIds.length} / {formData.max_students}
            </span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px' }}>
            {isLoadingStudents ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                <div className="pulse-indicator" style={{ width: '24px', height: '24px', margin: '0 auto 10px', borderRadius: '50%', border: '2px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
                Loading students...
              </div>
            ) : students.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                No students are enrolled in this course yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {students.map(student => {
                  const conflictBatchName = checkConflict(student);
                  const isChecked = selectedStudentIds.includes(student.id);
                  const isDisabled = !!conflictBatchName && !isChecked;

                  return (
                    <label key={student.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px', background: isChecked ? 'rgba(56, 189, 248, 0.05)' : 'var(--bg-main)', border: isChecked ? '1px solid rgba(56, 189, 248, 0.2)' : '1px solid var(--border-glass)', borderRadius: '8px', cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.6 : 1, transition: 'all 0.2s ease' }}>
                      <input 
                        type="checkbox" 
                        checked={isChecked}
                        onChange={() => handleStudentToggle(student.id)}
                        disabled={isDisabled}
                        style={{ marginTop: '4px', width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>{student.first_name} {student.last_name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{student.student_code}</div>
                        
                        {conflictBatchName && !isChecked && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px', color: 'var(--danger)', fontSize: '11px', fontWeight: '600', background: 'rgba(239, 68, 68, 0.1)', padding: '4px 8px', borderRadius: '4px' }}>
                            <AlertTriangle size={12} />
                            Conflict: {conflictBatchName}
                          </div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
          
        </div>
      </div>

      {/* Floating Save Bar */}
      <div className="glass-panel" style={{ marginTop: '24px', padding: '16px 24px', display: 'flex', justifyContent: 'flex-end', gap: '16px', position: 'sticky', bottom: '24px', zIndex: 10 }}>
        <button type="button" onClick={onBack} className="tab-button" disabled={isSubmitting}>
          Cancel
        </button>
        <button type="submit" form="batch-form" className="tab-button active" style={{ display: 'flex', alignItems: 'center', gap: '8px' }} disabled={isSubmitting}>
          {isSubmitting ? (
            <div className="pulse-indicator" style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid rgba(255, 255, 255, 0.3)', borderTopColor: '#fff', animation: 'spin 1s linear infinite' }}></div>
          ) : <Save size={16} />}
          {editingBatch ? 'Save Batch Changes' : 'Create & Assign Students'}
        </button>
      </div>

    </div>
  );
};

export default BatchAddEditPage;
