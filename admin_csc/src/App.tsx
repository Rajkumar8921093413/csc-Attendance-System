import { useState, useEffect } from 'react';
import './App.css';

// Services
import { courseService } from './services/courseService';
import { staffService } from './services/staffService';
import { packageService } from './services/packageService';
import { studentService } from './services/studentService';
import { batchService } from './services/batchService';

// Components
import ToastNotification from './components/ToastNotification';
import ForgotPasswordModal from './components/ForgotPasswordModal';
import LoginView from './components/LoginView';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import HardwareSimulator from './components/HardwareSimulator';
import FaceKiosk from './components/FaceKiosk';
import OverviewTab from './components/OverviewTab';
import StudentsTab from './components/StudentsTab';
import StudentProfilePage from './components/StudentProfilePage';
import StaffTab from './components/StaffTab';
import StaffModal from './components/StaffModal';
import CoursesTab from './components/CoursesTab';
import CourseModal from './components/CourseModal';
import PackagesTab from './components/PackagesTab';
import PackageModal from './components/PackageModal';
import BatchesTab from './components/BatchesTab';
import BatchAddEditPage from './components/BatchAddEditPage';
import BatchViewPage from './components/BatchViewPage';
import TimetableTab from './components/TimetableTab';
import OffersTab from './components/OffersTab';
import FeesTab from './components/FeesTab';
import ExpensesTab from './components/ExpensesTab';
import AttendanceTab from './components/AttendanceTab';
import ProfileTab from './components/ProfileTab';
import ReportsTab from './components/ReportsTab';
import AnalyticsDashboard from './components/ReportsDashboard';
import StudentAddEditPage from './components/StudentAddEditPage';
import NotificationsTab from './components/NotificationsTab';
import SettingsTab from './components/SettingsTab';
import ChatWidget from './components/ChatWidget';

// Types
import type { User, ToastConfig, CourseItem, StaffMember, AttendanceLog, InstituteProfile } from './types';

