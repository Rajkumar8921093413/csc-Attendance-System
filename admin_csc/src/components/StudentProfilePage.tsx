import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, User, BookOpen, DollarSign, CalendarCheck, MapPin, Phone, Mail, Award, Clock, Edit } from 'lucide-react';
import { studentService } from '../services/studentService';
import StudentEditModal from './StudentEditModal';

interface StudentProfilePageProps {
  studentId: string;
  onBack: () => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const StudentProfilePage: React.FC<StudentProfilePageProps> = ({ studentId, onBack, triggerToast }) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'academics' | 'fees' | 'attendance'>('personal');
  const [studentData, setStudentData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const fetchStudent = useCallback(async () => {
    setLoading(true);
    try {
      const data = await studentService.getStudentById(studentId);
      setStudentData(data);
    } catch (error) {
      console.error('Failed to fetch student details:', error);
      triggerToast('Failed to fetch student details from server.', 'info');
      onBack(); // Send them back to directory if it fails
    } finally {
      setTimeout(() => setLoading(false), 400);
    }
  }, [studentId, onBack, triggerToast]);

  useEffect(() => {
    fetchStudent();
  }, [fetchStudent]);

  const handleSaveEdit = async (id: string, updatedData: any) => {
    try {
      await studentService.updateStudent(id, updatedData);
      triggerToast('Student profile updated successfully!', 'success');
      setIsEditModalOpen(false);
      // Re-fetch to get the newest exact data from DB
      await fetchStudent();
    } catch (error: any) {
      triggerToast(error.message || 'Failed to update student', 'info');
      throw error;
    }
  };

  if (loading || !studentData) {
    return (
      <div className="page-transition" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '60vh' }}>
        <div className="pulse-indicator" style={{ width: '64px', height: '64px', borderRadius: '50%', border: '4px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
        <p style={{ marginTop: '24px', color: 'var(--text-muted)', fontSize: '14px', fontWeight: '500' }}>Fetching entire profile records...</p>
      </div>
    );
  }

  const renderPersonalTab = () => (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)' }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Contact Information</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '8px', background: 'var(--bg-card)', borderRadius: '8px', color: 'var(--primary)' }}><Phone size={18} /></div>
              <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.mobile || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '8px', background: 'var(--bg-card)', borderRadius: '8px', color: 'var(--primary)' }}><Mail size={18} /></div>
              <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.email || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <div style={{ padding: '8px', background: 'var(--bg-card)', borderRadius: '8px', color: 'var(--primary)' }}><MapPin size={18} /></div>
              <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)', lineHeight: '1.5' }}>{studentData.temp_address || 'Address not provided'}</span>
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)' }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Education / Role</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Category</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.category}</span>
            </div>
            {(studentData.category === 'School' || studentData.category === 'College') && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Institute Name</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px', textAlign: 'right' }}>{studentData.school_college_name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Standard/Year</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.standard}</span>
                </div>
              </>
            )}
            {(studentData.category === 'Employee' || studentData.category === 'Business') && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{studentData.category === 'Business' ? 'Business Name' : 'Company'}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px', textAlign: 'right' }}>{studentData.company_name || 'N/A'}</span>
                </div>
                {studentData.category === 'Employee' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Manager</span>
                    <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.manager_name || 'N/A'}</span>
                  </div>
                )}
              </>
            )}
            {studentData.category === 'Other' && (
              <div style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', fontStyle: 'italic' }}>
                No professional details required.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Guardian Information</h4>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '48px' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Father's Name</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.father_name || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Father's Mobile</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.father_mobile || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>DOB</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.dob ? new Date(studentData.dob).toLocaleDateString() : 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Gender</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.gender || 'N/A'}</div>
          </div>
        </div>
      </div>

      {/* Siblings Information */}
      <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', marginTop: '24px' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Siblings Information</h4>
        {studentData.siblings && studentData.siblings.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {studentData.siblings.map((sib: any, idx: number) => (
              <div key={idx} style={{ padding: '16px', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)' }}>{sib.sibling_name}</span>
                  {sib.relationship && (
                    <span style={{ fontSize: '12px', padding: '4px 8px', background: 'var(--primary-muted)', color: 'var(--primary)', borderRadius: '4px', fontWeight: '600' }}>
                      {sib.relationship}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Category</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{sib.category || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>School/Company</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{sib.school_company || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Standard/Dept</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{sib.standard || 'N/A'}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: '14px', fontStyle: 'italic' }}>No siblings registered.</div>
        )}
      </div>
    </div>
  );

  const renderAcademicsTab = () => (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="glass-panel" style={{ padding: '32px', background: 'var(--bg-card)', border: '1px solid var(--primary-muted)', position: 'relative', overflow: 'hidden' }}>
        {/* Glow effect */}
        <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '200px', height: '200px', background: 'var(--primary)', filter: 'blur(100px)', opacity: 0.15, borderRadius: '50%' }}></div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '24px', position: 'relative', zIndex: 1 }}>
          <div style={{ padding: '16px', background: 'var(--primary)', borderRadius: '16px', color: '#fff', boxShadow: '0 8px 16px rgba(109, 40, 217, 0.2)' }}>
            <Award size={32} />
          </div>
          <div>
            <h3 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--primary)', marginBottom: '8px' }}>
              {studentData.package?.package_name || 'No Package Enrolled'}
            </h3>
            <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
              {studentData.package?.description || 'Assign a package from the admissions wizard.'}
            </p>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '48px', paddingTop: '24px', borderTop: '1px solid var(--border-glass)', position: 'relative', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>Duration</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} color="var(--primary)" /> {studentData.package?.duration_months || 0} Months
            </div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>Daily Commitment</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>{studentData.package?.daily_hours || 0} Hrs/Day</div>
          </div>
        </div>
      </div>

      {/* Offer / Enrollment Configuration */}
      {studentData.offer && (
        <div className="glass-panel" style={{ padding: '32px', background: 'rgba(255,255,255,0.02)' }}>
          <h4 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={16} color="var(--accent-purple)" /> Enrollment Configuration (Offer)
          </h4>
          <div style={{ padding: '20px', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h5 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>{studentData.offer.offer_name}</h5>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0 0' }}>
                  Valid: {new Date(studentData.offer.from_date).toLocaleDateString()} - {new Date(studentData.offer.to_date).toLocaleDateString()}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                {studentData.offer.is_merit_based ? (
                  <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent-purple)' }}>Merit Based</span>
                ) : (
                  <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--accent-cyan)' }}>{studentData.offer.discount_percentage}% OFF</span>
                )}
              </div>
            </div>
            {studentData.offer.is_merit_based && studentData.offer.merit_brackets && studentData.offer.merit_brackets.length > 0 && (
              <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed var(--border-glass)' }}>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>Merit Brackets</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {studentData.offer.merit_brackets.map((b: any, idx: number) => (
                    <div key={idx} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {b.from_mark} - {b.to_mark} : <strong style={{ color: 'var(--accent-cyan)' }}>{b.percentage}% OFF</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="glass-panel" style={{ padding: '32px', background: 'rgba(255,255,255,0.02)' }}>
        <h4 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Assigned Batches</h4>
        {studentData.batches && studentData.batches.length > 0 ? (
          <div>
            {/* Batch render logic goes here once batches are implemented */}
            <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>Student is assigned to {studentData.batches.length} batch(es).</p>
          </div>
        ) : (
          <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <CalendarCheck size={48} style={{ opacity: 0.3, margin: '0 auto 16px' }} />
            <p style={{ fontSize: '15px' }}>No active batches assigned yet.</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderFeesTab = () => (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center', justifyContent: 'center', padding: '80px 0' }}>
      <DollarSign size={64} color="var(--text-muted)" style={{ opacity: 0.2, marginBottom: '16px' }} />
      <h3 style={{ color: 'var(--text-secondary)', fontWeight: '600', fontSize: '20px' }}>Fees & Payments Module</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '450px', textAlign: 'center', lineHeight: '1.6' }}>
        This page will display complete invoice history, installment breakdowns, and pending dues once the backend Fees ledger is constructed.
      </p>
    </div>
  );

  const renderAttendanceTab = () => (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center', justifyContent: 'center', padding: '80px 0' }}>
      <CalendarCheck size={64} color="var(--text-muted)" style={{ opacity: 0.2, marginBottom: '16px' }} />
      <h3 style={{ color: 'var(--text-secondary)', fontWeight: '600', fontSize: '20px' }}>Attendance Records</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '450px', textAlign: 'center', lineHeight: '1.6' }}>
        Detailed check-in logs and percentage analytics will be rendered here upon completion of the Attendance AI engine.
      </p>
    </div>
  );

  return (
    <div className="page-transition" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      
      {/* Top Navigation Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <button 
            onClick={onBack}
            className="tab-button"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px' }}
          >
            <ArrowLeft size={16} /> Back to Directory
          </button>
          <div>
            <h1 className="page-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
              {studentData.first_name} {studentData.last_name}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary)', background: 'var(--primary-muted)', padding: '4px 10px', borderRadius: '6px' }}>
                {studentData.student_code}
              </span>
              {studentData.enrollment_no && (
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--accent-cyan)', background: 'rgba(6, 182, 212, 0.15)', padding: '4px 10px', borderRadius: '6px' }} title="Enrollment No">
                  {studentData.enrollment_no}
                </span>
              )}
              {studentData.common_ent_no && (
                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--warning)', background: 'rgba(245, 158, 11, 0.15)', padding: '4px 10px', borderRadius: '6px' }} title="Common Ent No">
                  {studentData.common_ent_no}
                </span>
              )}
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Enrolled Profile</span>
            </div>
          </div>
        </div>
        
        <button 
          onClick={() => setIsEditModalOpen(true)}
          className="tab-button active"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Edit size={16} /> Edit Profile
        </button>
      </div>

      {/* Main Grid Layout */}
      <div style={{ display: 'flex', gap: '32px', flex: 1, alignItems: 'flex-start' }}>
        
        {/* Left Navigation Sidebar */}
        <div className="glass-panel" style={{ width: '260px', padding: '24px', position: 'sticky', top: '24px' }}>
          
          {/* Profile Photo Placeholder */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', paddingBottom: '24px', marginBottom: '24px' }}>
            <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'var(--bg-main)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', border: '3px solid var(--primary)', boxShadow: '0 8px 16px rgba(109, 40, 217, 0.2)' }}>
              <User size={48} color="var(--primary)" />
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--success)', fontWeight: '700', fontSize: '13px', background: 'rgba(16,185,129,0.1)', padding: '6px 12px', borderRadius: '20px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }}></span>
              Active Student
            </span>
          </div>

          {/* Navigation Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button 
              onClick={() => setActiveTab('personal')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'personal' ? 'var(--primary-muted)' : 'transparent', color: activeTab === 'personal' ? 'var(--primary)' : 'var(--text-secondary)', border: activeTab === 'personal' ? '1px solid rgba(109, 40, 217, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <User size={18} /> Personal Details
            </button>
            <button 
              onClick={() => setActiveTab('academics')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'academics' ? 'var(--primary-muted)' : 'transparent', color: activeTab === 'academics' ? 'var(--primary)' : 'var(--text-secondary)', border: activeTab === 'academics' ? '1px solid rgba(109, 40, 217, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <BookOpen size={18} /> Academics & Batches
            </button>
            <button 
              onClick={() => setActiveTab('fees')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'fees' ? 'var(--primary-muted)' : 'transparent', color: activeTab === 'fees' ? 'var(--primary)' : 'var(--text-secondary)', border: activeTab === 'fees' ? '1px solid rgba(109, 40, 217, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <DollarSign size={18} /> Fees & Payments
            </button>
            <button 
              onClick={() => setActiveTab('attendance')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'attendance' ? 'var(--primary-muted)' : 'transparent', color: activeTab === 'attendance' ? 'var(--primary)' : 'var(--text-secondary)', border: activeTab === 'attendance' ? '1px solid rgba(109, 40, 217, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <CalendarCheck size={18} /> Attendance
            </button>
          </div>
        </div>

        {/* Right Dynamic Content Pane */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {activeTab === 'personal' && renderPersonalTab()}
          {activeTab === 'academics' && renderAcademicsTab()}
          {activeTab === 'fees' && renderFeesTab()}
          {activeTab === 'attendance' && renderAttendanceTab()}
        </div>
      </div>

      <StudentEditModal
        show={isEditModalOpen}
        studentData={studentData}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveEdit}
        triggerToast={triggerToast}
      />
    </div>
  );
};

export default StudentProfilePage;
