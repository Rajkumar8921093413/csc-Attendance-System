import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  UserSquare2, 
  BookOpen, 
  Layers, 
  FolderGit2, 
  Calendar, 
  IndianRupee, 
  TrendingUp, 
  Bell, 
  Settings, 
  User as UserIcon, 
  LogOut,
  Tag,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Receipt,
  School,
  PhoneIncoming
} from 'lucide-react';
import type { User, InstituteProfile } from '../types';
import cscLogo from '../assets/csc-logo.png';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  studentsCount: number;
  leadsCount?: number;
  directEnquiriesCount?: number;
  staffCount: number;
  currentUser: User | null;
  onLogout: () => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  instituteProfile?: InstituteProfile;
}

const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  studentsCount,
  leadsCount = 0,
  directEnquiriesCount = 0,
  staffCount,
  currentUser,
  onLogout,
  isOpen,
  setIsOpen,
  instituteProfile
}) => {
  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState(activeTab === 'staff' || activeTab === 'staff_attendance');

  const hasPermission = (moduleName: string) => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.can_view === 1 || perm?.can_view === true;
  };

  return (
    <aside className={`sidebar ${isOpen ? '' : 'collapsed'}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-img-container">
            <img src={instituteProfile?.logoUrl || cscLogo} className="logo-img" alt="CSC Logo" />
          </div>
          <div className="logo-text">
            <span className="logo-title">{instituteProfile?.name || 'Computer Software College'}</span>
            <span className="logo-subtitle">Attendance System</span>
          </div>
        </div>
        <button 
          className="sidebar-toggle-internal"
          onClick={() => setIsOpen(!isOpen)}
          title={isOpen ? "Collapse Sidebar" : "Expand Sidebar"}
        >
          {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
        </button>
      </div>

      <div className="sidebar-menu">
        <div className="menu-group-label">Core Dashboard</div>
        {hasPermission('dashboard') && (
          <div 
            className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <div className="menu-item-left">
              <LayoutDashboard className="menu-item-icon" />
              <span>Overview</span>
            </div>
          </div>
        )}



        <div className="menu-group-label">Academic Modules</div>
        {hasPermission('students') && (
          <div 
            className={`menu-item ${activeTab === 'student_leads' ? 'active' : ''}`}
            onClick={() => setActiveTab('student_leads')}
          >
            <div className="menu-item-left">
              <School className="menu-item-icon" />
              <span>School Leads</span>
            </div>
            {leadsCount > 0 && (
              <span className="menu-badge" style={{ backgroundColor: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8' }}>{leadsCount}</span>
            )}
          </div>
        )}

        {hasPermission('students') && (
          <div 
            className={`menu-item ${activeTab === 'direct_enquiries' ? 'active' : ''}`}
            onClick={() => setActiveTab('direct_enquiries')}
          >
            <div className="menu-item-left">
              <PhoneIncoming className="menu-item-icon" />
              <span>Direct Enquiries</span>
            </div>
            {directEnquiriesCount > 0 && (
              <span className="menu-badge" style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#34d399' }}>{directEnquiriesCount}</span>
            )}
          </div>
        )}

        {hasPermission('students') && (
          <div 
            className={`menu-item ${activeTab === 'students' ? 'active' : ''}`}
            onClick={() => setActiveTab('students')}
          >
            <div className="menu-item-left">
              <Users className="menu-item-icon" />
              <span>Students Directory</span>
            </div>
            <span className="menu-badge">{studentsCount}</span>
          </div>
        )}

        {hasPermission('attendance') && (
          <div 
            className={`menu-item ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => setActiveTab('attendance')}
          >
            <div className="menu-item-left">
              <Calendar className="menu-item-icon" />
              <span>Attendance logs</span>
            </div>
          </div>
        )}

        {(hasPermission('staff') || hasPermission('attendance')) && (
          <div className="menu-group">
            <div 
              className={`menu-item ${(activeTab === 'staff' || activeTab === 'staff_attendance') && !isStaffMenuOpen ? 'active' : ''}`}
              onClick={() => setIsStaffMenuOpen(!isStaffMenuOpen)}
              style={{ justifyContent: 'space-between' }}
            >
              <div className="menu-item-left">
                <UserSquare2 className="menu-item-icon" />
                <span>Staff Management</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="menu-badge">{staffCount}</span>
                {isStaffMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </div>
            </div>
            
            {isStaffMenuOpen && (
              <div className="submenu" style={{ paddingLeft: '24px', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {hasPermission('staff') && (
                  <div 
                    className={`menu-item ${activeTab === 'staff' ? 'active' : ''}`}
                    onClick={() => setActiveTab('staff')}
                    style={{ padding: '8px 12px', minHeight: '36px' }}
                  >
                    <div className="menu-item-left">
                      <Users className="menu-item-icon" style={{ width: '16px', height: '16px' }} />
                      <span style={{ fontSize: '13px' }}>Staff List</span>
                    </div>
                  </div>
                )}
                
                {hasPermission('attendance') && (
                  <div 
                    className={`menu-item ${activeTab === 'staff_attendance' ? 'active' : ''}`}
                    onClick={() => setActiveTab('staff_attendance')}
                    style={{ padding: '8px 12px', minHeight: '36px' }}
                  >
                    <div className="menu-item-left">
                      <Calendar className="menu-item-icon" style={{ width: '16px', height: '16px' }} />
                      <span style={{ fontSize: '13px' }}>Staff Attendance</span>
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
            onClick={() => setActiveTab('courses')}
          >
            <div className="menu-item-left">
              <BookOpen className="menu-item-icon" />
              <span>Course Catalog</span>
            </div>
          </div>
        )}

        {hasPermission('packages') && (
          <div 
            className={`menu-item ${activeTab === 'packages' ? 'active' : ''}`}
            onClick={() => setActiveTab('packages')}
          >
            <div className="menu-item-left">
              <Layers className="menu-item-icon" />
              <span>Packages Details</span>
            </div>
          </div>
        )}

        {hasPermission('offers') && (
          <div 
            className={`menu-item ${activeTab === 'offers' ? 'active' : ''}`}
            onClick={() => setActiveTab('offers')}
          >
            <div className="menu-item-left">
              <Tag className="menu-item-icon" />
              <span>Offers</span>
            </div>
          </div>
        )}

        {hasPermission('batches') && (
          <div 
            className={`menu-item ${activeTab === 'batches' ? 'active' : ''}`}
            onClick={() => setActiveTab('batches')}
          >
            <div className="menu-item-left">
              <FolderGit2 className="menu-item-icon" />
              <span>Batches Setup</span>
            </div>
          </div>
        )}

        <div className="menu-group-label">Administrative</div>
        
        {hasPermission('timetable') && (
          <div 
            className={`menu-item ${activeTab === 'timetable' ? 'active' : ''}`}
            onClick={() => setActiveTab('timetable')}
          >
            <div className="menu-item-left">
              <Calendar className="menu-item-icon" />
              <span>Timetable Schedules</span>
            </div>
          </div>
        )}

        {hasPermission('fees') && (
          <div 
            className={`menu-item ${activeTab === 'fees' ? 'active' : ''}`}
            onClick={() => setActiveTab('fees')}
          >
            <div className="menu-item-left">
              <IndianRupee className="menu-item-icon" />
              <span>Fees Ledger</span>
            </div>
          </div>
        )}
        
        {hasPermission('expenses') && (
          <div 
            className={`menu-item ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={() => setActiveTab('expenses')}
          >
            <div className="menu-item-left">
              <Receipt className="menu-item-icon" />
              <span>Expenses Tracking</span>
            </div>
          </div>
        )}


        {hasPermission('reports') && (
          <div 
            className={`menu-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <div className="menu-item-left">
              <TrendingUp className="menu-item-icon" />
              <span>Full Reports</span>
            </div>
          </div>
        )}

        {hasPermission('notifications') && (
          <div 
            className={`menu-item ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            <div className="menu-item-left">
              <Bell className="menu-item-icon" />
              <span>Broadcast Alerts</span>
            </div>
          </div>
        )}

        <div className="menu-group-label">System Control</div>
        {hasPermission('settings') && (
          <div 
            className={`menu-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <div className="menu-item-left">
              <Settings className="menu-item-icon" />
              <span>Settings Hub</span>
            </div>
          </div>
        )}
        {hasPermission('profile') && (
          <div 
            className={`menu-item ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <div className="menu-item-left">
              <UserIcon className="menu-item-icon" />
              <span>User Profile</span>
            </div>
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="menu-item" onClick={onLogout}>
          <div className="menu-item-left">
            <LogOut className="menu-item-icon" />
            <span>Sign Out</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
