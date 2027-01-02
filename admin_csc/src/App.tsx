import { useState, useEffect, useCallback } from 'react';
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

import OverviewTab from './components/OverviewTab';
import PerformanceMonitorTab from './components/PerformanceMonitorTab';
import StudentsTab from './components/StudentsTab';
import StudentProfilePage from './components/StudentProfilePage';
import StaffTab from './components/StaffTab';
import StaffModal from './components/StaffModal';
import StaffAttendancePage from './components/StaffAttendancePage';
import CoursesTab from './components/CoursesTab';
import CourseModal from './components/CourseModal';
import PackagesTab from './components/PackagesTab';
import PackageModal from './components/PackageModal';
import BatchesTab from './components/BatchesTab';
import BatchAddEditPage from './components/BatchAddEditPage';
import BatchViewPage from './components/BatchViewPage';
import BatchPlannerTab from './components/BatchPlannerTab';
import StaffBatchesTab from './components/StaffBatchesTab';
import RolesManager from './components/RolesManager';
import OffersTab from './components/OffersTab';
import FeesTab from './components/FeesTab';
import ExpensesTab from './components/ExpensesTab';
import ProfileTab from './components/ProfileTab';
import ReportsTab from './components/ReportsTab';

import StudentAddEditPage from './components/StudentAddEditPage';
import StudentLeadsTab from './components/StudentLeadsTab';
import DirectEnquiriesTab from './components/DirectEnquiriesTab';
import NotificationsTab from './components/NotificationsTab';
import PosTab, { type PosSubTab } from './components/pos/PosTab';
import SettingsTab from './components/SettingsTab';
import ChatWidget from './components/ChatWidget';
import InstallPwaModal from './components/InstallPwaModal';

// Types
import type { ToastConfig, CourseItem, StaffMember, InstituteProfile, StudentLead, DirectEnquiry, BirthdayItem } from './types';
import { getLowStockItems, type PosItem } from './services/posService';
import { apiFetch } from './utils/api';
import {
  getStoredThemeMode,
  getStoredThemePalette,
  THEME_MODE_STORAGE_KEY,
  THEME_PALETTE_STORAGE_KEY,
  type ThemeMode,
  type ThemePalette,
} from './constants/themes';

