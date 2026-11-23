import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  Plus, 
  Upload, 
  Download,
  School, 
  Users, 
  GraduationCap, 
  Edit3, 
  Eye,
  Trash2, 
  Phone, 
  CheckCircle, 
  Clock, 
  UserCheck, 
  RefreshCw
} from 'lucide-react';
import type { StudentLead, LeadStats, User } from '../types';
import { studentLeadService } from '../services/studentLeadService';
import StudentLeadModal from './StudentLeadModal';
import StudentLeadImportModal from './StudentLeadImportModal';
import StudentLeadViewModal from './StudentLeadViewModal';

interface StudentLeadsTabProps {
  currentUser: User | null;
  onConvertToAdmission: (lead: StudentLead) => void;
  showToast?: (message: string, type?: 'success' | 'info') => void;
}

const StudentLeadsTab: React.FC<StudentLeadsTabProps> = ({
  currentUser: _currentUser,
  onConvertToAdmission,
  showToast,
}) => {
  const [leads, setLeads] = useState<StudentLead[]>([]);
  const [stats, setStats] = useState<LeadStats>({
    total: 0,
    new: 0,
    follow_up: 0,
    interested: 0,
    admitted: 0,
    dropped: 0,
    schools_count: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedSchool, setSelectedSchool] = useState<string>('All');
  const [selectedStandard, setSelectedStandard] = useState<string>('All');

  // Dropdown options
  const [schoolsList, setSchoolsList] = useState<string[]>([]);
  const [standardsList, setStandardsList] = useState<string[]>([]);

  // Modals
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<StudentLead | null>(null);
  const [viewingLead, setViewingLead] = useState<StudentLead | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const fetchSchoolsAndStandards = useCallback(async () => {
    try {
      const data = await studentLeadService.getSchoolsAndStandards();
      setSchoolsList(data.schools);
      setStandardsList(data.standards);
    } catch (e) {
      console.error('Error fetching schools list', e);
    }
  }, []);

  const fetchLeads = useCallback(async (targetPage = page) => {
    try {
      setIsLoading(true);
      const res = await studentLeadService.getLeads({
        page: targetPage,
        per_page: 20,
        search,
        school_name: selectedSchool,
        standard: selectedStandard,
        lead_status: selectedStatus,
      });

      setLeads(res.leads.data || []);
      setStats(res.stats);
      setPage(res.leads.current_page || 1);
      setLastPage(res.leads.last_page || 1);
      setTotalLeads(res.leads.total || 0);
    } catch (e: any) {
      console.error('Failed to fetch leads', e);
      if (showToast) showToast(e?.message || 'Failed to fetch student leads', 'info');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, selectedSchool, selectedStandard, selectedStatus, showToast]);

  useEffect(() => {
    fetchSchoolsAndStandards();
  }, [fetchSchoolsAndStandards]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, selectedSchool, selectedStandard, selectedStatus]);

  const handleSaveLead = async (data: any) => {
    if (editingLead) {
      await studentLeadService.updateLead(editingLead.id, data);
      if (showToast) showToast('Student lead updated successfully');
    } else {
      await studentLeadService.createLead(data);
      if (showToast) showToast('Student lead created successfully');
    }
    fetchLeads(page);
    fetchSchoolsAndStandards();
  };

  const handleDeleteLead = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this student lead?')) {
      return;
    }
    try {
      await studentLeadService.deleteLead(id);
      if (showToast) showToast('Student lead deleted successfully');
      fetchLeads(page);
      fetchSchoolsAndStandards();
    } catch (e: any) {
      alert(e?.message || 'Failed to delete lead');
    }
  };

  const handleExportLeads = async () => {
    try {
      setIsExporting(true);
      const count = await studentLeadService.exportLeads({
        search,
        school_name: selectedSchool,
        standard: selectedStandard,
        lead_status: selectedStatus,
      });
      if (showToast) showToast(`Successfully exported ${count} leads to Excel/CSV`);
    } catch (e: any) {
      console.error('Failed to export leads', e);
      if (showToast) showToast(e?.message || 'Failed to export leads', 'info');
    } finally {
      setIsExporting(false);
    }
  };

  const openCreateModal = () => {
    setEditingLead(null);
    setIsLeadModalOpen(true);
  };

  const openEditModal = (lead: StudentLead) => {
    setEditingLead(lead);
    setIsLeadModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'New':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.3)' }}>New</span>;
      case 'Follow_up':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }}>Follow-up</span>;
      case 'Interested':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.3)' }}>Interested</span>;
      case 'Admitted':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.3)' }}>Admitted</span>;
      case 'Dropped':
        return <span className="status-badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}>Dropped</span>;
      default:
        return <span className="status-badge">{status}</span>;
    }
  };

  return (
    <div className="page-transition">
      {/* PAGE HEADER */}
      <div className="page-title-section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <School className="menu-item-icon" style={{ color: '#38bdf8' }} /> School Leads & Inquiries
          </h1>
          <p className="page-subtitle">
            Manage pre-admission student databases collected from schools and easily convert them into admitted students.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button 
            className="tab-button" 
            onClick={handleExportLeads}
            disabled={isExporting}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(56, 189, 248, 0.12)', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.3)' }}
          >
            <Download size={16} /> {isExporting ? 'Exporting...' : 'Export to Excel'}
          </button>
          <button 
            className="tab-button" 
            onClick={() => setIsImportModalOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(16, 185, 129, 0.12)', color: '#34d399', borderColor: 'rgba(16, 185, 129, 0.3)' }}
          >
            <Upload size={16} /> Bulk CSV Import
          </button>
          <button 
            className="tab-button active" 
            onClick={openCreateModal}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Plus size={16} /> Add School Lead
          </button>
        </div>
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={22} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Total Leads</span>
            <h3 style={{ fontSize: '22px', fontWeight: 700, margin: '2px 0 0 0', color: 'var(--text-primary)' }}>{stats.total}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={22} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>New Leads</span>
            <h3 style={{ fontSize: '22px', fontWeight: 700, margin: '2px 0 0 0', color: '#38bdf8' }}>{stats.new}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Phone size={22} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>In Follow-up</span>
            <h3 style={{ fontSize: '22px', fontWeight: 700, margin: '2px 0 0 0', color: '#fbbf24' }}>{stats.follow_up}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserCheck size={22} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Interested</span>
            <h3 style={{ fontSize: '22px', fontWeight: 700, margin: '2px 0 0 0', color: '#c084fc' }}>{stats.interested}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(52, 211, 153, 0.15)', color: '#34d399', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={22} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Admitted</span>
            <h3 style={{ fontSize: '22px', fontWeight: 700, margin: '2px 0 0 0', color: '#34d399' }}>{stats.admitted}</h3>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(129, 140, 248, 0.15)', color: '#818cf8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <School size={22} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Schools Covered</span>
            <h3 style={{ fontSize: '22px', fontWeight: 700, margin: '2px 0 0 0', color: '#818cf8' }}>{stats.schools_count}</h3>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH PANEL */}
      <div className="glass-panel" style={{ padding: '18px', marginBottom: '20px', borderRadius: '14px' }}>
        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Search Bar */}
          <div style={{ position: 'relative', flex: 1, minWidth: '260px' }}>
            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
            <input
              type="text"
              placeholder="Search by student name, school, standard, mobile, parent name, instagram..."
              className="glass-input"
              style={{ width: '100%', paddingLeft: '38px' }}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* School Dropdown */}
          <div style={{ minWidth: '180px' }}>
            <select
              className="glass-input"
              style={{ width: '100%' }}
              value={selectedSchool}
              onChange={e => setSelectedSchool(e.target.value)}
            >
              <option value="All">All Schools ({schoolsList.length})</option>
              {schoolsList.map((school, i) => (
                <option key={i} value={school}>
                  {school}
                </option>
              ))}
            </select>
          </div>

          {/* Standard Dropdown */}
          <div style={{ minWidth: '150px' }}>
            <select
              className="glass-input"
              style={{ width: '100%' }}
              value={selectedStandard}
              onChange={e => setSelectedStandard(e.target.value)}
            >
              <option value="All">All Standards</option>
              {standardsList.map((std, i) => (
                <option key={i} value={std}>
                  {std}
                </option>
              ))}
            </select>
          </div>

          {/* Refresh Button */}
          <button
            className="tab-button"
            onClick={() => fetchLeads(page)}
            style={{ padding: '8px 12px' }}
            title="Refresh Data"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        {/* Status Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
          <button
            className={`tab-button ${selectedStatus === 'All' ? 'active' : ''}`}
            onClick={() => setSelectedStatus('All')}
          >
            All Status ({stats.total})
          </button>
          <button
            className={`tab-button ${selectedStatus === 'New' ? 'active' : ''}`}
            onClick={() => setSelectedStatus('New')}
          >
            New ({stats.new})
          </button>
          <button
            className={`tab-button ${selectedStatus === 'Follow_up' ? 'active' : ''}`}
            onClick={() => setSelectedStatus('Follow_up')}
          >
            Follow-up ({stats.follow_up})
          </button>
          <button
            className={`tab-button ${selectedStatus === 'Interested' ? 'active' : ''}`}
            onClick={() => setSelectedStatus('Interested')}
          >
            Interested ({stats.interested})
          </button>
          <button
            className={`tab-button ${selectedStatus === 'Admitted' ? 'active' : ''}`}
            onClick={() => setSelectedStatus('Admitted')}
          >
            Admitted ({stats.admitted})
          </button>
          <button
            className={`tab-button ${selectedStatus === 'Dropped' ? 'active' : ''}`}
            onClick={() => setSelectedStatus('Dropped')}
          >
            Dropped ({stats.dropped})
          </button>
        </div>
      </div>

      {/* LEADS DATA TABLE */}
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '64px' }}>
          <div className="pulse-indicator" style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
        </div>
      ) : leads.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', borderRadius: '14px' }}>
          <School size={48} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No School Leads Found</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '440px', margin: '0 auto 20px', fontSize: '14px' }}>
            {search || selectedSchool !== 'All' || selectedStatus !== 'All'
              ? 'No student leads match your current filter criteria. Try resetting the filters.'
              : 'Start adding prospective students from schools or upload your school database CSV.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            <button className="tab-button" onClick={() => setIsImportModalOpen(true)}>
              <Upload size={16} /> Import CSV
            </button>
            <button className="tab-button active" onClick={openCreateModal}>
              <Plus size={16} /> Add Single Lead
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={{ borderRadius: '14px', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <th style={{ padding: '14px 16px' }}>Student Info</th>
                  <th style={{ padding: '14px 16px' }}>School & Standard</th>
                  <th style={{ padding: '14px 16px' }}>Parent / Guardian</th>
                  <th style={{ padding: '14px 16px' }}>Contact & Social</th>
                  <th style={{ padding: '14px 16px' }}>Siblings</th>
                  <th style={{ padding: '14px 16px' }}>Status</th>
                  <th style={{ padding: '14px 16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map(lead => {
                  const isAdmitted = lead.lead_status === 'Admitted';
                  const siblingCount = lead.siblings?.length || 0;

                  return (
                    <tr 
                      key={lead.id} 
                      style={{ 
                        borderBottom: '1px solid rgba(255,255,255,0.04)',
                        backgroundColor: isAdmitted ? 'rgba(52, 211, 153, 0.03)' : 'transparent'
                      }}
                    >
                      {/* 1. Student Info */}
                      <td style={{ padding: '14px 16px' }}>
                        <div 
                          onClick={() => setViewingLead(lead)}
                          style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                          title="Click to view full student details"
                        >
                          <span style={{ borderBottom: '1px dotted rgba(56, 189, 248, 0.4)' }}>{lead.name}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                          <span>{lead.gender}</span>
                          {lead.dob && (
                            <>
                              <span>•</span>
                              <span>{lead.dob.split('T')[0]}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* 2. School & Class */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '13px' }}>
                          {lead.school_name || '—'}
                        </div>
                        <div style={{ fontSize: '12px', color: '#38bdf8', marginTop: '2px' }}>
                          {lead.standard ? `${lead.standard}${lead.section ? ` (${lead.section})` : ''}` : '—'}
                        </div>
                      </td>

                      {/* 3. Parent / Guardian */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ color: 'var(--text-primary)', fontSize: '13px' }}>
                          {lead.father_guardian_name || '—'}
                        </div>
                        {lead.father_guardian_mobile && (
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            📞 {lead.father_guardian_mobile}
                          </div>
                        )}
                      </td>

                      {/* 4. Student Contact & Instagram */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                          {lead.student_mobile_number ? `📱 ${lead.student_mobile_number}` : '—'}
                        </div>
                        {lead.instagram_id && (
                          <div style={{ fontSize: '12px', color: '#e879f9', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '10px', fontWeight: 800, padding: '1px 4px', borderRadius: '4px', background: 'rgba(232, 121, 249, 0.2)', color: '#e879f9' }}>IG</span> {lead.instagram_id}
                          </div>
                        )}
                      </td>

                      {/* 5. Siblings */}
                      <td style={{ padding: '14px 16px' }}>
                        {siblingCount > 0 ? (
                          <span 
                            title={lead.siblings?.map(s => `${s.sibling_name} (${s.sex}, ${s.age ? `${s.age}y` : ''}) - ${s.education_details || ''}`).join('\n')}
                            style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: '4px',
                              padding: '4px 10px', 
                              borderRadius: '12px', 
                              fontSize: '12px', 
                              backgroundColor: 'rgba(56, 189, 248, 0.1)', 
                              color: '#38bdf8',
                              cursor: 'help'
                            }}
                          >
                            <Users size={12} /> {siblingCount} Sibling{siblingCount > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>None</span>
                        )}
                      </td>

                      {/* 6. Lead Status */}
                      <td style={{ padding: '14px 16px' }}>
                        {getStatusBadge(lead.lead_status)}
                      </td>

                      {/* 7. Action Buttons */}
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          {/* CONVERT TO ADMISSION BUTTON */}
                          {!isAdmitted ? (
                            <button
                              type="button"
                              onClick={() => onConvertToAdmission(lead)}
                              className="tab-button"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                fontSize: '12px',
                                fontWeight: 600,
                                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.3))',
                                color: '#34d399',
                                border: '1px solid rgba(16, 185, 129, 0.4)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                              }}
                              title="Convert this lead into a regular student admission"
                            >
                              <GraduationCap size={15} /> Convert to Admission
                            </button>
                          ) : (
                            <span 
                              style={{ 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: '4px', 
                                fontSize: '12px', 
                                color: '#34d399',
                                padding: '4px 8px',
                                background: 'rgba(52, 211, 153, 0.1)',
                                borderRadius: '6px'
                              }}
                            >
                              <CheckCircle size={14} /> Admitted
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setViewingLead(lead)}
                            className="tab-button"
                            style={{ padding: '6px', borderRadius: '6px' }}
                            title="View Lead Details"
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(lead)}
                            className="tab-button"
                            style={{ padding: '6px', borderRadius: '6px' }}
                            title="Edit Lead"
                          >
                            <Edit3 size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteLead(lead.id)}
                            style={{
                              background: 'rgba(239, 68, 68, 0.12)',
                              border: '1px solid rgba(239, 68, 68, 0.25)',
                              color: '#f87171',
                              padding: '6px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                            }}
                            title="Delete Lead"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {lastPage > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Page {page} of {lastPage} (Total {totalLeads} leads)
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="tab-button"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="tab-button"
                  disabled={page >= lastPage}
                  onClick={() => setPage(p => Math.min(lastPage, p + 1))}
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      <StudentLeadModal
        isOpen={isLeadModalOpen}
        onClose={() => setIsLeadModalOpen(false)}
        lead={editingLead}
        onSave={handleSaveLead}
        existingSchools={schoolsList}
        existingStandards={standardsList}
      />

      {/* BULK IMPORT MODAL */}
      <StudentLeadImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={() => {
          if (showToast) showToast('School database imported successfully!');
          fetchLeads(1);
          fetchSchoolsAndStandards();
        }}
      />

      {/* VIEW LEAD DETAILS MODAL */}
      <StudentLeadViewModal
        isOpen={!!viewingLead}
        onClose={() => setViewingLead(null)}
        lead={viewingLead}
        onEdit={openEditModal}
        onConvertToAdmission={onConvertToAdmission}
      />
    </div>
  );
};

export default StudentLeadsTab;
