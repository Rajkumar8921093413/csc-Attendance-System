import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Save, AlertTriangle } from 'lucide-react';
import App3DIcon from './App3DIcon';
import { useFormHotkeys } from '../hooks/useFormHotkeys';
import { batchService } from '../services/batchService';
import SearchableSelect from './SearchableSelect';
import ConfirmDialog from './ConfirmDialog';

import { courseService } from '../services/courseService';
import { staffService } from '../services/staffService';

interface BatchAddEditPageProps {
  editingBatch: any | null;
  onBack: () => void;
  onSubmit: (batchData: any) => Promise<void>;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  onEditOtherBatch?: (batch: any) => void;
}

const BatchAddEditPage: React.FC<BatchAddEditPageProps> = ({ 
  editingBatch, 
  onBack, 
  onSubmit, 
  triggerToast,
  onEditOtherBatch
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
  const [pendingSwitchBatch, setPendingSwitchBatch] = useState<any | null>(null);
  const batchNameInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useFormHotkeys({
    isOpen: true,
    onSubmit: () => formRef.current?.requestSubmit(),
    enabled: !isSubmitting,
  });

  useEffect(() => {
    if (!editingBatch) {
      const timer = window.setTimeout(() => {
        batchNameInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [editingBatch]);
  
  const [trainerActiveBatches, setTrainerActiveBatches] = useState<any[]>([]);
  const [isLoadingTrainerBatches, setIsLoadingTrainerBatches] = useState(false);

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
      setFormData(prev => ({
        ...prev,
        // Only set defaults if they are empty
        course_id: prev.course_id || (courses.length > 0 ? courses[0].id.toString() : ''),
        trainer_id: prev.trainer_id || (staff.length > 0 ? staff[0].id.toString() : ''),
      }));
    }
  }, [editingBatch, courses.length, staff.length]);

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

  useEffect(() => {
    const fetchTrainerBatches = async () => {
      if (!formData.trainer_id) {
        setTrainerActiveBatches([]);
        return;
      }
      setIsLoadingTrainerBatches(true);
      try {
        const res = await batchService.getBatchesList('', formData.trainer_id);
        const filteredBatches = res.filter((b: any) => 
          (!editingBatch || b.id.toString() !== editingBatch.id.toString()) && 
          ['Active', 'Upcoming', 'active', 'upcoming'].includes(b.status)
        );
        setTrainerActiveBatches(filteredBatches);
      } catch (err) {
        console.error("Failed to fetch trainer batches", err);
      } finally {
        setIsLoadingTrainerBatches(false);
      }
    };
    fetchTrainerBatches();
  }, [formData.trainer_id, editingBatch]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleStudentToggle = (studentId: number) => {
    setSelectedStudentIds(prev => 
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  const getConflictInfo = (student: any) => {
    if (!formData.start_date || !formData.start_time || !formData.end_time) return { batches: student.batches || [], hasConflict: false, conflictBatchName: null };

    const newStart = new Date(`${formData.start_date}T${formData.start_time}`);
    const newEnd = new Date(`${formData.start_date}T${formData.end_time}`);
    const newStartDateObj = new Date(formData.start_date);
    const newEndDateObj = formData.end_date ? new Date(formData.end_date) : new Date('2099-12-31');

    let conflictBatchName = null;
    let hasConflict = false;
    const existingBatches = student.batches || [];

    for (let existingBatch of existingBatches) {
      if (editingBatch && existingBatch.id === editingBatch.id) continue;

      const exStartDateObj = new Date(existingBatch.start_date);
      const exEndDateObj = existingBatch.end_date ? new Date(existingBatch.end_date) : new Date('2099-12-31');

      if (newStartDateObj <= exEndDateObj && exStartDateObj <= newEndDateObj) {
        const exStart = new Date(`${formData.start_date}T${existingBatch.start_time}`);
        const exEnd = new Date(`${formData.start_date}T${existingBatch.end_time}`);

        if (newStart < exEnd && exStart < newEnd) {
          hasConflict = true;
          conflictBatchName = existingBatch.batch_name;
        }
      }
    }
    return { batches: existingBatches, hasConflict, conflictBatchName };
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
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="school" size={28} />
            </span>
            <span>{editingBatch ? 'Edit Operational Batch' : 'Create New Batch'}</span>
          </h2>
          <p className="page-subtitle">Configure schedule, trainer, and enroll students.</p>
        </div>
      </div>

      <div className="responsive-grid-2-1">
        
        {/* Left Column: Form Details */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid var(--border-glass)' }}>Batch Configuration</h3>
          
          <form ref={formRef} id="batch-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="form-group">
              <label className="form-label">Batch Name / Code <span className="required-star">*</span></label>
              <input ref={batchNameInputRef} type="text" name="batch_name" className="glass-input" value={formData.batch_name} onChange={handleChange} required placeholder="e.g. JAVA-MORN-B1" />
            </div>

            <div className="responsive-grid-2">
              <div className="form-group">
                <label className="form-label">Course <span className="required-star">*</span></label>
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
                <label className="form-label">Assigned Trainer <span className="required-star">*</span></label>
                <SearchableSelect
                  name="trainer_id"
                  value={formData.trainer_id.toString()}
                  onChange={(val) => handleChange({ target: { name: 'trainer_id', value: val } } as any)}
                  options={staff.map(member => ({ value: member.id.toString(), label: member.code ? `${member.name} (${member.code})` : member.name }))}
                  placeholder="Select Trainer"
                  isAsync={true}
                  onSearchChange={setStaffSearchTerm}
                />
                
                {formData.trainer_id && (
                  <div style={{ marginTop: '12px' }}>
                    {isLoadingTrainerBatches ? (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Checking trainer availability...</div>
                    ) : trainerActiveBatches.length > 0 ? (
                      <div style={{ background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.2)', padding: '10px', borderRadius: '8px' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                           <span>👨‍🏫 Trainer's Active/Upcoming Batches ({trainerActiveBatches.length})</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '120px', overflowY: 'auto' }} className="custom-scrollbar">
                          {trainerActiveBatches.map(tb => (
                            <div key={tb.id} style={{ fontSize: '11px', background: 'rgba(255,255,255,0.05)', padding: '6px 8px', borderRadius: '4px', border: '1px solid var(--border-glass)' }}>
                               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                                 <strong style={{ color: 'var(--text-primary)' }}>{tb.batch_name}</strong>
                                 <span style={{ color: tb.status?.toLowerCase() === 'active' ? 'var(--success)' : 'var(--primary)', fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase' }}>{tb.status}</span>
                               </div>
                               <div style={{ color: 'var(--text-muted)' }}>
                                 {tb.start_time && tb.start_time.substring(0,5)} - {tb.end_time && tb.end_time.substring(0,5)}
                                 {tb.start_date && ` | ${new Date(tb.start_date).toLocaleDateString(undefined, {month:'short', day:'numeric'})}`}
                               </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                       <div style={{ fontSize: '12px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                         <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)' }}></span>
                         Trainer has no active/upcoming batches
                       </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="responsive-grid-2">
              <div className="form-group">
                <label className="form-label">Start Date <span className="required-star">*</span></label>
                <input type="date" name="start_date" className="glass-input" value={formData.start_date} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" name="end_date" className="glass-input" value={formData.end_date} onChange={handleChange} />
              </div>
            </div>

            <div className="responsive-grid-2">
              <div className="form-group">
                <label className="form-label">Start Time <span className="required-star">*</span></label>
                <input type="time" name="start_time" className="glass-input" value={formData.start_time} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Time <span className="required-star">*</span></label>
                <input type="time" name="end_time" className="glass-input" value={formData.end_time} onChange={handleChange} required />
              </div>
            </div>

            <div className="responsive-grid-3">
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

            <div className="sticky-page-action-bar" style={{ marginTop: '12px' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                <span className="required-star">*</span> Required schedule fields
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <button type="button" onClick={onBack} className="btn-secondary" disabled={isSubmitting}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <span className="spinner spinner-sm" />
                  ) : <Save size={16} />}
                  <span>{editingBatch ? 'Save Batch Changes' : 'Create & Assign Students'}</span>
                  <kbd className="kbd-hint">Ctrl ↵</kbd>
                </button>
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

          <div className="student-assignment-scroll" style={{ flex: 1, overflowY: 'auto', paddingRight: '10px', maxHeight: 'calc(100vh - 280px)' }}>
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
                  const { batches, hasConflict, conflictBatchName } = getConflictInfo(student);
                  const isChecked = selectedStudentIds.includes(student.id);
                  const isDisabled = hasConflict && !isChecked;
                  
                  const displayBatches = batches.filter((b: any) => !(editingBatch && b.id === editingBatch.id));

                  return (
                    <div key={student.id} style={{ marginBottom: '4px', display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px', background: isChecked ? 'rgba(56, 189, 248, 0.05)' : 'var(--bg-main)', border: isChecked ? '1px solid rgba(56, 189, 248, 0.2)' : '1px solid var(--border-glass)', borderRadius: '8px', transition: 'all 0.2s ease' }}>
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.6 : 1, margin: 0 }}>
                        <input 
                          type="checkbox" 
                          checked={isChecked}
                          onChange={() => handleStudentToggle(student.id)}
                          disabled={isDisabled}
                          style={{ marginTop: '4px', width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                             <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  {student.first_name} {student.last_name}
                                  {student.status && (
                                    <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: student.status === 'Active' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: student.status === 'Active' ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold', textTransform: 'uppercase' }}>
                                      {student.status}
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <span>{student.student_code}</span>
                                  {student.mobile && <span>📱 {student.mobile}</span>}
                                </div>
                                {student.package?.package_name && (
                                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.03)', padding: '2px 8px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '4px', width: 'fit-content', border: '1px solid var(--border-glass)' }}>
                                    📦 {student.package.package_name}
                                  </div>
                                )}
                             </div>
                             {displayBatches.length > 0 && (
                               <div style={{ fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                                 {displayBatches.length} Existing Batch{displayBatches.length > 1 ? 'es' : ''}
                               </div>
                             )}
                          </div>
                          
                          {hasConflict && !isChecked && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px', color: 'var(--danger)', fontSize: '11px', fontWeight: '600', background: 'rgba(239, 68, 68, 0.1)', padding: '4px 8px', borderRadius: '4px' }}>
                              <AlertTriangle size={12} />
                              Conflict: {conflictBatchName}
                            </div>
                          )}
                        </div>
                      </label>
                      
                      {displayBatches.length > 0 && (
                        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '28px' }}>
                          {displayBatches.map((batch: any) => (
                            <div key={batch.id} style={{ padding: '10px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '6px', fontSize: '12px' }}>
                               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                  <strong style={{ color: 'var(--text-primary)' }}>{batch.batch_name}</strong>
                                  <span style={{ color: batch.status === 'Active' ? 'var(--success)' : 'var(--primary)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>{batch.status}</span>
                               </div>
                               <div className="responsive-grid-2" style={{ color: 'var(--text-muted)', gap: '4px' }}>
                                 <div>📅 {batch.start_date ? new Date(batch.start_date).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : ''} - {batch.end_date ? new Date(batch.end_date).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : 'Ongoing'}</div>
                                 <div>⏰ {batch.start_time && batch.start_time.substring(0,5)} - {batch.end_time && batch.end_time.substring(0,5)}</div>
                                 <div style={{ gridColumn: 'span 2' }}>👨‍🏫 Trainer: {batch.trainer?.name || 'Unassigned'}</div>
                               </div>
                               {onEditOtherBatch && (
                                 <button type="button" onClick={(e) => { 
                                     e.preventDefault(); 
                                     setPendingSwitchBatch(batch);
                                 }} style={{ marginTop: '8px', fontSize: '11px', padding: '4px 8px', background: 'var(--bg-main)', color: 'var(--text-primary)', border: '1px solid var(--border-glass)', borderRadius: '4px', cursor: 'pointer', transition: 'all 0.2s' }}>
                                   Edit Batch
                                 </button>
                               )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
        </div>
      </div>



    <ConfirmDialog
      isOpen={pendingSwitchBatch !== null}
      title="Leave Current Batch"
      message="You have unsaved changes. Leave this page to edit the other batch?"
      confirmLabel="Leave & Edit Batch"
      variant="warning"
      onConfirm={() => {
        const target = pendingSwitchBatch;
        setPendingSwitchBatch(null);
        if (target && onEditOtherBatch) {
          onEditOtherBatch(target);
        }
      }}
      onCancel={() => setPendingSwitchBatch(null)}
    />
    </div>
  );
};

export default BatchAddEditPage;