function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeTab, setActiveTab] = useState<string>(() => {
    return sessionStorage.getItem('csc_active_tab') || 'dashboard';
  });
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [biometricActive, setBiometricActive] = useState<boolean>(true);
  const [faceAiActive, setFaceAiActive] = useState<boolean>(true);
  const [geminiAiActive, setGeminiAiActive] = useState<boolean>(true);
  
  // Authentication states
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    const savedAuth = sessionStorage.getItem('csc_current_user');
    return savedAuth ? true : false;
  });
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedAuth = sessionStorage.getItem('csc_current_user');
    return savedAuth ? JSON.parse(savedAuth) : null;
  });

  // Institute Profile
  const [instituteProfile, setInstituteProfile] = useState<InstituteProfile>(() => {
    const saved = localStorage.getItem('csc_institute_profile');
    if (saved) return JSON.parse(saved);
    return {
      name: 'Computer Software College',
      phone: '+91 98765 43210',
      email: 'admin@csc-institute.com',
      gstin: '33AAAAA0000A1Z5',
      address: '123, Main Road, Tech Park, Chennai - 600001, Tamil Nadu, India',
      logoUrl: null
    };
  });

  useEffect(() => {
    localStorage.setItem('csc_institute_profile', JSON.stringify(instituteProfile));
  }, [instituteProfile]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
        const res = await fetch(`${API_BASE}/api/settings/profile`);
        const data = await res.json();
        if (data.success && data.profile) {
          setInstituteProfile(prev => ({
            ...prev,
            ...data.profile,
            logoUrl: data.profile.logoUrl || prev.logoUrl // fallback
          }));
        }
      } catch (err) {
        console.error('Failed to load profile from backend', err);
      }
    };
    fetchProfile();
  }, []);
  
  // Core state
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  
  // Pagination & Scroll States
  const [studentPage, setStudentPage] = useState<number>(1);
  const [hasMoreStudents, setHasMoreStudents] = useState<boolean>(true);
  
  // Student Profile View State
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(() => {
    return sessionStorage.getItem('csc_selected_student_id') || null;
  });

  // Loading states
  const [coursesLoading, setCoursesLoading] = useState<boolean>(false);
  const [staffLoading, setStaffLoading] = useState<boolean>(false);
  const [packagesLoading, setPackagesLoading] = useState<boolean>(false);
  const [studentsLoading, setStudentsLoading] = useState<boolean>(false);
  const [batchesLoading, setBatchesLoading] = useState<boolean>(false);
  
  // Editing states
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [editingPackage, setEditingPackage] = useState<any>(null);
  const [editingBatch, setEditingBatch] = useState<any>(null);
  const [viewingBatch, setViewingBatch] = useState<any>(null);
  
  // Modal states
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);
  const [showAddStaffModal, setShowAddStaffModal] = useState<boolean>(false);
  const [showAddCourseModal, setShowAddCourseModal] = useState<boolean>(false);

  // Toast notifications
  const [toast, setToast] = useState<ToastConfig>({
    show: false,
    message: '',
    type: 'success'
  });

  // System Stats (Dynamic)
  const [stats, setStats] = useState({
    totalStudents: 156,
    activeStudents: 148,
    presentStudents: 114,
    absentStudents: 34,
    totalStaff: 18,
    presentStaff: 15,
    runningBatches: 8,
    totalCourses: 3,
    totalPackages: 6,
    pendingFees: 45000,
    todayCollection: 12500,
    monthlyCollection: 185000
  });

  // Attendance log updates in real-time via simulator
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([
    { id: '101', name: 'Priya Dharshini', code: 'CSC-STU-002', type: 'Student', time: '09:15 AM', method: 'Face AI', status: 'Present' },
    { id: '102', name: 'Ms. M. Kavitha', code: 'CSC-STF-002', type: 'Staff', time: '09:20 AM', method: 'Fingerprint', status: 'Present' },
    { id: '103', name: 'Naveen Kumar', code: 'CSC-STU-005', type: 'Student', time: '09:30 AM', method: 'Manual', status: 'Present' },
    { id: '104', name: 'Sneha', code: 'CSC-STU-006', type: 'Student', time: '09:40 AM', method: 'Face AI', status: 'Present' },
    { id: '105', name: 'Koushika', code: 'CSC-STU-004', type: 'Student', time: '10:05 AM', method: 'Manual', status: 'Late' }
  ]);

  // Search filter for lists
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All');

  // Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Update theme tag in HTML element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Persist active tab selection to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('csc_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (selectedStudentId) {
      sessionStorage.setItem('csc_selected_student_id', selectedStudentId);
    } else {
      sessionStorage.removeItem('csc_selected_student_id');
    }
  }, [selectedStudentId]);

  // Redirect restricted tabs for Staff
  useEffect(() => {
    if (isLoggedIn && currentUser?.role === 'Staff') {
      if (['staff', 'fees', 'settings'].includes(activeTab)) {
        setActiveTab('dashboard');
      }
    }
  }, [activeTab, isLoggedIn, currentUser]);

  // Auto hide toast
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast(prev => ({ ...prev, show: false }));
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  const loadInitialData = async () => {
    try {
      setCoursesLoading(true);
      setStaffLoading(true);
      setPackagesLoading(true);
      setBatchesLoading(true);
      
      const [coursesData, staffData, packagesData, batchesData] = await Promise.all([
        courseService.getCourses(),
        staffService.getStaff(),
        packageService.getPackages(),
        batchService.getBatches()
      ]);
      
      setCourses(coursesData);
      setStaff(staffData);
      setPackages(packagesData);
      setBatches(batchesData);
      
    } catch (error) {
      console.error("Failed to load initial data", error);
      triggerToast('Failed to load application data.', 'info');
    } finally {
      setCoursesLoading(false);
      setStaffLoading(false);
      setPackagesLoading(false);
      setBatchesLoading(false);
    }
  };

  const loadStudents = async (pageToLoad: number, isNewSearch: boolean = false, signal?: AbortSignal) => {
    try {
      setStudentsLoading(true);
      const res = await studentService.getStudents(pageToLoad, searchQuery, filterType, signal);
      
      setStudents(prev => isNewSearch ? res.data : [...prev, ...res.data]);
      setHasMoreStudents(res.current_page < res.last_page);
      setStudentPage(res.current_page);
      setStats(prev => ({ ...prev, totalStudents: res.total }));
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Error fetching students:', error);
        triggerToast('Failed to load students from server.', 'info');
      }
    } finally {
      setTimeout(() => setStudentsLoading(false), 400);
    }
  };

  // Debounced search and filter for students
  useEffect(() => {
    if (activeTab !== 'students') return;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      loadStudents(1, true, controller.signal);
    }, 400); // 400ms debounce
    
    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [searchQuery, filterType, activeTab]);

  useEffect(() => {
    if (isLoggedIn) {
      loadInitialData();
    }
  }, [isLoggedIn]);

  // Function to show toast
  const triggerToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ show: true, message, type });
  };

  const handleLoginSubmit = (emailVal: string, passwordVal: string) => {
    if (!emailVal.trim() || !passwordVal.trim()) {
      triggerToast('Please fill in all fields.', 'info');
      return;
    }

    const emailLower = emailVal.trim().toLowerCase();
    const password = passwordVal.trim();

    if (emailLower === 'admin' && password === 'password') {
      const userObj: User = {
        name: 'Admin Director',
        role: 'Admin',
        email: 'admin'
      };
      setCurrentUser(userObj);
      setIsLoggedIn(true);
      setActiveTab('dashboard');
      triggerToast('Welcome back, Admin Director!', 'success');
      sessionStorage.setItem('csc_current_user', JSON.stringify(userObj));
    } else if (emailLower === 'staff' && password === 'password') {
      const userObj: User = {
        name: 'Dr. A. Ramesh',
        role: 'Staff',
        email: 'staff'
      };
      setCurrentUser(userObj);
      setIsLoggedIn(true);
      setActiveTab('dashboard');
      triggerToast('Welcome back, Dr. Ramesh!', 'success');
      sessionStorage.setItem('csc_current_user', JSON.stringify(userObj));
    } else {
      triggerToast('Invalid credentials. Try admin/password or staff/password.', 'info');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser(null);
    setActiveTab('dashboard');
    sessionStorage.removeItem('csc_current_user');
    sessionStorage.removeItem('csc_active_tab');
    triggerToast('You have been securely logged out.', 'info');
  };

  const handleStudentClick = async (id: string) => {
    setSelectedStudentId(id);
    setActiveTab('student_profile');
  };

  const handleSuccessfulCheckIn = (
    code: string, 
    type: 'Student' | 'Staff', 
    method: 'Face AI' | 'Fingerprint', 
    name: string
  ) => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const newLog: AttendanceLog = {
      id: (attendanceLogs.length + 101).toString(),
      name,
      code,
      type,
      time: timeString,
      method,
      status: 'Present'
    };

    setAttendanceLogs(prev => [newLog, ...prev]);

    setStats(prev => {
      if (type === 'Student') {
        return {
          ...prev,
          presentStudents: prev.presentStudents + 1,
          absentStudents: Math.max(0, prev.absentStudents - 1)
        };
      } else {
        return {
          ...prev,
          presentStaff: prev.presentStaff + 1
        };
      }
    });

    triggerToast(`${method} match verified! Welcome, ${name}.`, 'success');
  };

  const addCourse = () => {
    if (currentUser?.role !== 'Admin') {
      triggerToast('Only administrators can add new courses.', 'info');
      return;
    }
    setEditingCourse(null);
    setShowAddCourseModal(true);
  };

  const editCourse = (course: CourseItem) => {
    if (currentUser?.role !== 'Admin') {
      triggerToast('Only administrators can edit courses.', 'info');
      return;
    }
    setEditingCourse(course);
    setShowAddCourseModal(true);
  };

  const closeCourseModal = () => {
    setShowAddCourseModal(false);
    setEditingCourse(null);
  };

  const handleCreateOrUpdateCourse = async (payload: {
    name: string;
    category: string;
    description: string;
    duration: string;
    hours: number;
    topics: string[];
  }) => {
    const apiPayload = {
      name: payload.name,
      category: payload.category,
      description: payload.description,
      duration: payload.duration,
      hours: payload.hours,
      topics: payload.topics
    };

    if (editingCourse) {
      try {
        const updatedCourseObj = await courseService.updateCourse(editingCourse.id, apiPayload);
        setCourses(prev => prev.map(c => c.id === editingCourse.id ? updatedCourseObj : c));
        triggerToast(`Course "${updatedCourseObj.name}" has been updated!`, 'success');
      } catch (error: any) {
        console.error('Error updating course on backend:', error);
        triggerToast(error.message || 'Error updating course.', 'info');
      }
    } else {
      try {
        const newCourseObj = await courseService.createCourse(apiPayload);
        setCourses(prev => [...prev, newCourseObj]);
        setStats(prev => ({
          ...prev,
          totalCourses: prev.totalCourses + 1
        }));
        triggerToast(`Course "${newCourseObj.name}" has been published and saved!`, 'success');
      } catch (error: any) {
        console.error('Error saving course to backend:', error);
        triggerToast(error.message || 'Error saving course.', 'info');
      }
    }

    closeCourseModal();
  };

  const handleCreateOrUpdateStaff = async (payload: {
    name: string;
    email: string;
    mobile: string;
    gender: string;
    dob: string;
    department: string;
    designation: string;
    qualification: string;
    experience?: string;
    salary: number;
    joining_date: string;
    emergency_contact: string;
    address: string;
  }) => {
    if (editingStaff) {
      try {
        const updatedObj = await staffService.updateStaff(editingStaff.id, payload);
        setStaff(prev => prev.map(s => s.id === editingStaff.id ? updatedObj : s));
        triggerToast(`Instructor "${updatedObj.name}" has been successfully updated!`, 'success');
      } catch (error: any) {
        console.error('Error updating staff:', error);
        triggerToast(error.message || 'Failed to update staff member.', 'info');
      }
    } else {
      try {
        const newStaffObj = await staffService.createStaff(payload);
        setStaff(prev => [...prev, newStaffObj]);
        setStats(prev => ({
          ...prev,
          totalStaff: prev.totalStaff + 1
        }));
        triggerToast(`Instructor "${newStaffObj.name}" has been successfully registered!`, 'success');
      } catch (error: any) {
        console.error('Error saving staff to database:', error);
        triggerToast(error.message || 'Failed to create staff member.', 'info');
      }
    }
    setShowAddStaffModal(false);
    setEditingStaff(null);
  };

  const handleCreateOrUpdatePackage = async (payload: {
    package_name: string;
    description: string;
    original_amount: number;
    discount_amount: number;
    gst_percentage: number;
    final_amount: number;
    duration_hours: number;
    daily_hours: number;
    status: string;
    course_ids: number[];
  }) => {
    if (editingPackage) {
      try {
        const updatedObj = await packageService.updatePackage(editingPackage.id, payload);
        setPackages(prev => prev.map(p => p.id === editingPackage.id ? updatedObj : p));
        triggerToast(`Package "${updatedObj.package_name}" successfully updated!`, 'success');
      } catch (error: any) {
        console.error('Error updating package:', error);
        triggerToast(error.message || 'Failed to update package.', 'info');
      }
    } else {
      try {
        const newPackage = await packageService.createPackage(payload);
        setPackages(prev => [...prev, newPackage]);
        setStats(prev => ({
          ...prev,
          totalPackages: prev.totalPackages + 1
        }));
        triggerToast(`Package "${newPackage.package_name}" successfully created!`, 'success');
      } catch (error: any) {
        console.error('Error saving package to database:', error);
        triggerToast(error.message || 'Failed to create package.', 'info');
      }
    }
    setIsPackageModalOpen(false);
    setEditingPackage(null);
  };

  const handleCreateOrUpdateBatch = async (batchData: any) => {
    try {
      if (editingBatch) {
        await batchService.updateBatch(editingBatch.id, batchData);
        triggerToast('Batch successfully updated!');
      } else {
        await batchService.createBatch(batchData);
        triggerToast('Batch successfully created!');
      }
      
      // Refresh batches
      setBatchesLoading(true);
      const updatedBatches = await batchService.getBatches();
      setBatches(updatedBatches);
      
      setActiveTab('batches'); // Return to list view
    } catch (error: any) {
      console.error('Failed to save batch:', error);
      triggerToast(error.message || 'Failed to save batch.', 'info');
    } finally {
      setBatchesLoading(false);
      setEditingBatch(null);
    }
  };

  return (
    <div className="app-container">
      {/* Floating AI Chat Widget */}
      <ChatWidget theme={theme} geminiAiActive={geminiAiActive} />

      <ToastNotification toast={toast} />

      {isLoggedIn ? (
        <>
          <Sidebar 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            studentsCount={students.length} 
            staffCount={staff.length} 
            currentUser={currentUser} 
            onLogout={handleLogout} 
            isOpen={isSidebarOpen}
            setIsOpen={setIsSidebarOpen}
            instituteProfile={instituteProfile}
          />

          <main className="main-panel">
            <Header 
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              biometricActive={biometricActive}
              setBiometricActive={setBiometricActive}
              faceAiActive={faceAiActive}
              setFaceAiActive={setFaceAiActive}
              geminiAiActive={geminiAiActive}
              setGeminiAiActive={setGeminiAiActive}
              theme={theme}
              setTheme={setTheme}
              currentUser={currentUser}
              setActiveTab={setActiveTab}
              triggerToast={triggerToast}
            />

            <div className="content-viewport">
              {activeTab === 'dashboard' && (
                <OverviewTab 
                  stats={stats} 
                  attendanceLogs={attendanceLogs} 
                  triggerToast={triggerToast} 
                  instituteProfile={instituteProfile}
                />
              )}

              {activeTab === 'attendance' && (
                <AttendanceTab triggerToast={triggerToast} />
              )}

              {activeTab === 'students' && (
                <StudentsTab 
                  students={students} 
                  searchQuery={searchQuery} 
                  setSearchQuery={setSearchQuery} 
                  filterType={filterType} 
                  setFilterType={setFilterType} 
                  currentUser={currentUser} 
                  studentsLoading={studentsLoading}
                  hasMoreStudents={hasMoreStudents}
                  loadMore={() => {
                    if (!studentsLoading && hasMoreStudents) {
                      loadStudents(studentPage + 1);
                    }
                  }}
                  onStudentClick={handleStudentClick}
                  onAddStudent={() => setActiveTab('student_add')}
                />
              )}

              {activeTab === 'student_profile' && selectedStudentId && (
                <StudentProfilePage 
                  studentId={selectedStudentId} 
                  onBack={() => {
                    setSelectedStudentId(null);
                    setActiveTab('students');
                  }}
                  triggerToast={triggerToast}
                />
              )}

              {activeTab === 'staff' && (
                <StaffTab 
                  staff={staff} 
                  staffLoading={staffLoading}
                  onAddStaffTrigger={() => { setEditingStaff(null); setShowAddStaffModal(true); }}
                  onEditStaffTrigger={(stf) => { setEditingStaff(stf); setShowAddStaffModal(true); }}
                />
              )}

              {activeTab === 'courses' && (
                <CoursesTab 
                  courses={courses} 
                  coursesLoading={coursesLoading} 
                  currentUser={currentUser} 
                  onAddCourse={addCourse} 
                  onEditCourse={editCourse} 
                />
              )}

              {activeTab === 'packages' && (
                <PackagesTab 
                  packages={packages}
                  packagesLoading={packagesLoading}
                  onAddPackageTrigger={() => { setEditingPackage(null); setIsPackageModalOpen(true); }}
                  onEditPackageTrigger={(pkg) => { setEditingPackage(pkg); setIsPackageModalOpen(true); }}
                />
              )}

              {activeTab === 'batches' && (
                <BatchesTab
                  batches={batches}
                  batchesLoading={batchesLoading}
                  onAddBatchTrigger={() => { setEditingBatch(null); setActiveTab('batch_add'); }}
                  onEditBatchTrigger={(batch) => { setEditingBatch(batch); setActiveTab('batch_edit'); }}
                  onViewBatchTrigger={(batch) => { setViewingBatch(batch); setActiveTab('batch_view'); }}
                />
              )}

              {(activeTab === 'batch_add' || activeTab === 'batch_edit') && (
                <BatchAddEditPage
                  editingBatch={editingBatch}
                  courses={courses}
                  staff={staff}
                  onBack={() => setActiveTab('batches')}
                  onSubmit={handleCreateOrUpdateBatch}
                  triggerToast={triggerToast}
                />
              )}

              {activeTab === 'batch_view' && (
                <BatchViewPage
                  batch={viewingBatch}
                  onBack={() => setActiveTab('batches')}
                />
              )}

              {activeTab === 'timetable' && (
                <TimetableTab
                  batches={batches}
                  staff={staff}
                />
              )}

              {activeTab === 'expenses' && (
                <ExpensesTab 
                  triggerToast={triggerToast as any}
                />
              )}

              {activeTab === 'offers' && (
                <OffersTab triggerToast={triggerToast} />
              )}

              {activeTab === 'fees' && (
                <FeesTab />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsDashboard />
              )}

              {activeTab === 'reports' && (
                <ReportsTab />
              )}

              {activeTab === 'notifications' && (
                <NotificationsTab triggerToast={triggerToast} />
              )}

              {activeTab === 'settings' && (
                <SettingsTab 
                  theme={theme}
                  setTheme={setTheme}
                  biometricActive={biometricActive}
                  setBiometricActive={setBiometricActive}
                  faceAiActive={faceAiActive}
                  setFaceAiActive={setFaceAiActive}
                  triggerToast={triggerToast}
                  instituteProfile={instituteProfile}
                  setInstituteProfile={setInstituteProfile}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileTab currentUser={currentUser} />
              )}

              {activeTab === 'student_add' && (
                <StudentAddEditPage 
                  onBack={() => {
                    setActiveTab('students');
                    loadStudents(1, true); // Refresh list
                  }}
                  packages={packages}
                  batches={batches}
                />
              )}

              {activeTab === 'kiosk' && (
                <FaceKiosk
                  isOpen={true}
                  onClose={() => setActiveTab('dashboard')}
                  students={students}
                  staff={staff}
                  onSuccessfulCheckIn={handleSuccessfulCheckIn}
                  triggerToast={triggerToast}
                />
              )}
            </div>
          </main>

          <HardwareSimulator 
            students={students}
            staff={staff}
            biometricActive={biometricActive}
            faceAiActive={faceAiActive}
            onSuccessfulCheckIn={handleSuccessfulCheckIn}
            triggerToast={triggerToast}
            onStartKiosk={() => setActiveTab('kiosk')}
          />
        </>
      ) : (
        <LoginView 
          onLogin={handleLoginSubmit} 
          onForgotTrigger={() => setShowForgotModal(true)} 
        />
      )}

      <ForgotPasswordModal 
        show={showForgotModal} 
        onClose={() => setShowForgotModal(false)} 
        triggerToast={triggerToast} 
      />

      <CourseModal 
        show={showAddCourseModal} 
        editingCourse={editingCourse} 
        onClose={closeCourseModal} 
        onSubmit={handleCreateOrUpdateCourse} 
        triggerToast={triggerToast} 
      />

      <StaffModal
        show={showAddStaffModal}
        editingStaff={editingStaff}
        onClose={() => { setShowAddStaffModal(false); setEditingStaff(null); }}
        onSubmit={handleCreateOrUpdateStaff}
        triggerToast={triggerToast}
      />

      {isPackageModalOpen && (
        <PackageModal 
          show={isPackageModalOpen}
          editingPackage={editingPackage}
          courses={courses}
          onClose={() => setIsPackageModalOpen(false)} 
          onSubmit={handleCreateOrUpdatePackage}
          triggerToast={triggerToast}
        />
      )}
    </div>
  );
}

export default App;
