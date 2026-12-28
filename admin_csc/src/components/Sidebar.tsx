import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import App3DIcon from './App3DIcon';
import type { PosSubTab } from './pos/PosTab';
import type { User, InstituteProfile } from '../types';
import cscLogo from '../assets/csc-logo.png';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  posSubTab?: PosSubTab;
  posLowStockOnly?: boolean;
  onSelectPosSection?: (subTab: PosSubTab, lowStockOnly?: boolean) => void;
  studentsCount?: number;
  leadsCount?: number;
  directEnquiriesCount?: number;
  lowStockCount?: number;
  staffCount?: number;
  currentUser: User | null;
  onLogout: () => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  instituteProfile?: InstituteProfile;
}

interface FloatingTooltipState {
  label: string;
  badge?: number;
  top: number;
  left: number;
}

interface StaffSubmenuPos {
  top: number;
  left: number;
}

const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  posSubTab = 'catalog',
  posLowStockOnly = false,
  onSelectPosSection,
  lowStockCount = 0,
  currentUser,
  onLogout,
  isOpen,
  setIsOpen,
  instituteProfile
}) => {
  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState(activeTab === 'staff' || activeTab === 'staff_attendance');
  const [isPosMenuOpen, setIsPosMenuOpen] = useState(activeTab === 'pos');
  const [floatingTooltip, setFloatingTooltip] = useState<FloatingTooltipState | null>(null);
  const [staffPopoverPos, setStaffPopoverPos] = useState<StaffSubmenuPos | null>(null);
  const [posPopoverPos, setPosPopoverPos] = useState<StaffSubmenuPos | null>(null);
  const staffPopoverRef = useRef<HTMLDivElement | null>(null);
  const staffTriggerRef = useRef<HTMLDivElement | null>(null);
  const posPopoverRef = useRef<HTMLDivElement | null>(null);
  const posTriggerRef = useRef<HTMLDivElement | null>(null);

  const posMenuItems: Array<{
    key: string;
    label: string;
    subTab: PosSubTab;
    lowStockOnly: boolean;
    icon: 'layers' | 'error' | 'upload' | 'books' | 'gear' | 'clock';
    badge?: number;
  }> = [
    { key: 'catalog', label: 'Stock Catalog', subTab: 'catalog', lowStockOnly: false, icon: 'layers' },
    { key: 'low_stock', label: 'Low Stock Alerts', subTab: 'catalog', lowStockOnly: true, icon: 'error', badge: lowStockCount > 0 ? lowStockCount : undefined },
    { key: 'purchase', label: 'Quick Purchase', subTab: 'purchase', lowStockOnly: false, icon: 'upload' },
    { key: 'book_issues', label: 'Student Book Issues', subTab: 'book_issues', lowStockOnly: false, icon: 'books' },
    { key: 'services', label: 'Hardware & Service', subTab: 'services', lowStockOnly: false, icon: 'gear' },
    { key: 'movements', label: 'Stock Audit Ledger', subTab: 'movements', lowStockOnly: false, icon: 'clock' },
  ];

  const isPosSubItemActive = (item: (typeof posMenuItems)[number]) =>
    activeTab === 'pos' &&
    posSubTab === item.subTab &&
    (item.subTab !== 'catalog' || Boolean(posLowStockOnly) === item.lowStockOnly);

  const hasPermission = (moduleName: string) => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.can_view === 1 || perm?.can_view === true;
  };

  const isDesktopCollapsed = () => !isOpen && typeof window !== 'undefined' && window.innerWidth > 1024;

  const showFloatingTooltip = (e: React.SyntheticEvent<HTMLElement>, label: string, badge?: number) => {
    if (!isDesktopCollapsed()) return;
    if (label === 'Staff Management' && staffPopoverPos) return;
    if (label === 'POS & Inventory' && posPopoverPos) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setFloatingTooltip({
      label,
      badge: badge && badge > 0 ? badge : undefined,
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
  };

  const hideFloatingTooltip = () => {
    setFloatingTooltip(null);
  };

  const handleSelectTab = (tab: string) => {
    setActiveTab(tab);
    setFloatingTooltip(null);
    setStaffPopoverPos(null);
    setPosPopoverPos(null);
    if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
      setIsOpen(false);
    }
  };

  const handleSelectPosItem = (subTab: PosSubTab, lowStockOnly: boolean = false) => {
    if (onSelectPosSection) {
      onSelectPosSection(subTab, lowStockOnly);
    } else {
      setActiveTab('pos');
    }
    setFloatingTooltip(null);
    setStaffPopoverPos(null);
    setPosPopoverPos(null);
    if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
      setIsOpen(false);
    }
  };

  const handleStaffToggle = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDesktopCollapsed()) {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      setFloatingTooltip(null);
      setPosPopoverPos(null);
      setStaffPopoverPos((prev) =>
        prev
          ? null
          : {
              top: Math.min(Math.max(12, rect.top), window.innerHeight - 130),
              left: rect.right + 12,
            }
      );
      return;
    }
    setIsStaffMenuOpen(!isStaffMenuOpen);
  };

  const handlePosToggle = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDesktopCollapsed()) {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      setFloatingTooltip(null);
      setStaffPopoverPos(null);
      setPosPopoverPos((prev) =>
        prev
          ? null
          : {
              top: Math.min(Math.max(12, rect.top), window.innerHeight - 280),
              left: rect.right + 12,
            }
      );
      return;
    }
    setIsPosMenuOpen((prev) => !prev);
  };

  useEffect(() => {
    if (activeTab === 'pos') {
      setIsPosMenuOpen(true);
    }
  }, [activeTab]);

  useEffect(() => {
    if (isOpen) {
      setFloatingTooltip(null);
      setStaffPopoverPos(null);
      setPosPopoverPos(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!staffPopoverPos && !posPopoverPos) return;

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideStaff =
        (staffPopoverRef.current && staffPopoverRef.current.contains(target)) ||
        (staffTriggerRef.current && staffTriggerRef.current.contains(target));
      const insidePos =
        (posPopoverRef.current && posPopoverRef.current.contains(target)) ||
        (posTriggerRef.current && posTriggerRef.current.contains(target));
      if (!insideStaff) setStaffPopoverPos(null);
      if (!insidePos) setPosPopoverPos(null);
    };

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setStaffPopoverPos(null);
        setPosPopoverPos(null);
      }
    };

    const handleScrollOrResize = () => {
      setStaffPopoverPos(null);
      setPosPopoverPos(null);
      setFloatingTooltip(null);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [staffPopoverPos, posPopoverPos]);

  return (
    <aside className={`sidebar ${isOpen ? '' : 'collapsed'}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-img-container">
            <img
              src={instituteProfile?.logoUrl || cscLogo}
              className="logo-img"
              alt={instituteProfile?.name ? `${instituteProfile.name} Logo` : 'Institute Logo'}
              onError={(e) => {
                if (e.currentTarget.src !== cscLogo) {
                  e.currentTarget.src = cscLogo;
                }
              }}
            />
          </div>
          <div className="logo-text">
            <span className="logo-title">{instituteProfile?.name || 'Computer Software College'}</span>
            <span className="logo-subtitle">Attendance System</span>
          </div>
        </div>
        <button
          type="button"
          className="sidebar-toggle-internal"
          onClick={() => setIsOpen(!isOpen)}
          title={isOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
          aria-label={isOpen ? 'Collapse Sidebar' : 'Expand Sidebar'}
        >
          {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
        </button>
      </div>

      <div className="sidebar-menu">
        {/* 1. Core Dashboard */}
        <div className="menu-group-label">Core Dashboard</div>
        {hasPermission('dashboard') && (
          <div
            className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleSelectTab('dashboard')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Overview')}
            onFocus={(e) => showFloatingTooltip(e, 'Overview')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('dashboard'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="control-panel" size={22} className="menu-item-icon" />
              <span>Overview</span>
            </div>
          </div>
        )}

        {hasPermission('dashboard') && (
          <div
            className={`menu-item ${activeTab === 'monitor' ? 'active' : ''}`}
            onClick={() => handleSelectTab('monitor')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Performance Monitor')}
            onFocus={(e) => showFloatingTooltip(e, 'Performance Monitor')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('monitor'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="combo-chart" size={22} className="menu-item-icon" />
              <span>Performance Monitor</span>
            </div>
          </div>
        )}

        {/* 2. Finance & Inventory */}
        {(hasPermission('pos') || hasPermission('fees') || hasPermission('expenses')) && (
          <div className="menu-group-label">Finance &amp; Inventory</div>
        )}

        {hasPermission('pos') && (
          <div className={`sidebar-dropdown-group ${isOpen && isPosMenuOpen ? 'is-open' : ''}`}>
            <div
              ref={posTriggerRef}
              className={`menu-item sidebar-dropdown-trigger ${activeTab === 'pos' && !(isOpen && isPosMenuOpen) ? 'active' : ''}`}
              onClick={handlePosToggle}
              onMouseEnter={(e) => showFloatingTooltip(e, 'POS & Inventory', lowStockCount)}
              onFocus={(e) => showFloatingTooltip(e, 'POS & Inventory', lowStockCount)}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePosToggle(e as any);
                }
              }}
              style={{ justifyContent: 'space-between' }}
            >
              <div className="menu-item-left">
                <App3DIcon name="layers" size={22} className="menu-item-icon" />
                <span>POS &amp; Inventory</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {lowStockCount > 0 && !(isOpen && isPosMenuOpen) && (
                  <span className="menu-badge" style={{ backgroundColor: 'var(--danger)', color: '#ffffff' }}>
                    {lowStockCount}
                  </span>
                )}
                {isOpen && <ChevronDown size={16} className="sidebar-dropdown-chevron" />}
              </div>
            </div>

            {isOpen && isPosMenuOpen && (
              <div className="sidebar-submenu">
                {posMenuItems.map((subItem) => (
                  <div
                    key={subItem.key}
                    className={`sidebar-submenu-item ${isPosSubItemActive(subItem) ? 'active' : ''}`}
                    onClick={() => handleSelectPosItem(subItem.subTab, subItem.lowStockOnly)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectPosItem(subItem.subTab, subItem.lowStockOnly);
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name={subItem.icon} size={18} className="menu-item-icon" />
                      <span>{subItem.label}</span>
                    </div>
                    {subItem.badge !== undefined && (
                      <span className="menu-badge" style={{ backgroundColor: 'var(--danger)', color: '#ffffff' }}>
                        {subItem.badge}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {hasPermission('fees') && (
          <div
            className={`menu-item ${activeTab === 'fees' ? 'active' : ''}`}
            onClick={() => handleSelectTab('fees')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Fees Ledger')}
            onFocus={(e) => showFloatingTooltip(e, 'Fees Ledger')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('fees'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="money-bag" size={22} className="menu-item-icon" />
              <span>Fees Ledger</span>
            </div>
          </div>
        )}

        {hasPermission('expenses') && (
          <div
            className={`menu-item ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={() => handleSelectTab('expenses')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Expenses Tracking')}
            onFocus={(e) => showFloatingTooltip(e, 'Expenses Tracking')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('expenses'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="receipt" size={22} className="menu-item-icon" />
              <span>Expenses Tracking</span>
            </div>
          </div>
        )}

        {/* 3. Admissions & Academics */}
        <div className="menu-group-label">Admissions &amp; Academics</div>
        {hasPermission('students') && (
          <div
            className={`menu-item ${activeTab === 'student_leads' ? 'active' : ''}`}
            onClick={() => handleSelectTab('student_leads')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'School Leads')}
            onFocus={(e) => showFloatingTooltip(e, 'School Leads')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('student_leads'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="graduation-cap" size={22} className="menu-item-icon" />
              <span>School Leads</span>
            </div>
          </div>
        )}

        {hasPermission('students') && (
          <div
            className={`menu-item ${activeTab === 'direct_enquiries' ? 'active' : ''}`}
            onClick={() => handleSelectTab('direct_enquiries')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Direct Enquiries')}
            onFocus={(e) => showFloatingTooltip(e, 'Direct Enquiries')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('direct_enquiries'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="phone" size={22} className="menu-item-icon" />
              <span>Direct Enquiries</span>
            </div>
          </div>
        )}

        {hasPermission('students') && (
          <div
            className={`menu-item ${activeTab === 'students' ? 'active' : ''}`}
            onClick={() => handleSelectTab('students')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Students Directory')}
            onFocus={(e) => showFloatingTooltip(e, 'Students Directory')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('students'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="conference-call" size={22} className="menu-item-icon" />
              <span>Students Directory</span>
            </div>
          </div>
        )}

        {hasPermission('attendance') && (
          <div
            className={`menu-item ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => handleSelectTab('attendance')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Attendance Logs')}
            onFocus={(e) => showFloatingTooltip(e, 'Attendance Logs')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('attendance'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="fingerprint" size={22} className="menu-item-icon" />
              <span>Attendance Logs</span>
            </div>
          </div>
        )}

        {(hasPermission('staff') || hasPermission('attendance')) && (
          <div className={`sidebar-dropdown-group ${isOpen && isStaffMenuOpen ? 'is-open' : ''}`}>
            <div
              ref={staffTriggerRef}
              className={`menu-item sidebar-dropdown-trigger ${(activeTab === 'staff' || activeTab === 'staff_attendance') && !(isOpen && isStaffMenuOpen) ? 'active' : ''}`}
              onClick={handleStaffToggle}
              onMouseEnter={(e) => showFloatingTooltip(e, 'Staff Management')}
              onFocus={(e) => showFloatingTooltip(e, 'Staff Management')}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleStaffToggle(e as any);
                }
              }}
              style={{ justifyContent: 'space-between' }}
            >
              <div className="menu-item-left">
                <App3DIcon name="manager" size={22} className="menu-item-icon" />
                <span>Staff Management</span>
              </div>
              {isOpen && <ChevronDown size={16} className="sidebar-dropdown-chevron" />}
            </div>

            {isOpen && isStaffMenuOpen && (
              <div className="sidebar-submenu">
                {hasPermission('staff') && (
                  <div
                    className={`sidebar-submenu-item ${activeTab === 'staff' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('staff')}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab('staff');
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name="group" size={18} className="menu-item-icon" />
                      <span>Staff List</span>
                    </div>
                  </div>
                )}

                {hasPermission('attendance') && (
                  <div
                    className={`sidebar-submenu-item ${activeTab === 'staff_attendance' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('staff_attendance')}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab('staff_attendance');
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name="checkmark" size={18} className="menu-item-icon" />
                      <span>Staff Attendance</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {hasPermission('courses') && (
          <div
            className={`menu-item ${activeTab === 'courses' ? 'active' : ''}`}
            onClick={() => handleSelectTab('courses')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Course Catalog')}
            onFocus={(e) => showFloatingTooltip(e, 'Course Catalog')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('courses'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="books" size={22} className="menu-item-icon" />
              <span>Course Catalog</span>
            </div>
          </div>
        )}

        {hasPermission('packages') && (
          <div
            className={`menu-item ${activeTab === 'packages' ? 'active' : ''}`}
            onClick={() => handleSelectTab('packages')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Packages Details')}
            onFocus={(e) => showFloatingTooltip(e, 'Packages Details')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('packages'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="layers" size={22} className="menu-item-icon" />
              <span>Packages Details</span>
            </div>
          </div>
        )}

        {hasPermission('offers') && (
          <div
            className={`menu-item ${activeTab === 'offers' ? 'active' : ''}`}
            onClick={() => handleSelectTab('offers')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Offers')}
            onFocus={(e) => showFloatingTooltip(e, 'Offers')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('offers'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="discount" size={22} className="menu-item-icon" />
              <span>Offers</span>
            </div>
          </div>
        )}

        {hasPermission('batches') && (
          <div
            className={`menu-item ${activeTab === 'batches' ? 'active' : ''}`}
            onClick={() => handleSelectTab('batches')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Batches Setup')}
            onFocus={(e) => showFloatingTooltip(e, 'Batches Setup')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('batches'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="school" size={22} className="menu-item-icon" />
              <span>Batches Setup</span>
            </div>
          </div>
        )}

        {hasPermission('timetable') && (
          <div
            className={`menu-item ${activeTab === 'timetable' ? 'active' : ''}`}
            onClick={() => handleSelectTab('timetable')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Timetable Schedules')}
            onFocus={(e) => showFloatingTooltip(e, 'Timetable Schedules')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('timetable'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="calendar" size={22} className="menu-item-icon" />
              <span>Timetable Schedules</span>
            </div>
          </div>
        )}

        {/* 4. System & Reports */}
        <div className="menu-group-label">System &amp; Reports</div>
        {hasPermission('reports') && (
          <div
            className={`menu-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => handleSelectTab('reports')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Full Reports')}
            onFocus={(e) => showFloatingTooltip(e, 'Full Reports')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('reports'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="combo-chart" size={22} className="menu-item-icon" />
              <span>Full Reports</span>
            </div>
          </div>
        )}

        {hasPermission('notifications') && (
          <div
            className={`menu-item ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => handleSelectTab('notifications')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Broadcast Alerts')}
            onFocus={(e) => showFloatingTooltip(e, 'Broadcast Alerts')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('notifications'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="megaphone" size={22} className="menu-item-icon" />
              <span>Broadcast Alerts</span>
            </div>
          </div>
        )}

        {hasPermission('settings') && (
          <div
            className={`menu-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => handleSelectTab('settings')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Settings Hub')}
            onFocus={(e) => showFloatingTooltip(e, 'Settings Hub')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('settings'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="gear" size={22} className="menu-item-icon" />
              <span>Settings Hub</span>
            </div>
          </div>
        )}
        {hasPermission('profile') && (
          <div
            className={`menu-item ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => handleSelectTab('profile')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'User Profile')}
            onFocus={(e) => showFloatingTooltip(e, 'User Profile')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectTab('profile'); } }}
          >
            <div className="menu-item-left">
              <App3DIcon name="user-male-circle" size={22} className="menu-item-icon" />
              <span>User Profile</span>
            </div>
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        <div
          className="menu-item"
          onClick={() => {
            hideFloatingTooltip();
            setStaffPopoverPos(null);
            setPosPopoverPos(null);
            onLogout();
          }}
          onMouseEnter={(e) => showFloatingTooltip(e, 'Sign Out')}
          onFocus={(e) => showFloatingTooltip(e, 'Sign Out')}
          onMouseLeave={hideFloatingTooltip}
          onBlur={hideFloatingTooltip}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              hideFloatingTooltip();
              onLogout();
            }
          }}
        >
          <div className="menu-item-left">
            <App3DIcon name="shutdown" size={22} className="menu-item-icon" />
            <span>Sign Out</span>
          </div>
        </div>
      </div>

      {floatingTooltip &&
        isDesktopCollapsed() &&
        createPortal(
          <div
            className="sidebar-floating-tooltip"
            style={{ top: floatingTooltip.top, left: floatingTooltip.left }}
            role="tooltip"
          >
            <span>{floatingTooltip.label}</span>
            {floatingTooltip.badge !== undefined && (
              <span className="menu-badge">{floatingTooltip.badge}</span>
            )}
          </div>,
          document.body
        )}

      {staffPopoverPos &&
        isDesktopCollapsed() &&
        createPortal(
          <div
            ref={staffPopoverRef}
            className="sidebar-floating-submenu"
            style={{ top: staffPopoverPos.top, left: staffPopoverPos.left }}
            role="menu"
          >
            <div className="sidebar-floating-submenu-title">Staff Management</div>
            {hasPermission('staff') && (
              <button
                type="button"
                className={`sidebar-floating-submenu-item ${activeTab === 'staff' ? 'active' : ''}`}
                onClick={() => handleSelectTab('staff')}
              >
                <App3DIcon name="group" size={18} />
                <span>Staff List</span>
              </button>
            )}
            {hasPermission('attendance') && (
              <button
                type="button"
                className={`sidebar-floating-submenu-item ${activeTab === 'staff_attendance' ? 'active' : ''}`}
                onClick={() => handleSelectTab('staff_attendance')}
              >
                <App3DIcon name="checkmark" size={18} />
                <span>Staff Attendance</span>
              </button>
            )}
          </div>,
          document.body
        )}

      {posPopoverPos &&
        isDesktopCollapsed() &&
        createPortal(
          <div
            ref={posPopoverRef}
            className="sidebar-floating-submenu"
            style={{ top: posPopoverPos.top, left: posPopoverPos.left }}
            role="menu"
          >
            <div className="sidebar-floating-submenu-title">POS &amp; Inventory</div>
            {posMenuItems.map((subItem) => (
              <button
                key={subItem.key}
                type="button"
                className={`sidebar-floating-submenu-item ${isPosSubItemActive(subItem) ? 'active' : ''}`}
                onClick={() => handleSelectPosItem(subItem.subTab, subItem.lowStockOnly)}
                style={{ justifyContent: 'space-between' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                  <App3DIcon name={subItem.icon} size={18} />
                  <span>{subItem.label}</span>
                </span>
                {subItem.badge !== undefined && (
                  <span className="menu-badge" style={{ backgroundColor: 'var(--danger)', color: '#ffffff' }}>
                    {subItem.badge}
                  </span>
                )}
              </button>
            ))}
          </div>,
          document.body
        )}
    </aside>
  );
};

export default Sidebar;