function App() {
  const [theme, setTheme] = useState<ThemeMode>(getStoredThemeMode);
  const [palette, setPalette] = useState<ThemePalette>(getStoredThemePalette);
  const [activeTab, setActiveTab] = useState<string>(() => {
    const saved = sessionStorage.getItem('csc_active_tab');
    if (saved === 'timetable') return 'batch_planner';
    return saved || 'dashboard';
  });
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [selectedLeadForAdmission, setSelectedLeadForAdmission] = useState<StudentLead | null>(null);
  const [selectedDirectEnquiryForAdmission, setSelectedDirectEnquiryForAdmission] = useState<DirectEnquiry | null>(null);
  const [leadsCount, setLeadsCount] = useState<number>(0);
  const [directEnquiriesCount, setDirectEnquiriesCount] = useState<number>(0);
  const [todayBirthdays, setTodayBirthdays] = useState<BirthdayItem[]>([]);
  const [lowStockItems, setLowStockItems] = useState<PosItem[]>([]);
  const [posInitialSubTab, setPosInitialSubTab] = useState<PosSubTab>('catalog');
  const [posInitialLowStockOnly, setPosInitialLowStockOnly] = useState<boolean>(false);
  const [posNavNonce, setPosNavNonce] = useState<number>(0);
  const [prefillRestockItem, setPrefillRestockItem] = useState<PosItem | null>(null);
  const [initialViewLeadId, setInitialViewLeadId] = useState<number | null>(null);
  const [initialViewEnquiryId, setInitialViewEnquiryId] = useState<number | null>(null);
  const [faceAiActive, setFaceAiActive] = useState<boolean>(true);
  const [geminiAiActive, setGeminiAiActive] = useState<boolean>(true);
  const [biometricActive, setBiometricActive] = useState<boolean>(false);
  
  // Authentication states
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    const token = sessionStorage.getItem('csc_token');
    return token ? true : false;
  });
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const savedAuth = sessionStorage.getItem('csc_current_user');
    return savedAuth ? JSON.parse(savedAuth) : null;
  });
  const [isLoginLoading, setIsLoginLoading] = useState<boolean>(false);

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
    if (instituteProfile?.name) {
      document.title = instituteProfile.name;
    }
    if (instituteProfile?.logoUrl) {
      let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = instituteProfile.logoUrl;
    }
  }, [instituteProfile]);

  useEffect(() => {
    const fetchPublicBranding = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL ?? '/api';
        const res = await fetch(`${API_URL}/public/branding`, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && data.profile) {
          setInstituteProfile(prev => ({
            ...prev,
            ...data.profile,
            logoUrl: data.profile.logoUrl ?? prev.logoUrl,
          }));
        }
      } catch (err) {
        console.error('Failed to load public branding from backend', err);
      }
    };
    fetchPublicBranding();
  }, []);

  const refreshBirthdays = useCallback(async () => {
    if (!isLoggedIn) {
      setTodayBirthdays([]);
      return;
    }
    try {
      const API_URL = import.meta.env.VITE_API_URL ?? '/api';
      const res = await apiFetch(`${API_URL}/birthdays/today`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.birthdays)) {
        setTodayBirthdays(data.birthdays);
      }
    } catch {
      // ignore background birthday check errors
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) {
      setTodayBirthdays([]);
      return;
    }
    refreshBirthdays();
  }, [isLoggedIn, refreshBirthdays]);

  const refreshLowStock = useCallback(async () => {
    if (!isLoggedIn) {
      setLowStockItems([]);
      return;
    }
    try {
      const res = await getLowStockItems();
      setLowStockItems(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // ignore background low-stock check errors
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) {
      setLowStockItems([]);
      return;
    }
    refreshLowStock();
  }, [isLoggedIn, refreshLowStock]);

  // Auto-refresh currentUser & RBAC permissions from /me so newly enabled modules (like POS) appear without re-login
  useEffect(() => {
    if (!isLoggedIn) return;
    let cancelled = false;
    const refreshUserPermissions = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL ?? '/api';
        const res = await apiFetch(`${API_URL}/me`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.success && data.user) {
          setCurrentUser(data.user);
          try {
            sessionStorage.setItem('csc_current_user', JSON.stringify(data.user));
          } catch {
            // ignore storage errors
          }
        }
      } catch {
        // ignore background refresh errors
      }
    };
    refreshUserPermissions();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn) {
      const fetchLeadBadges = async () => {
        try {
          const API_BASE = import.meta.env.VITE_API_BASE ?? '';
          const [schoolRes, directRes] = await Promise.all([
            apiFetch(`${API_BASE}/api/student-leads?per_page=1`),
            apiFetch(`${API_BASE}/api/direct-enquiries?per_page=1`),
          ]);
          const [schoolData, directData] = await Promise.all([schoolRes.json(), directRes.json()]);
          if (schoolData.success && schoolData.stats) {
            setLeadsCount(schoolData.stats.total - (schoolData.stats.admitted || 0));
          }
          if (directData.success && directData.stats) {
            setDirectEnquiriesCount(directData.stats.total - (directData.stats.admitted || 0));
          }
        } catch (err) {
          // ignore background count fetch failure
        }
      };
      fetchLeadBadges();
    }
  }, [isLoggedIn, activeTab]);
  
  // Core state
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  
  // Pagination & Scroll States
  const [studentPage, setStudentPage] = useState<number>(1);
  const [hasMoreStudents, setHasMoreStudents] = useState<boolean>(true);
  
  const [coursePage, setCoursePage] = useState<number>(1);
  const [hasMoreCourses, setHasMoreCourses] = useState<boolean>(true);

  const [staffPage, setStaffPage] = useState<number>(1);
  const [hasMoreStaff, setHasMoreStaff] = useState<boolean>(true);

  const [packagePage, setPackagePage] = useState<number>(1);
  const [hasMorePackages, setHasMorePackages] = useState<boolean>(true);

  const [batchPage, setBatchPage] = useState<number>(1);
  const [hasMoreBatches, setHasMoreBatches] = useState<boolean>(true);
  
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
  
  // Stats states
  const [courseStats, setCourseStats] = useState({ total: 0, active: 0, inactive: 0 });
  const [packageStats, setPackageStats] = useState({ total: 0, active: 0, inactive: 0 });
  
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



  // Search filter for lists
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All');

  // Sidebar state (desktop persisted, <=1024px drawer starts closed)
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (window.innerWidth <= 1024) return false;
    const saved = localStorage.getItem('csc_sidebar_collapsed');
    if (saved === 'true') return false;
    if (saved === 'false') return true;
    return window.innerWidth >= 1280;
  });

  const handleSetSidebarOpen = useCallback((next: boolean) => {
    setIsSidebarOpen(next);
    if (typeof window !== 'undefined' && window.innerWidth > 1024) {
      try {
        localStorage.setItem('csc_sidebar_collapsed', next ? 'false' : 'true');
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 1024) {
        setIsSidebarOpen(false);
      } else {
        const saved = localStorage.getItem('csc_sidebar_collapsed');
        setIsSidebarOpen(saved === 'true' ? false : window.innerWidth >= 1280);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSelectPosSection = useCallback((subTab: PosSubTab, lowStockOnly: boolean = false) => {
    setPosInitialSubTab(subTab);
    setPosInitialLowStockOnly(lowStockOnly);
    setPosNavNonce((n) => n + 1);
    setActiveTab('pos');
  }, []);

  const handlePosSubTabSync = useCallback((subTab: PosSubTab, lowStockOnly: boolean) => {
    setPosInitialSubTab(subTab);
    setPosInitialLowStockOnly(lowStockOnly);
  }, []);

  const handleOpenBirthdayProfile = useCallback((item: BirthdayItem) => {
    if (item.type === 'student') {
      setSelectedStudentId(String(item.id));
      setActiveTab('student_profile');
    } else if (item.type === 'school_lead') {
      setInitialViewLeadId(item.id);
      setActiveTab('student_leads');
    } else if (item.type === 'direct_enquiry') {
      setInitialViewEnquiryId(item.id);
      setActiveTab('direct_enquiries');
    }
  }, []);

  // PWA Install State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPwaModal, setShowPwaModal] = useState<boolean>(false);

  // Capture the beforeinstallprompt event
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  // Show PWA install modal if on dashboard and prompt is available
  useEffect(() => {
    if (isLoggedIn && activeTab === 'dashboard' && deferredPrompt) {
      // Small delay so it doesn't pop up too aggressively
      const timer = setTimeout(() => {
        setShowPwaModal(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isLoggedIn, activeTab, deferredPrompt]);

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    setShowPwaModal(false);
    // Show the install prompt
    deferredPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    // We've used the prompt, and can't use it again, throw it away
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  // Sync theme mode and Royal palette to document root & localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-palette', palette);
    try {
      localStorage.setItem(THEME_MODE_STORAGE_KEY, theme);
      localStorage.setItem(THEME_PALETTE_STORAGE_KEY, palette);
    } catch {
      // ignore storage errors
    }
  }, [theme, palette]);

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

  // Helper to check permission
  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete' = 'view') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  // Redirect restricted tabs dynamically
  useEffect(() => {
    if (isLoggedIn && currentUser) {
      const allowedModules = ['dashboard', 'monitor', 'students', 'staff', 'courses', 'packages', 'batches', 'offers', 'fees', 'pos', 'settings'];
      const currentModule = activeTab === 'kiosk' ? 'kiosk' : activeTab === 'monitor' ? 'dashboard' : activeTab; 

      // If activeTab is a core module and the user lacks view permission
      if (allowedModules.includes(currentModule) && !checkPermission(currentModule, 'view')) {
        // Find the first module they DO have permission for
        const fallback = allowedModules.find(m => checkPermission(m, 'view')) || 'dashboard';
        setActiveTab(fallback);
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
      
      // Conditionally fetch data based on permissions to prevent 403 errors
      const promises: Promise<any>[] = [];
      const fetchKeys: string[] = [];

      if (checkPermission('courses', 'view')) {
        promises.push(courseService.getCourses(1, searchQuery));
        fetchKeys.push('courses');
      }
      if (checkPermission('staff', 'view')) {
        promises.push(staffService.getStaff(1, searchQuery));
        fetchKeys.push('staff');
      }
      if (checkPermission('packages', 'view')) {
        promises.push(packageService.getPackages(1, searchQuery));
        fetchKeys.push('packages');
      }
      if (checkPermission('batches', 'view')) {
        promises.push(batchService.getBatches(1, searchQuery));
        fetchKeys.push('batches');
      }

      const results = await Promise.all(promises);

      results.forEach((res, index) => {
        const key = fetchKeys[index];
        if (key === 'courses') {
          setCourses(res.data || []);
          if (res.stats) setCourseStats(res.stats);
          setHasMoreCourses(res.current_page < res.last_page);
          setCoursePage(res.current_page);
        } else if (key === 'staff') {
          setStaff(res.data || []);
          setHasMoreStaff(res.current_page < res.last_page);
          setStaffPage(res.current_page);
        } else if (key === 'packages') {
          setPackages(res.data || []);
          if (res.stats) setPackageStats(res.stats);
          setHasMorePackages(res.current_page < res.last_page);
          setPackagePage(res.current_page);
        } else if (key === 'batches') {
          setBatches(res.data || []);
          setHasMoreBatches(res.current_page < res.last_page);
          setBatchPage(res.current_page);
        }
      });

      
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

  const handleCourseSearch = useCallback(async (query: string) => {
    try {
      setCoursesLoading(true);
      const res = await courseService.getCourses(1, query);
      setCourses(res.data);
      if (res.stats) setCourseStats(res.stats);
      setHasMoreCourses(res.current_page < res.last_page);
      setCoursePage(res.current_page);
    } catch (error) {
      console.error(error);
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  const loadMoreCourses = async (pageToLoad: number) => {
    if (coursesLoading || !hasMoreCourses) return;
    try {
      setCoursesLoading(true);
      const res = await courseService.getCourses(pageToLoad, searchQuery);
      setCourses(prev => {
        const newItems = res.data.filter((item: any) => !prev.some(p => p.id === item.id));
        return [...prev, ...newItems];
      });
      if (res.stats) setCourseStats(res.stats);
      setHasMoreCourses(res.current_page < res.last_page);
      setCoursePage(res.current_page);
    } catch (error) {
      console.error(error);
    } finally {
      setCoursesLoading(false);
    }
  };

  const loadMoreStaff = async (pageToLoad: number) => {
    if (staffLoading || !hasMoreStaff) return;
    try {
      setStaffLoading(true);
      const res = await staffService.getStaff(pageToLoad, searchQuery);
      setStaff(prev => {
        const newItems = res.data.filter((item: any) => !prev.some(p => p.id === item.id));
        return [...prev, ...newItems];
      });
      setHasMoreStaff(res.current_page < res.last_page);
      setStaffPage(res.current_page);
    } catch (error) {
      console.error(error);
    } finally {
      setStaffLoading(false);
    }
  };

  const handlePackageSearch = useCallback(async (query: string) => {
    try {
      setPackagesLoading(true);
      const res = await packageService.getPackages(1, query);
      setPackages(res.data);
      if (res.stats) setPackageStats(res.stats);
      setHasMorePackages(res.current_page < res.last_page);
      setPackagePage(res.current_page);
    } catch (error) {
      console.error(error);
    } finally {
      setPackagesLoading(false);
    }
  }, []);

  const loadMorePackages = async (pageToLoad: number) => {
    if (packagesLoading || !hasMorePackages) return;
    try {
      setPackagesLoading(true);
      const res = await packageService.getPackages(pageToLoad, searchQuery);
      setPackages(prev => {
        const newItems = res.data.filter((item: any) => !prev.some(p => p.id === item.id));
        return [...prev, ...newItems];
      });
      if (res.stats) setPackageStats(res.stats);
      setHasMorePackages(res.current_page < res.last_page);
      setPackagePage(res.current_page);
    } catch (error) {
      console.error(error);
    } finally {
      setPackagesLoading(false);
    }
  };

  const loadMoreBatches = async (pageToLoad: number) => {
    if (batchesLoading || !hasMoreBatches) return;
    try {
      setBatchesLoading(true);
      const res = await batchService.getBatches(pageToLoad, searchQuery);
      setBatches(prev => {
        const newItems = res.data.filter((item: any) => !prev.some(p => p.id === item.id));
        return [...prev, ...newItems];
      });
      setHasMoreBatches(res.current_page < res.last_page);
      setBatchPage(res.current_page);
    } catch (error) {
      console.error(error);
    } finally {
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
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Error fetching students:', error);
        triggerToast(`Failed to load students from server: ${error.message}`, 'info');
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

  // Function to show toast (ref-stable so child effects never re-run on toast updates)
  const triggerToast = useCallback((message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ show: true, message, type });
  }, []);

  const handleLoginSubmit = async (emailVal: string, passwordVal: string) => {
    if (!emailVal.trim() || !passwordVal.trim()) {
      triggerToast('Please fill in all fields.', 'info');
      return;
    }

    try {
      setIsLoginLoading(true);
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailVal, password: passwordVal })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCurrentUser(data.user);
        setIsLoggedIn(true);
        setActiveTab('dashboard');
        triggerToast(`Welcome back, ${data.user.name}!`, 'success');
        sessionStorage.setItem('csc_token', data.token);
        sessionStorage.setItem('csc_current_user', JSON.stringify(data.user));
      } else {
        triggerToast(data.message || 'Invalid credentials.', 'info');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Network error during login.', 'info');
    } finally {
      setIsLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const token = sessionStorage.getItem('csc_token');
      if (token) {
        await fetch(`${API_BASE}/api/logout`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
    } catch (e) {
      console.error(e);
    }
    setIsLoggedIn(false);
    setCurrentUser(null);
    setActiveTab('dashboard');
    sessionStorage.removeItem('csc_token');
    sessionStorage.removeItem('csc_current_user');
    sessionStorage.removeItem('csc_active_tab');
    triggerToast('You have been securely logged out.', 'info');
  };

  const handleStudentClick = async (id: string) => {
    setSelectedStudentId(id);
    setActiveTab('student_profile');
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
          setCourses(prev => [newCourseObj, ...prev]);
          triggerToast(`Course "${newCourseObj.name}" has been created!`, 'success');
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
    shift_time_from?: string;
    shift_time_to?: string;
    role_id: number;
    course_ids?: number[];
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
          triggerToast(`Staff member "${newStaffObj.name}" has been added!`, 'success');
      } catch (error: any) {
        console.error('Error saving staff to database:', error);
        triggerToast(error.message || 'Failed to create staff member.', 'info');
      }
    }
    setShowAddStaffModal(false);
    setEditingStaff(null);
  };

  const handleDeleteStaff = async (stf: StaffMember) => {
    await staffService.deleteStaff(stf.id);
    setStaff(prev => prev.filter(s => s.id !== stf.id));
    triggerToast(`Staff "${stf.name}" deleted successfully.`, 'success');
  };

  const handleRefreshStaff = async () => {
    try {
      setStaffLoading(true);
      const res = await staffService.getStaff(1, '');
      setStaff(res.data);
      setHasMoreStaff(res.current_page < res.last_page);
      setStaffPage(res.current_page);
    } catch (error: any) {
      triggerToast(error?.message || 'Failed to refresh staff.', 'warning');
    } finally {
      setStaffLoading(false);
    }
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
        const newPackageObj = await packageService.createPackage(payload);
          setPackages(prev => [newPackageObj, ...prev]);
          triggerToast(`Package "${newPackageObj.package_name}" has been created!`, 'success');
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
      const updatedBatches = await batchService.getBatches(1);
      setBatches(updatedBatches.data);
      setHasMoreBatches(updatedBatches.current_page < updatedBatches.last_page);
      setBatchPage(updatedBatches.current_page);
      
      setActiveTab('batches'); // Return to list view
    } catch (error: any) {
      console.error('Failed to save batch:', error);
      triggerToast(error.message || 'Failed to save batch.', 'info');
    } finally {
      setBatchesLoading(false);
      setEditingBatch(null);
    }
  };

  const handleDeleteBatch = async (batch: any) => {
    try {
      await batchService.deleteBatch(batch.id);
      setBatches(prev => prev.filter(b => b.id !== batch.id));

      try {
        const updatedBatches = await batchService.getBatches(1);
        setBatches(updatedBatches.data || []);
        setHasMoreBatches(updatedBatches.current_page < updatedBatches.last_page);
        setBatchPage(updatedBatches.current_page);
      } catch {
        // Keep optimistic removal if background refresh fails
      }

      if (viewingBatch?.id === batch.id || activeTab === 'batch_view') {
        setViewingBatch(null);
        setActiveTab('batches');
      }

      triggerToast(`Batch "${batch.batch_name}" deleted successfully.`, 'success');
    } catch (error: any) {
      console.error('Failed to delete batch:', error);
      triggerToast(error?.message || 'Failed to delete batch.', 'warning');
      throw error;
    }
  };

  return (
    <div className="app-container">
      <ToastNotification toast={toast} />

      {isLoggedIn ? (
        <>
          {/* Floating AI Chat Widget (strictly visible after login) */}
          <ChatWidget
            theme={theme}
            geminiAiActive={geminiAiActive}
            lowStockCount={lowStockItems.length}
            todayBirthdaysCount={todayBirthdays.length}
          />
          {isSidebarOpen && (
            <div
              className="sidebar-backdrop"
              onClick={() => handleSetSidebarOpen(false)}
              aria-hidden="true"
            />
          )}
          <Sidebar 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            posSubTab={posInitialSubTab}
            posLowStockOnly={posInitialLowStockOnly}
            onSelectPosSection={handleSelectPosSection}
            studentsCount={students.length} 
            leadsCount={leadsCount}
            directEnquiriesCount={directEnquiriesCount}
            lowStockCount={lowStockItems.length}
            staffCount={staff.length} 
            currentUser={currentUser} 
            onLogout={handleLogout} 
            isOpen={isSidebarOpen}
            setIsOpen={handleSetSidebarOpen}
            instituteProfile={instituteProfile}
          />

          <main className="main-panel">
            <Header 
              searchQuery={searchQuery}
              biometricActive={biometricActive}
              setBiometricActive={setBiometricActive}
              setSearchQuery={setSearchQuery}

              geminiAiActive={geminiAiActive}
              setGeminiAiActive={setGeminiAiActive}
              theme={theme}
              setTheme={setTheme}
              palette={palette}
              setPalette={setPalette}
              currentUser={currentUser}
              setActiveTab={setActiveTab}
              triggerToast={triggerToast}
              onToggleSidebar={() => handleSetSidebarOpen(!isSidebarOpen)}
              todayBirthdays={todayBirthdays}
              onOpenBirthdayProfile={handleOpenBirthdayProfile}
              onRefreshBirthdays={refreshBirthdays}
              lowStockItems={lowStockItems}
              onQuickRestockItem={(item) => {
                setPrefillRestockItem(item);
                setPosInitialSubTab('purchase');
                setPosInitialLowStockOnly(false);
                setPosNavNonce((n) => n + 1);
                setActiveTab('pos');
              }}
              instituteName={instituteProfile?.name}
            />

            <div className="content-viewport">
              {activeTab === 'dashboard' && (
                <OverviewTab 
                  triggerToast={triggerToast} 
                  instituteProfile={instituteProfile}
                  setActiveTab={setActiveTab}
                  currentUser={currentUser}
                  onNavigatePos={(subTab, lowStockOnly = false, prefillItem) => {
                    setPrefillRestockItem(prefillItem || null);
                    setPosInitialSubTab(subTab);
                    setPosInitialLowStockOnly(lowStockOnly);
                    setPosNavNonce((n) => n + 1);
                    setActiveTab('pos');
                  }}
                />
              )}
              {activeTab === 'monitor' && (
                <PerformanceMonitorTab
                  triggerToast={triggerToast}
                  instituteProfile={instituteProfile}
                />
              )}

              {/* {activeTab === 'attendance' && (
                <AttendanceTab triggerToast={triggerToast} />
              )} */}

              {activeTab === 'staff_attendance' && (
                <StaffAttendancePage triggerToast={triggerToast} />
              )}

              {activeTab === 'student_leads' && (
                <StudentLeadsTab 
                  currentUser={currentUser}
                  onConvertToAdmission={(lead) => {
                    setSelectedDirectEnquiryForAdmission(null);
                    setSelectedLeadForAdmission(lead);
                    setActiveTab('student_add');
                  }}
                  showToast={(msg, type) => triggerToast(msg, type || 'success')}
                  initialViewLeadId={initialViewLeadId}
                  onClearInitialViewLead={() => setInitialViewLeadId(null)}
                  instituteName={instituteProfile?.name}
                  onRefreshBirthdays={refreshBirthdays}
                />
              )}

              {activeTab === 'direct_enquiries' && (
                <DirectEnquiriesTab
                  packages={packages}
                  checkPermission={checkPermission}
                  onConvertToAdmission={(enquiry) => {
                    setSelectedLeadForAdmission(null);
                    setSelectedDirectEnquiryForAdmission(enquiry);
                    setActiveTab('student_add');
                  }}
                  triggerToast={(msg, type) => triggerToast(msg, type === 'error' ? 'warning' : (type || 'info'))}
                  initialViewEnquiryId={initialViewEnquiryId}
                  onClearInitialViewEnquiry={() => setInitialViewEnquiryId(null)}
                  instituteName={instituteProfile?.name}
                  onRefreshBirthdays={refreshBirthdays}
                />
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
                  onRefreshStudents={() => loadStudents(1, true)}
                  onLowStockChanged={refreshLowStock}
                  triggerToast={triggerToast}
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
                  currentUser={currentUser}
                  instituteProfile={instituteProfile}
                  isBirthdayWishedToday={todayBirthdays.some(
                    (b) => b.type === 'student' && String(b.id) === String(selectedStudentId) && Boolean(b.wished_today)
                  )}
                  onRefreshBirthdays={refreshBirthdays}
                  onLowStockChanged={refreshLowStock}
                  onStudentDeleted={() => {
                    setSelectedStudentId(null);
                    setActiveTab('students');
                    loadStudents(1, true);
                    refreshLowStock();
                  }}
                />
              )}

              {activeTab === 'staff' && (
                <StaffTab 
                  staff={staff} 
                  staffLoading={staffLoading}
                  hasMoreStaff={hasMoreStaff}
                  loadMore={() => {
                    if (!staffLoading && hasMoreStaff) {
                      loadMoreStaff(staffPage + 1);
                    }
                  }}
                  onAddStaffTrigger={() => { setEditingStaff(null); setShowAddStaffModal(true); }}
                  onEditStaffTrigger={(stf) => { setEditingStaff(stf); setShowAddStaffModal(true); }}
                  onDeleteStaffTrigger={handleDeleteStaff}
                  onRefreshStaff={handleRefreshStaff}
                  currentUser={currentUser}
                  triggerToast={triggerToast}
                />
              )}

              {activeTab === 'courses' && (
                <CoursesTab 
                  courses={courses} 
                  coursesLoading={coursesLoading}
                  hasMoreCourses={hasMoreCourses}
                  loadMore={() => {
                    if (!coursesLoading && hasMoreCourses) {
                      loadMoreCourses(coursePage + 1);
                    }
                  }}
                  currentUser={currentUser} 
                  onAddCourse={addCourse} 
                  onEditCourse={editCourse} 
                  courseStats={courseStats}
                  onSearch={handleCourseSearch}
                />
              )}

              {activeTab === 'packages' && (
                <PackagesTab 
                  packages={packages}
                  packagesLoading={packagesLoading}
                  hasMorePackages={hasMorePackages}
                  loadMore={() => {
                    if (!packagesLoading && hasMorePackages) {
                      loadMorePackages(packagePage + 1);
                    }
                  }}
                  onAddPackageTrigger={() => { setEditingPackage(null); setIsPackageModalOpen(true); }}
                  onEditPackageTrigger={(pkg) => { setEditingPackage(pkg); setIsPackageModalOpen(true); }}
                  currentUser={currentUser}
                  packageStats={packageStats}
                  onSearch={handlePackageSearch}
                />
              )}

              {activeTab === 'batch_planner' && (
                <BatchPlannerTab
                  currentUser={currentUser}
                  triggerToast={triggerToast}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'staff_batches' && (
                <StaffBatchesTab
                  currentUser={currentUser}
                  triggerToast={triggerToast}
                />
              )}

              {activeTab === 'batches' && (
                <BatchesTab 
                  batches={batches}
                  batchesLoading={batchesLoading}
                  hasMoreBatches={hasMoreBatches}
                  loadMore={() => {
                    if (!batchesLoading && hasMoreBatches) {
                      loadMoreBatches(batchPage + 1);
                    }
                  }}
                  onAddBatchTrigger={() => { setEditingBatch(null); setActiveTab('batch_add'); }}
                  onEditBatchTrigger={(batch) => { setEditingBatch(batch); setActiveTab('batch_edit'); }}
                  onViewBatchTrigger={(batch) => { setViewingBatch(batch); setActiveTab('batch_view'); }}
                  onDeleteBatchTrigger={handleDeleteBatch}
                  currentUser={currentUser}
                />
              )}

              {(activeTab === 'batch_add' || activeTab === 'batch_edit') && (
                <BatchAddEditPage
                  editingBatch={editingBatch}
                  onBack={() => setActiveTab('batches')}
                  onSubmit={handleCreateOrUpdateBatch}
                  onEditOtherBatch={(batch) => { setEditingBatch(batch); setActiveTab('batch_edit'); }}
                  triggerToast={triggerToast}
                />
              )}

              {activeTab === 'batch_view' && (
                <BatchViewPage
                  batch={viewingBatch}
                  onBack={() => setActiveTab('batches')}
                  currentUser={currentUser}
                  onEdit={(b) => {
                    setEditingBatch(b);
                    setActiveTab('batch_edit');
                  }}
                  onDelete={handleDeleteBatch}
                />
              )}

              {activeTab === 'roles' && (
                <RolesManager triggerToast={triggerToast} currentUser={currentUser} />
              )}

              {activeTab === 'expenses' && (
                <ExpensesTab 
                  triggerToast={triggerToast as any}
                />
              )}

              {activeTab === 'pos' && (
                <PosTab
                  currentUser={currentUser}
                  packages={packages}
                  courses={courses}
                  triggerToast={triggerToast}
                  instituteProfile={instituteProfile}
                  initialSubTab={posInitialSubTab}
                  initialLowStockOnly={posInitialLowStockOnly}
                  navNonce={posNavNonce}
                  onSubTabSync={handlePosSubTabSync}
                  prefillRestockItem={prefillRestockItem}
                  onClearPrefillRestock={() => setPrefillRestockItem(null)}
                  onLowStockChanged={refreshLowStock}
                />
              )}

              {activeTab === 'offers' && (
                <OffersTab triggerToast={triggerToast} currentUser={currentUser} />
              )}

              {activeTab === 'fees' && (
                <FeesTab
                  triggerToast={triggerToast as any}
                  onLowStockChanged={refreshLowStock}
                />
              )}


              {activeTab === 'reports' && (
                <ReportsTab />
              )}

              {activeTab === 'notifications' && (
                <NotificationsTab triggerToast={triggerToast} />
              )}

              {activeTab === 'settings' && (
                <SettingsTab 
                  biometricActive={biometricActive}
                  setBiometricActive={setBiometricActive}
                  theme={theme}
                  setTheme={setTheme}
                  palette={palette}
                  setPalette={setPalette}
                  faceAiActive={faceAiActive}
                  setFaceAiActive={setFaceAiActive}
                  triggerToast={triggerToast}
                  instituteProfile={instituteProfile}
                  setInstituteProfile={setInstituteProfile}
                  onOpenRoles={() => setActiveTab('roles')}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileTab currentUser={currentUser} triggerToast={triggerToast} />
              )}

              {activeTab === 'student_add' && (
                <StudentAddEditPage 
                  onBack={() => {
                    const fromLead = !!selectedLeadForAdmission;
                    const fromEnquiry = !!selectedDirectEnquiryForAdmission;
                    setSelectedLeadForAdmission(null);
                    setSelectedDirectEnquiryForAdmission(null);
                    setActiveTab(fromEnquiry ? 'direct_enquiries' : (fromLead ? 'student_leads' : 'students'));
                    loadStudents(1, true); // Refresh list
                  }}
                  initialLeadData={selectedLeadForAdmission}
                  initialDirectEnquiryData={selectedDirectEnquiryForAdmission}
                  triggerToast={triggerToast}
                  onAddPackageTrigger={() => { setEditingPackage(null); setIsPackageModalOpen(true); }}
                />
              )}

              {/* {activeTab === 'kiosk' && (
                <FaceKiosk
                  isOpen={true}
                  onClose={() => setActiveTab('dashboard')}
                  students={students}
                  staff={staff}
                  onSuccessfulCheckIn={handleSuccessfulCheckIn}
                  triggerToast={triggerToast}
                />
              )} */}
            </div>
          </main>
        </>
      ) : (
        <LoginView 
          onLogin={handleLoginSubmit} 
          onForgotTrigger={() => setShowForgotModal(true)} 
          isLoading={isLoginLoading}
          instituteProfile={instituteProfile}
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
          onClose={() => setIsPackageModalOpen(false)} 
          onSubmit={handleCreateOrUpdatePackage}
          triggerToast={triggerToast}
        />
      )}

      {showPwaModal && (
        <InstallPwaModal 
          onClose={() => setShowPwaModal(false)}
          onInstall={handleInstallPwa}
        />
      )}
    </div>
  );
}

export default App;
