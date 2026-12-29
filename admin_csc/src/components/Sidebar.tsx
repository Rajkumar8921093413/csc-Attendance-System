import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import App3DIcon, { type Icon3DName } from './App3DIcon';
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

type PopoverGroupKey = 'staff' | 'programs' | 'batches' | 'pos';

interface SubmenuPopoverState {
  key: PopoverGroupKey;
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
  instituteProfile,
}) => {
  const isProgramsTab = activeTab === 'courses' || activeTab === 'packages' || activeTab === 'offers';
  const isBatchesTab =
    activeTab === 'batches' ||
    activeTab === 'batch_add' ||
    activeTab === 'batch_edit' ||
    activeTab === 'batch_view' ||
    activeTab === 'timetable';
  const isStaffTab = activeTab === 'staff' || activeTab === 'staff_attendance';

  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState(isStaffTab);
  const [isProgramsMenuOpen, setIsProgramsMenuOpen] = useState(isProgramsTab);
  const [isBatchesMenuOpen, setIsBatchesMenuOpen] = useState(isBatchesTab);
  const [isPosMenuOpen, setIsPosMenuOpen] = useState(activeTab === 'pos');

  const [floatingTooltip, setFloatingTooltip] = useState<FloatingTooltipState | null>(null);
  const [openPopover, setOpenPopover] = useState<SubmenuPopoverState | null>(null);

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const staffTriggerRef = useRef<HTMLDivElement | null>(null);
  const programsTriggerRef = useRef<HTMLDivElement | null>(null);
  const batchesTriggerRef = useRef<HTMLDivElement | null>(null);
  const posTriggerRef = useRef<HTMLDivElement | null>(null);

  const hasPermission = (moduleName: string) => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.can_view === 1 || perm?.can_view === true;
  };

  const posMenuItems: Array<{
    key: string;
    label: string;
    subTab: PosSubTab;
    lowStockOnly: boolean;
    icon: Icon3DName;
    badge?: number;
  }> = [
    { key: 'catalog', label: 'Stock Catalog', subTab: 'catalog', lowStockOnly: false, icon: 'layers' },
    {
      key: 'low_stock',
      label: 'Low Stock Alerts',
      subTab: 'catalog',
      lowStockOnly: true,
      icon: 'error',
      badge: lowStockCount > 0 ? lowStockCount : undefined,
    },
    { key: 'purchase', label: 'Quick Purchase', subTab: 'purchase', lowStockOnly: false, icon: 'upload' },
    { key: 'book_issues', label: 'Student Book Issues', subTab: 'book_issues', lowStockOnly: false, icon: 'books' },
    { key: 'services', label: 'Hardware & Service', subTab: 'services', lowStockOnly: false, icon: 'gear' },
    { key: 'movements', label: 'Stock Audit Ledger', subTab: 'movements', lowStockOnly: false, icon: 'clock' },
  ];

  const isPosSubItemActive = (item: (typeof posMenuItems)[number]) =>
    activeTab === 'pos' &&
    posSubTab === item.subTab &&
    (item.subTab !== 'catalog' || Boolean(posLowStockOnly) === item.lowStockOnly);

  const isDesktopCollapsed = () => !isOpen && typeof window !== 'undefined' && window.innerWidth > 1024;

  const showFloatingTooltip = (
    e: React.SyntheticEvent<HTMLElement>,
    label: string,
    badge?: number,
    groupKey?: PopoverGroupKey
  ) => {
    if (!isDesktopCollapsed()) return;
    if (groupKey && openPopover?.key === groupKey) return;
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
    setOpenPopover(null);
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
    setOpenPopover(null);
    if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
      setIsOpen(false);
    }
  };

  const toggleGroup = (
    e: React.MouseEvent<HTMLDivElement>,
    key: PopoverGroupKey,
    setExpanded: React.Dispatch<React.SetStateAction<boolean>>,
    estimatedHeight: number
  ) => {
    if (isDesktopCollapsed()) {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      setFloatingTooltip(null);
      setOpenPopover((prev) =>
        prev?.key === key
          ? null
          : {
              key,
              top: Math.min(Math.max(12, rect.top), window.innerHeight - estimatedHeight),
              left: rect.right + 12,
            }
      );
      return;
    }
    setExpanded((prev) => !prev);
  };

  // Auto-expand active dropdown group when navigating programmatically
  useEffect(() => {
    if (activeTab === 'pos') setIsPosMenuOpen(true);
    if (isProgramsTab) setIsProgramsMenuOpen(true);
    if (isBatchesTab) setIsBatchesMenuOpen(true);
    if (isStaffTab) setIsStaffMenuOpen(true);
  }, [activeTab, isProgramsTab, isBatchesTab, isStaffTab]);

  useEffect(() => {
    if (isOpen) {
      setFloatingTooltip(null);
      setOpenPopover(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!openPopover) return;

    const triggerRefs = [staffTriggerRef, programsTriggerRef, batchesTriggerRef, posTriggerRef];
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inPopover = popoverRef.current && popoverRef.current.contains(target);
      const inTrigger = triggerRefs.some((r) => r.current && r.current.contains(target));
      if (!inPopover && !inTrigger) {
        setOpenPopover(null);
      }
    };

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPopover(null);
      }
    };

    const handleScrollOrResize = () => {
      setOpenPopover(null);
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
  }, [openPopover]);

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
        {hasPermission('dashboard') && (
          <>
            <div className="menu-group-label">Core Dashboard</div>
            <div
              className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => handleSelectTab('dashboard')}
              onMouseEnter={(e) => showFloatingTooltip(e, 'Overview')}
              onFocus={(e) => showFloatingTooltip(e, 'Overview')}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectTab('dashboard');
                }
              }}
            >
              <div className="menu-item-left">
                <App3DIcon name="control-panel" size={22} className="menu-item-icon" />
                <span>Overview</span>
              </div>
            </div>

            <div
              className={`menu-item ${activeTab === 'monitor' ? 'active' : ''}`}
              onClick={() => handleSelectTab('monitor')}
              onMouseEnter={(e) => showFloatingTooltip(e, 'Performance Monitor')}
              onFocus={(e) => showFloatingTooltip(e, 'Performance Monitor')}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectTab('monitor');
                }
              }}
            >
              <div className="menu-item-left">
                <App3DIcon name="combo-chart" size={22} className="menu-item-icon" />
                <span>Performance Monitor</span>
              </div>
            </div>
          </>
        )}

        {/* 2. Admissions & Students */}
        {(hasPermission('students') || hasPermission('reports') || hasPermission('attendance') || hasPermission('staff')) && (
          <div className="menu-group-label">Admissions &amp; Students</div>
        )}

        {hasPermission('students') && (
          <div
            className={`menu-item ${activeTab === 'student_leads' ? 'active' : ''}`}
            onClick={() => handleSelectTab('student_leads')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'School Leads')}
            onFocus={(e) => showFloatingTooltip(e, 'School Leads')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('student_leads');
              }
            }}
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('direct_enquiries');
              }
            }}
          >
            <div className="menu-item-left">
              <App3DIcon name="phone" size={22} className="menu-item-icon" />
              <span>Direct Enquiries</span>
            </div>
          </div>
        )}

        {hasPermission('students') && (
          <div
            className={`menu-item ${activeTab === 'students' || activeTab === 'student_profile' || activeTab === 'student_add' ? 'active' : ''}`}
            onClick={() => handleSelectTab('students')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Students Directory')}
            onFocus={(e) => showFloatingTooltip(e, 'Students Directory')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('students');
              }
            }}
          >
            <div className="menu-item-left">
              <App3DIcon name="conference-call" size={22} className="menu-item-icon" />
              <span>Students Directory</span>
            </div>
          </div>
        )}

        {hasPermission('reports') && (
          <div
            className={`menu-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => handleSelectTab('reports')}
            onMouseEnter={(e) => showFloatingTooltip(e, 'Full Reports')}
            onFocus={(e) => showFloatingTooltip(e, 'Full Reports')}
            onMouseLeave={hideFloatingTooltip}
            onBlur={hideFloatingTooltip}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('reports');
              }
            }}
          >
            <div className="menu-item-left">
              <App3DIcon name="combo-chart" size={22} className="menu-item-icon" />
              <span>Full Reports</span>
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('attendance');
              }
            }}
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
              className={`menu-item sidebar-dropdown-trigger ${isStaffTab && !(isOpen && isStaffMenuOpen) ? 'active' : ''}`}
              onClick={(e) => toggleGroup(e, 'staff', setIsStaffMenuOpen, 140)}
              onMouseEnter={(e) => showFloatingTooltip(e, 'Staff Management', undefined, 'staff')}
              onFocus={(e) => showFloatingTooltip(e, 'Staff Management', undefined, 'staff')}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleGroup(e as any, 'staff', setIsStaffMenuOpen, 140);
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

        {/* 3. Academics & Schedules */}
        {(hasPermission('courses') || hasPermission('packages') || hasPermission('offers') || hasPermission('batches') || hasPermission('timetable')) && (
          <div className="menu-group-label">Academics &amp; Schedules</div>
        )}

        {(hasPermission('courses') || hasPermission('packages') || hasPermission('offers')) && (
          <div className={`sidebar-dropdown-group ${isOpen && isProgramsMenuOpen ? 'is-open' : ''}`}>
            <div
              ref={programsTriggerRef}
              className={`menu-item sidebar-dropdown-trigger ${isProgramsTab && !(isOpen && isProgramsMenuOpen) ? 'active' : ''}`}
              onClick={(e) => toggleGroup(e, 'programs', setIsProgramsMenuOpen, 170)}
              onMouseEnter={(e) => showFloatingTooltip(e, 'Programs & Offers', undefined, 'programs')}
              onFocus={(e) => showFloatingTooltip(e, 'Programs & Offers', undefined, 'programs')}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleGroup(e as any, 'programs', setIsProgramsMenuOpen, 170);
                }
              }}
              style={{ justifyContent: 'space-between' }}
            >
              <div className="menu-item-left">
                <App3DIcon name="books" size={22} className="menu-item-icon" />
                <span>Programs &amp; Offers</span>
              </div>
              {isOpen && <ChevronDown size={16} className="sidebar-dropdown-chevron" />}
            </div>

            {isOpen && isProgramsMenuOpen && (
              <div className="sidebar-submenu">
                {hasPermission('courses') && (
                  <div
                    className={`sidebar-submenu-item ${activeTab === 'courses' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('courses')}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab('courses');
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name="books" size={18} className="menu-item-icon" />
                      <span>Course Catalog</span>
                    </div>
                  </div>
                )}

                {hasPermission('packages') && (
                  <div
                    className={`sidebar-submenu-item ${activeTab === 'packages' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('packages')}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab('packages');
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name="layers" size={18} className="menu-item-icon" />
                      <span>Packages Details</span>
                    </div>
                  </div>
                )}

                {hasPermission('offers') && (
                  <div
                    className={`sidebar-submenu-item ${activeTab === 'offers' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('offers')}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab('offers');
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name="discount" size={18} className="menu-item-icon" />
                      <span>Offers</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {(hasPermission('batches') || hasPermission('timetable')) && (
          <div className={`sidebar-dropdown-group ${isOpen && isBatchesMenuOpen ? 'is-open' : ''}`}>
            <div
              ref={batchesTriggerRef}
              className={`menu-item sidebar-dropdown-trigger ${isBatchesTab && !(isOpen && isBatchesMenuOpen) ? 'active' : ''}`}
              onClick={(e) => toggleGroup(e, 'batches', setIsBatchesMenuOpen, 140)}
              onMouseEnter={(e) => showFloatingTooltip(e, 'Batches & Timetable', undefined, 'batches')}
              onFocus={(e) => showFloatingTooltip(e, 'Batches & Timetable', undefined, 'batches')}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleGroup(e as any, 'batches', setIsBatchesMenuOpen, 140);
                }
              }}
              style={{ justifyContent: 'space-between' }}
            >
              <div className="menu-item-left">
                <App3DIcon name="school" size={22} className="menu-item-icon" />
                <span>Batches &amp; Timetable</span>
              </div>
              {isOpen && <ChevronDown size={16} className="sidebar-dropdown-chevron" />}
            </div>

            {isOpen && isBatchesMenuOpen && (
              <div className="sidebar-submenu">
                {hasPermission('batches') && (
                  <div
                    className={`sidebar-submenu-item ${activeTab === 'batches' || activeTab === 'batch_add' || activeTab === 'batch_edit' || activeTab === 'batch_view' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('batches')}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab('batches');
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name="school" size={18} className="menu-item-icon" />
                      <span>Batches Setup</span>
                    </div>
                  </div>
                )}

                {hasPermission('timetable') && (
                  <div
                    className={`sidebar-submenu-item ${activeTab === 'timetable' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('timetable')}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectTab('timetable');
                      }
                    }}
                  >
                    <div className="menu-item-left">
                      <App3DIcon name="calendar" size={18} className="menu-item-icon" />
                      <span>Timetable Schedules</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. Finance & Inventory */}
        {(hasPermission('pos') || hasPermission('fees') || hasPermission('expenses')) && (
          <div className="menu-group-label">Finance &amp; Inventory</div>
        )}

        {hasPermission('pos') && (
          <div className={`sidebar-dropdown-group ${isOpen && isPosMenuOpen ? 'is-open' : ''}`}>
            <div
              ref={posTriggerRef}
              className={`menu-item sidebar-dropdown-trigger ${activeTab === 'pos' && !(isOpen && isPosMenuOpen) ? 'active' : ''}`}
              onClick={(e) => toggleGroup(e, 'pos', setIsPosMenuOpen, 280)}
              onMouseEnter={(e) => showFloatingTooltip(e, 'POS & Inventory', lowStockCount, 'pos')}
              onFocus={(e) => showFloatingTooltip(e, 'POS & Inventory', lowStockCount, 'pos')}
              onMouseLeave={hideFloatingTooltip}
              onBlur={hideFloatingTooltip}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleGroup(e as any, 'pos', setIsPosMenuOpen, 280);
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('fees');
              }
            }}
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('expenses');
              }
            }}
          >
            <div className="menu-item-left">
              <App3DIcon name="receipt" size={22} className="menu-item-icon" />
              <span>Expenses Tracking</span>
            </div>
          </div>
        )}

        {/* 5. System Control */}
        {(hasPermission('notifications') || hasPermission('settings') || hasPermission('profile')) && (
          <div className="menu-group-label">System Control</div>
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('notifications');
              }
            }}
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('settings');
              }
            }}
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
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleSelectTab('profile');
              }
            }}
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
            setOpenPopover(null);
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
              <span className="menu-badge" style={{ backgroundColor: 'var(--danger)', color: '#ffffff' }}>
                {floatingTooltip.badge}
              </span>
            )}
          </div>,
          document.body
        )}

      {openPopover &&
        isDesktopCollapsed() &&
        createPortal(
          <div
            ref={popoverRef}
            className="sidebar-floating-submenu"
            style={{ top: openPopover.top, left: openPopover.left }}
            role="menu"
          >
            {openPopover.key === 'staff' && (
              <>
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
              </>
            )}

            {openPopover.key === 'programs' && (
              <>
                <div className="sidebar-floating-submenu-title">Programs &amp; Offers</div>
                {hasPermission('courses') && (
                  <button
                    type="button"
                    className={`sidebar-floating-submenu-item ${activeTab === 'courses' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('courses')}
                  >
                    <App3DIcon name="books" size={18} />
                    <span>Course Catalog</span>
                  </button>
                )}
                {hasPermission('packages') && (
                  <button
                    type="button"
                    className={`sidebar-floating-submenu-item ${activeTab === 'packages' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('packages')}
                  >
                    <App3DIcon name="layers" size={18} />
                    <span>Packages Details</span>
                  </button>
                )}
                {hasPermission('offers') && (
                  <button
                    type="button"
                    className={`sidebar-floating-submenu-item ${activeTab === 'offers' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('offers')}
                  >
                    <App3DIcon name="discount" size={18} />
                    <span>Offers</span>
                  </button>
                )}
              </>
            )}

            {openPopover.key === 'batches' && (
              <>
                <div className="sidebar-floating-submenu-title">Batches &amp; Timetable</div>
                {hasPermission('batches') && (
                  <button
                    type="button"
                    className={`sidebar-floating-submenu-item ${activeTab === 'batches' || activeTab === 'batch_add' || activeTab === 'batch_edit' || activeTab === 'batch_view' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('batches')}
                  >
                    <App3DIcon name="school" size={18} />
                    <span>Batches Setup</span>
                  </button>
                )}
                {hasPermission('timetable') && (
                  <button
                    type="button"
                    className={`sidebar-floating-submenu-item ${activeTab === 'timetable' ? 'active' : ''}`}
                    onClick={() => handleSelectTab('timetable')}
                  >
                    <App3DIcon name="calendar" size={18} />
                    <span>Timetable Schedules</span>
                  </button>
                )}
              </>
            )}

            {openPopover.key === 'pos' && (
              <>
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
              </>
            )}
          </div>,
          document.body
        )}
    </aside>
  );
};

export default Sidebar;
