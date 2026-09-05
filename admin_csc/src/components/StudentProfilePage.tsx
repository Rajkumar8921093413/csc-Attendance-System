import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, User, BookOpen, DollarSign, CalendarCheck, MapPin, Phone, Mail, Award, Clock, Edit, FileText, Download, Printer, Fingerprint, Camera, CheckCircle, AlertCircle } from 'lucide-react';
import { studentService } from '../services/studentService';
import StudentEditModal from './StudentEditModal';
import PaymentModal from './PaymentModal';
import { createPortal } from 'react-dom';
import FeeReceiptPrint from './FeeReceiptPrint';
import FaceEnrollmentModal from './FaceEnrollmentModal';
import { attendanceService, API_URL } from '../services/attendanceService';

interface StudentProfilePageProps {
  studentId: string;
  onBack: () => void;
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const StudentProfilePage: React.FC<StudentProfilePageProps> = ({ studentId, onBack, triggerToast }) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'academics' | 'fees' | 'attendance' | 'biometric'>('personal');
  const [studentData, setStudentData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState<any>(null);
  
  // Print functionality states
  const [printFee, setPrintFee] = useState<any>(null);
  const [printPayment, setPrintPayment] = useState<any>(null);

  // Biometric states
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const [isScanningFingerprint, setIsScanningFingerprint] = useState(false);
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'success' | 'info'>('idle');
  const [scanMessage, setScanMessage] = useState('');
  const [zkUserId, setZkUserId] = useState<string>('');

  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  useEffect(() => {
    if (activeTab === 'attendance' && studentId) {
      setLoadingAttendance(true);
      
      Promise.all([
        attendanceService.getAttendance({ student_id: studentId }),
        fetch(`${API_URL}/biometric/sessions?student_id=${studentId}&limit=500`, {
           headers: { 'Accept': 'application/json' }
        }).then(r => r.json()).catch(() => ({ data: [] }))
      ])
      .then(([batchRes, sessionRes]) => {
         const batches = Array.isArray(batchRes) ? batchRes : ((batchRes as any)?.data || []);
         const sessions = Array.isArray(sessionRes) ? sessionRes : ((sessionRes as any)?.data || []);
         
         const batchRecords = batches.map((r: any) => ({
           id: `batch_${r.id}`,
           date: r.attendance_date,
           batchName: r.batch?.batch_name || 'N/A',
           status: r.status,
           checkIn: r.check_in,
           checkOut: r.check_out,
           type: 'Batch'
         }));
         
         const sessionRecords = sessions.map((r: any) => {
           const formatTimeStr = (isoString: string) => {
             if (!isoString) return null;
             const dateObj = new Date(isoString);
             return `${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;
           };
           
           return {
             id: `session_${r.id}`,
             date: r.session_date,
             batchName: studentData?.batches?.[0]?.batch_name || 'Center Login (No Batch)',
             status: r.status === 'Open' ? 'Present' : 'Present', // Basic mapping
             checkIn: formatTimeStr(r.check_in),
             checkOut: formatTimeStr(r.check_out),
             type: 'Center'
           };
         });
         
         const combined = [...batchRecords, ...sessionRecords].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
         setAttendanceRecords(combined);
      })
      .catch(err => console.error(err))
      .finally(() => setLoadingAttendance(false));
    }
  }, [activeTab, studentId, studentData]);


  const handlePrint = (fee: any, payment: any = null) => {
    setPrintFee(fee);
    setPrintPayment(payment);
    setTimeout(() => {
      window.print();
    }, 100);
  };
  const fetchStudent = useCallback(async () => {
    setLoading(true);
    try {
      const data = await studentService.getStudentById(studentId);
      setStudentData(data);
      setZkUserId(data?.device_user_id !== undefined && data?.device_user_id !== null ? String(data.device_user_id) : String(data?.id || ''));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);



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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Temporary Address</span>
                  {studentData.temp_address || 'Not provided'}
                </span>
                <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Permanent Address</span>
                  {studentData.perm_address || 'Not provided'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)' }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Demographics</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Date of Birth</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.dob ? new Date(studentData.dob).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Gender</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.gender || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Religion</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.religion || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Community</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.community || 'N/A'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Aadhar Card No</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontSize: '13px' }}>{studentData.aadhar_card_no || 'N/A'}</span>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
        <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)' }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Parents & Guardian Information</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Father's Name</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.father_name || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Father's Mobile</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.father_mobile || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Guardian Name</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.guardian_name || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Guardian Mobile</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.guardian_mobile || 'N/A'}</div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Guardian / Father Occupation</div>
              <div style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>{studentData.guardian_occupation || 'N/A'}</div>
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)' }}>
          <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Account Status Details</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Current Status</div>
              <span style={{ 
                display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '600', fontSize: '14px',
                color: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)', 
                background: studentData.status === 'Completed' ? 'rgba(168, 85, 247, 0.1)' : studentData.status === 'Transfer' ? 'rgba(245, 158, 11, 0.1)' : studentData.status === 'Dropout' ? 'rgba(239, 68, 68, 0.1)' : studentData.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                padding: '6px 12px', borderRadius: '8px'
              }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)' }}></span>
                {studentData.status}
              </span>
            </div>
            
            {(studentData.status === 'Transfer' || studentData.status === 'Dropout') && studentData.status_reason && (
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Reason for {studentData.status}</div>
                <div style={{ fontSize: '15px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.status_reason}</div>
              </div>
            )}

            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Certificate Status</div>
              <div style={{ fontSize: '14px', fontWeight: '500', color: studentData.certificate_status === 'Issued' ? 'var(--success)' : 'var(--text-primary)' }}>
                {studentData.certificate_status || 'Not Issued'}
              </div>
            </div>
            
            {studentData.status === 'Transfer' && studentData.transfer_to && (
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Transferred To</div>
                <div style={{ fontSize: '15px', fontWeight: '500', color: 'var(--text-primary)' }}>{studentData.transfer_to}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Documents & Certificates */}
      <div className="glass-panel" style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', marginTop: '24px' }}>
        <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Documents & Certificates</h4>
        {studentData.documents && studentData.documents.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
            {studentData.documents.map((doc: any, idx: number) => (
              <a 
                key={idx} 
                href={`${import.meta.env.VITE_API_BASE || ''}/storage/${doc.file_path}`} 
                target="_blank" 
                rel="noreferrer"
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', 
                  background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-glass)',
                  textDecoration: 'none', transition: 'all 0.2s', width: '100%', maxWidth: '350px'
                }}
                onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--primary)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-glass)'; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ padding: '12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: '8px', color: 'var(--primary)' }}>
                  <FileText size={24} />
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doc.document_name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Download size={12} /> Click to view
                  </div>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div style={{ padding: '32px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '8px', border: '1px dashed var(--border-glass)' }}>
            <FileText size={32} color="var(--text-muted)" style={{ margin: '0 auto 12px auto', opacity: 0.5 }} />
            <div style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>No documents uploaded</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>Documents and certificates will appear here</div>
          </div>
        )}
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
              <Clock size={16} color="var(--primary)" /> {studentData.package?.duration_hours || 0} Hours
            </div>
          </div>
          <div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>Daily Commitment</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>{studentData.package?.daily_hours || 0} Hrs/Day</div>
          </div>
        </div>
      </div>

      {/* Offer / Enrollment Configuration */}
      <div className="glass-panel" style={{ padding: '32px', background: 'rgba(255,255,255,0.02)' }}>
        <h4 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Award size={16} color="var(--accent-purple)" /> Enrollment Configuration
        </h4>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--border-glass)' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Enrollment No</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
              {studentData.enrollment_no || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: '400' }}>Not Assigned</span>}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Common Ent No</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
              {studentData.common_ent_no || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: '400' }}>Not Assigned</span>}
            </div>
          </div>
        </div>
        
        {studentData.offer ? (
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
        ) : (
          <div style={{ padding: '32px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '12px', border: '1px dashed var(--border-glass)' }}>
            <p style={{ fontSize: '15px', color: 'var(--text-muted)', fontWeight: '600' }}>-- No Offer Configured --</p>
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ padding: '32px', background: 'rgba(255,255,255,0.02)' }}>
        <h4 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '20px' }}>Assigned Batches</h4>
        {studentData.batches && studentData.batches.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {studentData.batches.map((batch: any) => (
              <div key={batch.id} style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '12px', padding: '24px', border: '1px solid var(--border-glass)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                   <div>
                     <h5 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: '600', color: 'var(--text-primary)' }}>{batch.batch_name}</h5>
                     <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{batch.package?.package_name || 'No Package Selected'}</div>
                   </div>
                   <span style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', background: batch.status === 'Running' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.05)', color: batch.status === 'Running' ? 'var(--success)' : 'var(--text-secondary)' }}>
                     {batch.status || 'Scheduled'}
                   </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Trainer:</span> 
                    <strong style={{ color: 'var(--text-primary)' }}>{batch.trainer?.name || 'Unassigned'}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Room:</span> 
                    <strong style={{ color: 'var(--text-primary)' }}>{batch.room_name || 'N/A'}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Timing:</span> 
                    <strong style={{ color: 'var(--text-primary)' }}>{batch.start_time} - {batch.end_time}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'var(--text-muted)', minWidth: '70px' }}>Dates:</span> 
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {batch.start_date ? new Date(batch.start_date).toLocaleDateString() : 'N/A'} - {batch.end_date ? new Date(batch.end_date).toLocaleDateString() : 'N/A'}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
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
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {!studentData.fees || studentData.fees.length === 0 ? (
        <div style={{ padding: '80px 0', textAlign: 'center' }}>
          <DollarSign size={64} color="var(--text-muted)" style={{ opacity: 0.2, marginBottom: '16px', margin: '0 auto' }} />
          <h3 style={{ color: 'var(--text-secondary)', fontWeight: '600', fontSize: '20px' }}>No Fees Configured</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>This student does not have any fee ledgers generated yet.</p>
        </div>
      ) : (
        studentData.fees.map((fee: any) => (
          <div key={fee.id} className="glass-panel" style={{ padding: '32px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--border-glass)' }}>
              <div>
                <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', margin: '0 0 8px 0' }}>{fee.package?.package_name || 'Standard Package'}</h3>
                {fee.package?.gst_percentage > 0 && (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ padding: '2px 6px', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--primary)', borderRadius: '4px', fontWeight: '600' }}>
                      {fee.package.gst_percentage}% GST Included
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '12px' }}>
                  {fee.payment_status === 'Paid' && <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>Fully Paid</span>}
                  {fee.payment_status === 'Partial' && <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-orange)' }}>Partially Paid</span>}
                  {fee.payment_status === 'Pending' && <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)' }}>Pending</span>}
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  onClick={() => handlePrint(fee, null)}
                  className="btn-secondary" 
                  style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Printer size={16} /> Print Summary
                </button>
                {fee.payment_status !== 'Paid' && (
                  <button 
                    onClick={() => setSelectedFee(fee)}
                    className="btn-primary" 
                    style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <DollarSign size={16} /> Collect Payment
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '24px', marginBottom: '32px' }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Base Amount</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{fee.total_amount}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Discount</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--success)' }}>-₹{fee.discount}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Net Payable</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>₹{fee.final_amount}</div>
              </div>
              <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <div style={{ fontSize: '12px', color: 'var(--success)', marginBottom: '4px' }}>Total Paid</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--success)' }}>₹{fee.paid_amount}</div>
              </div>
              <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <div style={{ fontSize: '12px', color: 'var(--accent-pink)', marginBottom: '4px' }}>Pending Balance</div>
                <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--accent-pink)' }}>₹{fee.pending_amount}</div>
              </div>
            </div>

            <h4 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '16px', paddingBottom: '8px', borderBottom: '1px dashed var(--border-glass)' }}>Payment History</h4>
            
            {!fee.payments || fee.payments.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', fontStyle: 'italic' }}>No payments recorded yet.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Date</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Amount</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Mode</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Ref. No</th>
                    <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '12px', borderBottom: '1px solid var(--border-glass)', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {fee.payments.map((payment: any) => (
                    <tr key={payment.id} className="hover-row" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '14px' }}>{new Date(payment.payment_date).toLocaleDateString()}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--success)', fontSize: '14px', fontWeight: '600' }}>₹{payment.amount}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '14px' }}>{payment.payment_mode}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '14px' }}>{payment.reference_no || '-'}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button 
                          onClick={() => handlePrint(fee, payment)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '600' }}
                        >
                          <Printer size={14} /> Print Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))
      )}
    </div>
  );

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return '--:--';
    try {
      const parts = timeStr.split(':');
      if (parts.length < 2) return timeStr;
      const h = parseInt(parts[0], 10);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${String(h12).padStart(2, '0')}:${parts[1]} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'Present': return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>Present</span>;
      case 'Absent': return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)' }}>Absent</span>;
      case 'Late': return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-orange)' }}>Late</span>;
      case 'Half-day': return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>Half-day</span>;
      default: return <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(255, 255, 255, 0.1)', color: 'var(--text-muted)' }}>{status}</span>;
    }
  };

  const renderAttendanceTab = () => (
    <div className="fade-in glass-panel" style={{ padding: '24px' }}>
      <h3 style={{ color: 'var(--text-primary)', fontWeight: '700', fontSize: '18px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <CalendarCheck size={20} color="var(--primary)" /> Attendance Records
      </h3>
      
      {loadingAttendance ? (
        <div style={{ padding: '60px', textAlign: 'center' }}>
          <div className="loading-spinner"></div>
        </div>
      ) : attendanceRecords.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>No attendance records found for this student.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Date</th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Batch</th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Status</th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Login Time</th>
                <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontWeight: '600', fontSize: '12px', borderBottom: '1px solid var(--border-glass)' }}>Logout Time</th>
              </tr>
            </thead>
            <tbody>
              {attendanceRecords.map((record: any) => (
                <tr key={record.id} className="hover-row" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '12px 16px', color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500' }}>
                    {new Date(record.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                    {record.batchName}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    {getStatusBadge(record.status)}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                    {formatTime(record.checkIn)}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                    {formatTime(record.checkOut)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );



  const enrollFingerprint = async () => {
     setIsScanningFingerprint(true);
     setScanStatus('scanning');
     setScanMessage('Initializing Precision PB510 Scanner...');
     
     try {
        // Wait a brief moment so UI can render
        await new Promise(resolve => setTimeout(resolve, 800));
        setScanMessage('Scanner active. Please place your finger on the device.');
        
        // Aadhaar RD Service standard XML payload for capture
        const captureXML = '<?xml version="1.0"?> <PidOptions ver="1.0"> <Opts fCount="1" fType="0" iCount="0" pCount="0" format="0" pidVer="2.0" timeout="10000" env="P" /> </PidOptions>';
        
        let activePort = null;
        
        let notReadyReason = '';
        
        // Scan ports 11100 to 11105 for active RD service
        for (let port = 11100; port <= 11105; port++) {
           try {
              // Standard discovery is method: RDSERVICE on root (or /rd/info)
              const res = await fetch(`http://127.0.0.1:${port}`, { method: 'RDSERVICE' });
              if (res.ok) {
                 const text = await res.text();
                 if (text.includes('status="READY"')) {
                    activePort = port;
                    break;
                 } else if (text.includes('status="NOTREADY"')) {
                    // Extract info attribute if present
                    const infoMatch = text.match(/info="([^"]*)"/);
                    if (infoMatch && infoMatch[1]) {
                       notReadyReason = infoMatch[1];
                    } else {
                       notReadyReason = "Device is connected but NOT READY.";
                    }
                 }
              }
           } catch (e) {
              // Port not active, continue scanning
           }
        }

        if (!activePort) {
           throw new Error(notReadyReason ? `DEVICE_NOT_READY:${notReadyReason}` : 'RD_SERVICE_NOT_FOUND');
        }

        try {
            const response = await fetch(`http://127.0.0.1:${activePort}/rd/capture`, {
               method: 'CAPTURE',
               headers: {
                   'Content-Type': 'text/xml'
               },
               body: captureXML
            });

            if (!response.ok) {
               throw new Error('Device not connected or RD service not running');
            }

            const textData = await response.text();
            
            // Strict XML Validation
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(textData, "text/xml");
            const resp = xmlDoc.getElementsByTagName("Resp")[0];
            const dataNode = xmlDoc.getElementsByTagName("Data")[0];
            
            const errCode = resp ? resp.getAttribute("errCode") : null;
            const errInfo = resp ? resp.getAttribute("errInfo") : "Unknown Error";
            const dataContent = dataNode ? dataNode.textContent : "";

            if (errCode === "0" && dataContent && dataContent.trim() !== "") {
               setScanStatus('success');
               setScanMessage('Fingerprint captured successfully!');
               
               // Save the encrypted PID template to backend
               await fetch(`${import.meta.env.VITE_API_BASE ?? ''}/api/biometric/enroll`, {
                   method: 'POST',
                   headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                   body: JSON.stringify({
                     student_id: studentId,
                     fingerprint_template: btoa(textData) // Base64 encode the XML
                   })
               });
               
               setTimeout(() => {
                 triggerToast('Fingerprint enrolled successfully!', 'success');
                 setIsScanningFingerprint(false);
                 setScanStatus('idle');
                 fetchStudent();
               }, 1500);
            } else {
               setScanStatus('info');
               setScanMessage(errCode === "0" ? 'Fingerprint not detected. Please try again.' : `Capture failed: ${errInfo}`);
               console.error("RD Service Error:", textData);
               setTimeout(() => { setIsScanningFingerprint(false); setScanStatus('idle'); }, 4000);
            }
        } catch (networkError) {
            console.error("RD Service Connection Error:", networkError);
            setScanStatus('info');
            setScanMessage('Connection failed. Make sure Precision RD service is running and device is connected.');
            setTimeout(() => { setIsScanningFingerprint(false); setScanStatus('idle'); }, 4000);
        }
     } catch (error: any) {
        setScanStatus('info');
        if (error.message && error.message.startsWith('DEVICE_NOT_READY:')) {
            const reason = error.message.split(':')[1];
            setScanMessage(`Scanner is connected but NOT READY: ${reason}`);
        } else if (error.message === 'RD_SERVICE_NOT_FOUND') {
            setScanMessage('RD Service not found. Please check if the service is running.');
        } else {
            setScanMessage('An unexpected error occurred.');
        }
     }
  };

  const handleSaveZkId = async (customId?: string) => {
    const idToSave = customId !== undefined ? customId : zkUserId;
    try {
      await fetch(`${import.meta.env.VITE_API_BASE ?? ''}/api/biometric/enroll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          student_id: studentId,
          device_user_id: idToSave
        })
      });
      triggerToast('ZK Device User ID saved & linked successfully! ✅', 'success');
      fetchStudent();
    } catch (err) {
      triggerToast('Failed to link ZK Device User ID.', 'info');
    }
  };

  const handlePushToZkDevice = async () => {
    const defaultId = zkUserId || String(studentData?.id || '');
    if (!defaultId) {
      triggerToast('Please enter a valid ZK Device User ID first.', 'info');
      return;
    }
    await handleSaveZkId(defaultId);
    triggerToast(`Command pushed to ZK Device for ID ${defaultId}! Please ask student to place finger 3 times on the machine screen. ⚡`, 'success');
  };

  const renderBiometricTab = () => (
    <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
      
      {/* Fingerprint Enrollment (USB Desktop Reader) */}
      <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'rgba(255,255,255,0.02)', textAlign: 'center' }}>
         <div style={{ padding: '24px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '50%', marginBottom: '24px' }}>
            <Fingerprint size={64} color="var(--success)" />
         </div>
         <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>Fingerprint Enrollment</h3>
         <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '32px', lineHeight: '1.6' }}>
           Connect your Precision PB510 / Mantra MFS110 scanner via USB. Ensure RD service is running.
         </p>
         
         {studentData.fingerprint_template ? (
           <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', width: '100%' }}>
             <span style={{ padding: '8px 16px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)', borderRadius: '20px', fontWeight: '600', fontSize: '13px' }}>
               ✓ Enrolled
             </span>
             <button onClick={enrollFingerprint} className="btn-secondary" style={{ width: '100%', maxWidth: '250px' }}>
               Re-scan Fingerprint
             </button>
           </div>
         ) : (
           <button onClick={enrollFingerprint} className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', maxWidth: '250px', padding: '12px' }}>
             <Fingerprint size={18} /> Start Capture
           </button>
         )}
      </div>

      {/* ZKSoftware Device Enrollment & Mapping (Zero Breaking Additive Feature) */}
      <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'rgba(255,255,255,0.02)', textAlign: 'center' }}>
         <div style={{ padding: '24px', background: 'rgba(6, 182, 212, 0.1)', borderRadius: '50%', marginBottom: '24px' }}>
            <Fingerprint size={64} color="var(--accent-cyan)" />
         </div>
         <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>ZKSoftware Standalone Machine</h3>
         <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px', lineHeight: '1.6' }}>
           Link & register student on your physical ZK Biometric Terminal (LAN / USB Sync).
         </p>
         
         <div style={{ width: '100%', maxWidth: '250px', marginBottom: '16px', textAlign: 'left' }}>
           <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
             ZK Device User ID / Mapping No:
           </label>
           <div style={{ display: 'flex', gap: '8px' }}>
             <input
               type="text"
               className="glass-input"
               style={{ width: '100%', padding: '8px 12px', fontSize: '14px', textAlign: 'center', fontWeight: '700', color: 'var(--accent-cyan)' }}
               value={zkUserId}
               onChange={(e) => setZkUserId(e.target.value)}
               placeholder={`Default: ${studentData?.id || ''}`}
             />
           </div>
         </div>

         {studentData?.device_user_id ? (
           <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', width: '100%', maxWidth: '250px' }}>
             <span style={{ padding: '6px 14px', background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)', borderRadius: '20px', fontWeight: '600', fontSize: '13px' }}>
               ✓ Linked (ID: {studentData.device_user_id})
             </span>
             <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
               <button onClick={() => handleSaveZkId()} className="btn-secondary" style={{ flex: 1, padding: '10px 8px', fontSize: '12px' }}>
                 Update ID
               </button>
               <button onClick={handlePushToZkDevice} className="btn-primary" style={{ flex: 1, padding: '10px 8px', fontSize: '12px', background: 'var(--accent-cyan)' }}>
                 Re-Push Scan
               </button>
             </div>
           </div>
         ) : (
           <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '250px' }}>
             <button onClick={handlePushToZkDevice} className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', padding: '12px', background: 'var(--accent-cyan)' }}>
               <Fingerprint size={18} /> Push & Register in ZK
             </button>
             <button onClick={() => handleSaveZkId()} className="btn-secondary" style={{ width: '100%', padding: '8px', fontSize: '12px' }}>
               Save Manual Device ID
             </button>
           </div>
         )}
      </div>

      {/* Scanning Modal Overlay */}
      {isScanningFingerprint && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel pulse-indicator" style={{ width: '400px', padding: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', background: 'var(--bg-card)', border: scanStatus === 'success' ? '2px solid var(--success)' : scanStatus === 'info' ? '2px solid var(--accent-pink)' : '2px solid var(--primary)', borderRadius: '24px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
            
            <div style={{ padding: '24px', borderRadius: '50%', marginBottom: '24px', backgroundColor: scanStatus === 'success' ? 'rgba(16, 185, 129, 0.1)' : scanStatus === 'info' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(109, 40, 217, 0.1)', animation: scanStatus === 'scanning' ? 'pulse 2s infinite' : 'none' }}>
              {scanStatus === 'success' ? (
                 <CheckCircle size={80} color="var(--success)" />
              ) : scanStatus === 'info' ? (
                 <AlertCircle size={80} color="var(--accent-pink)" />
              ) : (
                 <Fingerprint size={80} color="var(--primary)" style={{ animation: 'bounce 2s infinite' }} />
              )}
            </div>
            
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '12px' }}>
               {scanStatus === 'scanning' ? 'Scanning...' : scanStatus === 'success' ? 'Success!' : 'Failed'}
            </h2>
            
            <p style={{ fontSize: '15px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '32px' }}>
               {scanMessage}
            </p>

            {scanStatus === 'info' && (
               <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
                 <button onClick={() => { setIsScanningFingerprint(false); setScanStatus('idle'); }} className="btn-secondary" style={{ width: '100%' }}>
                    Close
                 </button>
               </div>
            )}
            {scanStatus === 'scanning' && (
               <button onClick={() => { setIsScanningFingerprint(false); setScanStatus('idle'); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '13px', textDecoration: 'underline' }}>
                  Cancel
               </button>
            )}
          </div>
        </div>
      )}

      {/* Face Enrollment */}
      <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'rgba(255,255,255,0.02)', textAlign: 'center' }}>
         <div style={{ padding: '24px', background: 'rgba(168, 85, 247, 0.1)', borderRadius: '50%', marginBottom: '24px' }}>
            <Camera size={64} color="var(--accent-purple)" />
         </div>
         <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>Face Recognition</h3>
         <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '32px', lineHeight: '1.6' }}>
           Use your device's webcam to capture the student's face for AI recognition check-ins.
         </p>
         
         {studentData.face_encoding ? (
           <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', width: '100%' }}>
             <span style={{ padding: '8px 16px', background: 'rgba(168, 85, 247, 0.15)', color: 'var(--accent-purple)', borderRadius: '20px', fontWeight: '600', fontSize: '13px' }}>
               ✓ AI Face Descriptor Enrolled
             </span>
             <button onClick={() => setIsFaceModalOpen(true)} className="btn-secondary" style={{ width: '100%', maxWidth: '250px' }}>
               Retake Photo
             </button>
           </div>
         ) : (
           <button onClick={() => setIsFaceModalOpen(true)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', maxWidth: '250px', padding: '12px', background: 'var(--accent-purple)' }}>
             <Camera size={18} /> Open Webcam
           </button>
         )}
      </div>
      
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
            <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'var(--bg-main)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', border: '3px solid var(--primary)', boxShadow: '0 8px 16px rgba(109, 40, 217, 0.2)', overflow: 'hidden' }}>
              {studentData.photo ? (
                <a href={`${import.meta.env.VITE_API_BASE || ''}/storage/${studentData.photo}`} target="_blank" rel="noreferrer" style={{ width: '100%', height: '100%', display: 'block' }}>
                  <img src={`${import.meta.env.VITE_API_BASE || ''}/storage/${studentData.photo}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </a>
              ) : (
                <User size={48} color="var(--primary)" />
              )}
            </div>
            <span style={{ 
              display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '700', fontSize: '13px', padding: '6px 12px', borderRadius: '20px',
              color: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)',
              background: studentData.status === 'Completed' ? 'rgba(168, 85, 247, 0.1)' : studentData.status === 'Transfer' ? 'rgba(245, 158, 11, 0.1)' : studentData.status === 'Dropout' ? 'rgba(239, 68, 68, 0.1)' : studentData.status === 'Active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)'
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: studentData.status === 'Completed' ? 'var(--accent-purple)' : studentData.status === 'Transfer' ? 'var(--accent-orange)' : studentData.status === 'Dropout' ? 'var(--accent-pink)' : studentData.status === 'Active' ? 'var(--success)' : 'var(--text-muted)' }}></span>
              {studentData.status} Student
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
            <button 
              onClick={() => setActiveTab('biometric')}
              style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '10px', cursor: 'pointer', background: activeTab === 'biometric' ? 'rgba(6, 182, 212, 0.1)' : 'transparent', color: activeTab === 'biometric' ? 'var(--accent-cyan)' : 'var(--text-secondary)', border: activeTab === 'biometric' ? '1px solid rgba(6, 182, 212, 0.2)' : '1px solid transparent', width: '100%', textAlign: 'left', fontWeight: '600', transition: 'all 0.2s' }}
            >
              <Fingerprint size={18} /> Biometric Setup
            </button>
          </div>
        </div>

        {/* Right Dynamic Content Pane */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {activeTab === 'personal' && renderPersonalTab()}
          {activeTab === 'academics' && renderAcademicsTab()}
          {activeTab === 'fees' && renderFeesTab()}
          {activeTab === 'attendance' && renderAttendanceTab()}
          {activeTab === 'biometric' && renderBiometricTab()}
        </div>
      </div>

      <StudentEditModal
        show={isEditModalOpen}
        studentData={studentData}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveEdit}
        triggerToast={triggerToast}
      />

      {selectedFee && (
        <PaymentModal 
          feeId={selectedFee.id}
          studentName={`${studentData.first_name} ${studentData.last_name}`}
          pendingAmount={Number(selectedFee.pending_amount)}
          onClose={() => setSelectedFee(null)}
          onSuccess={() => {
            setSelectedFee(null);
            fetchStudent();
            triggerToast('Payment successfully recorded!', 'success');
          }}
        />
      )}

      {/* Hidden Print Container injected into body */}
      {createPortal(
        <FeeReceiptPrint 
          feeData={printFee} 
          paymentData={printPayment} 
          studentData={studentData} 
        />,
        document.body
      )}

      <FaceEnrollmentModal
        isOpen={isFaceModalOpen}
        onClose={() => setIsFaceModalOpen(false)}
        studentId={Number(studentId)}
        onSuccess={(faceEncoding) => {
          setStudentData((prev: any) => ({ ...prev, face_encoding: faceEncoding }));
          setIsFaceModalOpen(false);
          fetchStudent();
        }}
        triggerToast={triggerToast}
      />
    </div>
  );
};

export default StudentProfilePage;
