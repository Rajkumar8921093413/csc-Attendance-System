import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import App3DIcon from './App3DIcon';
import AiMascotAvatar from './AiMascotAvatar';
import AppLoader from './AppLoader';
import ConfirmDialog from './ConfirmDialog';
import EmptyState from './EmptyState';
import TableSkeleton from './TableSkeleton';
import { apiFetch, handleApiError } from '../utils/api';

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export interface PermissionRow {
  id?: number;
  role_id?: number;
  module_name: string;
  can_view: boolean;
  can_add: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface RoleRecord {
  id: number;
  role_name: string;
  users_count?: number;
  permissions: PermissionRow[];
}

interface ModuleMeta {
  key: string;
  label: string;
  description: string;
}

interface DomainGroup {
  id: string;
  title: string;
  modules: ModuleMeta[];
}

const DOMAIN_GROUPS: DomainGroup[] = [
  {
    id: 'core',
    title: 'Core & Insights',
    modules: [
      { key: 'dashboard', label: 'Overview & Monitor', description: 'Executive KPIs, pulse & summary insights' },
      { key: 'analytics', label: 'Analytics & Birthdays', description: 'Revenue charts & daily birthday triggers' },
      { key: 'reports', label: 'Reports Center', description: 'Custom exportable admission & fee reports' },
    ],
  },
  {
    id: 'admissions',
    title: 'Admissions & Students',
    modules: [
      { key: 'students', label: 'Students, Leads & Enquiries', description: 'School leads, direct enquiries & admissions' },
      { key: 'attendance', label: 'Attendance Tracking', description: 'Student & staff daily attendance sheets' },
      { key: 'kiosk', label: 'Biometric Kiosk', description: 'Face/fingerprint enrollment & attendance logs' },
    ],
  },
  {
    id: 'academics',
    title: 'Staff & Academics',
    modules: [
      { key: 'staff', label: 'Staff Management', description: 'Instructor profiles, shifts, skills & credentials' },
      { key: 'courses', label: 'Course Catalog', description: 'Course master records & syllabi' },
      { key: 'packages', label: 'Packages Details', description: 'Multi-course fee bundles & durations' },
      { key: 'offers', label: 'Special Offers', description: 'Merit brackets & seasonal promo discounts' },
      { key: 'batches', label: 'Batches & Planner Studio', description: 'Batch schedules, smart predictor & checklists' },
    ],
  },
  {
    id: 'finance',
    title: 'Finance & Inventory',
    modules: [
      { key: 'fees', label: 'Fees & Payments Ledger', description: 'Installment collection, discounts & tax invoices' },
      { key: 'expenses', label: 'Expenses Tracking', description: 'Operational bills & institute spend logs' },
      { key: 'pos', label: 'POS, Books & Service Hub', description: 'Book stock catalog, issuance & hardware repairs' },
    ],
  },
  {
    id: 'system',
    title: 'System Control',
    modules: [
      { key: 'notifications', label: 'Broadcast Alerts', description: 'Bulk system & WhatsApp notifications' },
      { key: 'roles', label: 'Roles & Access Control', description: 'Create roles and configure RBAC matrices' },
      { key: 'settings', label: 'Settings Hub', description: 'Institute branding, Gemini AI, WhatsApp API & backups' },
      { key: 'profile', label: 'User Profile', description: 'Personal login email & password updates' },
    ],
  },
];

const ALL_MODULES = DOMAIN_GROUPS.flatMap((g) => g.modules.map((m) => m.key));

type PermField = 'can_view' | 'can_add' | 'can_edit' | 'can_delete';

function buildEmptyPermissions(): PermissionRow[] {
  return ALL_MODULES.map((module_name) => ({
    module_name,
    can_view: false,
    can_add: false,
    can_edit: false,
    can_delete: false,
  }));
}

function mergeRolePermissions(rawPermissions: PermissionRow[] = []): PermissionRow[] {
  const byModule = new Map<string, PermissionRow>();
  rawPermissions.forEach((p) => {
    byModule.set(p.module_name, {
      module_name: p.module_name,
      can_view: Boolean(p.can_view),
      can_add: Boolean(p.can_add),
      can_edit: Boolean(p.can_edit),
      can_delete: Boolean(p.can_delete),
    });
  });

  return ALL_MODULES.map((module_name) => {
    const existing = byModule.get(module_name);
    if (!existing) {
      return { module_name, can_view: false, can_add: false, can_edit: false, can_delete: false };
    }
    const canAdd = Boolean(existing.can_add);
    const canEdit = Boolean(existing.can_edit);
    const canDelete = Boolean(existing.can_delete);
    return {
      module_name,
      can_view: Boolean(existing.can_view) || canAdd || canEdit || canDelete,
      can_add: canAdd,
      can_edit: canEdit,
      can_delete: canDelete,
    };
  });
}

function buildPresetPermissions(preset: 'admin' | 'trainer' | 'counselor' | 'accountant'): PermissionRow[] {
  if (preset === 'admin') {
    return ALL_MODULES.map((module_name) => ({
      module_name,
      can_view: true,
      can_add: true,
      can_edit: true,
      can_delete: true,
    }));
  }

  const map: Record<string, Partial<Record<PermField, boolean>>> =
    preset === 'trainer'
      ? {
          dashboard: { can_view: true },
          students: { can_view: true },
          attendance: { can_view: true, can_add: true, can_edit: true },
          batches: { can_view: true, can_edit: true },
          courses: { can_view: true },
          packages: { can_view: true },
          kiosk: { can_view: true, can_add: true },
          profile: { can_view: true, can_edit: true },
        }
      : preset === 'counselor'
      ? {
          dashboard: { can_view: true },
          students: { can_view: true, can_add: true, can_edit: true },
          courses: { can_view: true },
          packages: { can_view: true },
          offers: { can_view: true },
          fees: { can_view: true, can_add: true },
          batches: { can_view: true },
          profile: { can_view: true, can_edit: true },
        }
      : {
          dashboard: { can_view: true },
          students: { can_view: true },
          fees: { can_view: true, can_add: true, can_edit: true },
          expenses: { can_view: true, can_add: true, can_edit: true },
          pos: { can_view: true, can_add: true, can_edit: true },
          reports: { can_view: true },
          analytics: { can_view: true },
          profile: { can_view: true, can_edit: true },
        };

  return ALL_MODULES.map((module_name) => {
    const p = map[module_name] || {};
    const canAdd = Boolean(p.can_add);
    const canEdit = Boolean(p.can_edit);
    const canDelete = Boolean(p.can_delete);
    return {
      module_name,
      can_view: Boolean(p.can_view) || canAdd || canEdit || canDelete,
      can_add: canAdd,
      can_edit: canEdit,
      can_delete: canDelete,
    };
  });
}

function isSuperAdminRole(roleName?: string | null): boolean {
  return String(roleName || '').trim().toLowerCase() === 'super admin';
}

interface RolesManagerProps {
  triggerToast: (msg: string, type?: 'success' | 'info' | 'warning') => void;
  currentUser?: any;
}

const RolesManager: React.FC<RolesManagerProps> = ({ triggerToast, currentUser }) => {
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [roleSearch, setRoleSearch] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoleRecord | null>(null);

  // Draft Editor State
  const [draftName, setDraftName] = useState('');
  const [draftPerms, setDraftPerms] = useState<PermissionRow[]>(buildEmptyPermissions);
  const [baselineSnapshot, setBaselineSnapshot] = useState<string>('');

  const checkRbacPerm = (action: 'view' | 'add' | 'edit' | 'delete'): boolean => {
    if (!currentUser) return true;
    if (isSuperAdminRole(currentUser?.role)) return true;
    const rolesPerm = currentUser?.permissions?.find((p: any) => p.module_name === 'roles');
    if (rolesPerm) {
      return rolesPerm[`can_${action}`] === 1 || rolesPerm[`can_${action}`] === true;
    }
    // Backward-compatible fallback to settings if session predates roles module seed
    const settingsPerm = currentUser?.permissions?.find((p: any) => p.module_name === 'settings');
    return settingsPerm?.[`can_${action}`] === 1 || settingsPerm?.[`can_${action}`] === true;
  };

  const canAdd = checkRbacPerm('add');
  const canEdit = checkRbacPerm('edit');
  const canDelete = checkRbacPerm('delete');

  const serializeState = (name: string, perms: PermissionRow[]) =>
    JSON.stringify({
      name: name.trim(),
      perms: perms.map((p) => ({
        m: p.module_name,
        v: p.can_view,
        a: p.can_add,
        e: p.can_edit,
        d: p.can_delete,
      })),
    });

  const loadRoleIntoEditor = useCallback((role: RoleRecord) => {
    const merged = isSuperAdminRole(role.role_name)
      ? buildPresetPermissions('admin')
      : mergeRolePermissions(role.permissions || []);
    setSelectedRoleId(role.id);
    setIsCreatingNew(false);
    setDraftName(role.role_name);
    setDraftPerms(merged);
    setBaselineSnapshot(serializeState(role.role_name, merged));
  }, []);

  const fetchRoles = useCallback(
    async (preferredRoleId?: number | null) => {
      try {
        setLoading(true);
        const res = await apiFetch(`${API_URL}/roles`);
        if (!res.ok) {
          throw await handleApiError(res, 'Failed to load roles.');
        }
        const data = await res.json();
        const list: RoleRecord[] = Array.isArray(data?.data) ? data.data : [];
        setRoles(list);

        if (list.length > 0) {
          const targetId = preferredRoleId ?? selectedRoleId;
          const match = (targetId ? list.find((r) => r.id === targetId) : null) || list[0];
          loadRoleIntoEditor(match);
        }
      } catch (err: any) {
        triggerToast(err?.message || 'Failed to fetch roles.', 'warning');
      } finally {
        setLoading(false);
      }
    },
    [loadRoleIntoEditor, selectedRoleId, triggerToast]
  );

  useEffect(() => {
    fetchRoles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedRole = useMemo(
    () => (isCreatingNew ? null : roles.find((r) => r.id === selectedRoleId) || null),
    [roles, selectedRoleId, isCreatingNew]
  );

  const isLockedSuperAdmin = Boolean(selectedRole && isSuperAdminRole(selectedRole.role_name));
  const isReadOnly = isLockedSuperAdmin || (isCreatingNew ? !canAdd : !canEdit);

  const isDirty = useMemo(() => {
    if (isLockedSuperAdmin) return false;
    return serializeState(draftName, draftPerms) !== baselineSnapshot;
  }, [draftName, draftPerms, baselineSnapshot, isLockedSuperAdmin]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter((r) => r.role_name.toLowerCase().includes(q));
  }, [roles, roleSearch]);

  const handleStartNewRole = () => {
    if (!canAdd) {
      triggerToast('You do not have permission to create roles.', 'warning');
      return;
    }
    const empty = buildEmptyPermissions();
    setSelectedRoleId(null);
    setIsCreatingNew(true);
    setDraftName('');
    setDraftPerms(empty);
    setBaselineSnapshot(serializeState('', empty));
  };

  const handleDuplicateRole = (role: RoleRecord) => {
    if (!canAdd) {
      triggerToast('You do not have permission to create roles.', 'warning');
      return;
    }
    const cloned = isSuperAdminRole(role.role_name)
      ? buildPresetPermissions('admin')
      : mergeRolePermissions(role.permissions || []);
    const nextName = `${role.role_name} Copy`;
    setSelectedRoleId(null);
    setIsCreatingNew(true);
    setDraftName(nextName);
    setDraftPerms(cloned);
    setBaselineSnapshot('');
    triggerToast(`Cloned permissions from "${role.role_name}". Enter a unique name and save.`, 'info');
  };

  const handleReset = () => {
    if (isCreatingNew) {
      if (roles.length > 0) {
        loadRoleIntoEditor(roles[0]);
      } else {
        const empty = buildEmptyPermissions();
        setDraftName('');
        setDraftPerms(empty);
      }
      return;
    }
    if (selectedRole) {
      loadRoleIntoEditor(selectedRole);
    }
  };

  const handleCellToggle = (moduleKey: string, field: PermField, checked: boolean) => {
    if (isReadOnly) return;
    setDraftPerms((prev) =>
      prev.map((row) => {
        if (row.module_name !== moduleKey) return row;
        if (field === 'can_view') {
          return checked
            ? { ...row, can_view: true }
            : { ...row, can_view: false, can_add: false, can_edit: false, can_delete: false };
        }
        return {
          ...row,
          [field]: checked,
          can_view: checked ? true : row.can_view,
        };
      })
    );
  };

  const handleColumnSelectAll = (field: PermField, checked: boolean) => {
    if (isReadOnly) return;
    setDraftPerms((prev) =>
      prev.map((row) => {
        if (field === 'can_view') {
          return checked
            ? { ...row, can_view: true }
            : { ...row, can_view: false, can_add: false, can_edit: false, can_delete: false };
        }
        return {
          ...row,
          [field]: checked,
          can_view: checked ? true : row.can_view,
        };
      })
    );
  };

  const handleGroupSelectAll = (group: DomainGroup, checked: boolean) => {
    if (isReadOnly) return;
    const keys = new Set(group.modules.map((m) => m.key));
    setDraftPerms((prev) =>
      prev.map((row) => {
        if (!keys.has(row.module_name)) return row;
        return {
          ...row,
          can_view: checked,
          can_add: checked,
          can_edit: checked,
          can_delete: checked,
        };
      })
    );
  };

  const applyPreset = (preset: 'admin' | 'trainer' | 'counselor' | 'accountant') => {
    if (isReadOnly) return;
    setDraftPerms(buildPresetPermissions(preset));
    triggerToast(`Applied "${preset}" permission preset. Click Save Permissions to apply.`, 'info');
  };

  const handleSave = async () => {
    if (isReadOnly) return;
    const trimmedName = draftName.trim();
    if (!trimmedName) {
      triggerToast('Role name is required.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const url = isCreatingNew
        ? `${API_URL}/roles`
        : `${API_URL}/roles/${selectedRole?.id}`;
      const method = isCreatingNew ? 'POST' : 'PUT';

      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role_name: trimmedName,
          permissions: draftPerms,
        }),
      });

      if (!res.ok) {
        throw await handleApiError(res, 'Failed to save role permissions.');
      }

      const data = await res.json();
      const savedRole: RoleRecord | undefined = data?.data;
      triggerToast(
        isCreatingNew
          ? `Role "${trimmedName}" created successfully.`
          : `Permissions updated for "${trimmedName}".`,
        'success'
      );
      await fetchRoles(savedRole?.id ?? null);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to save role.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`${API_URL}/roles/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        throw await handleApiError(res, 'Failed to delete role.');
      }
      const deletedId = deleteTarget.id;
      setDeleteTarget(null);
      triggerToast(`Role "${deleteTarget.role_name}" deleted.`, 'success');
      await fetchRoles(selectedRoleId === deletedId ? null : selectedRoleId);
    } catch (err: any) {
      triggerToast(err?.message || 'Cannot delete this role.', 'warning');
    } finally {
      setDeleting(false);
    }
  };

  const columnAllChecked = (field: PermField) =>
    draftPerms.length > 0 && draftPerms.every((r) => Boolean(r[field]));

  const permByModule = useMemo(() => {
    const map = new Map<string, PermissionRow>();
    draftPerms.forEach((p) => map.set(p.module_name, p));
    return map;
  }, [draftPerms]);

  return (
    <div className="page-transition">
      {/* Header */}
      <div className="page-title-section" style={{ marginBottom: '16px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="shield" size={26} />
            </span>
            <span>Roles &amp; Access Control</span>
          </h1>
          <p className="page-subtitle">
            Manage RBAC roles, group permissions with smart view dependencies, and protect Super Admin system access.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="glass-btn"
            onClick={() => fetchRoles(selectedRoleId)}
            disabled={loading}
          >
            <RotateCcw size={14} />
            <span>Refresh</span>
          </button>

          {canAdd && (
            <button type="button" className="btn-primary" onClick={handleStartNewRole}>
              <Plus size={15} />
              <span>New Role</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Royal RBAC Studio */}
      <div className="rbac-split-layout">
        {/* LEFT PANEL: Role List */}
        <div
          className="glass-panel"
          style={{
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Shield size={15} style={{ color: 'var(--primary)' }} />
              <span>System Roles</span>
            </div>
            <span className="pos-code-pill">{roles.length}</span>
          </div>

          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              className="glass-input"
              placeholder="Search roles..."
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              style={{ paddingLeft: '32px', height: '36px', fontSize: '12.5px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {loading ? (
              <div style={{ padding: '20px 0' }}>
                <AppLoader variant="inline" label="Loading roles..." />
              </div>
            ) : filteredRoles.length === 0 ? (
              <EmptyState
                icon="shield"
                title="No Matching Roles"
                description="Try clearing the search or create a new role."
              />
            ) : (
              filteredRoles.map((role) => {
                const isSelected = !isCreatingNew && selectedRoleId === role.id;
                const isSA = isSuperAdminRole(role.role_name);
                const enabledModules = (role.permissions || []).filter((p) => p.can_view).length;
                const usersCount = Number(role.users_count ?? 0);

                return (
                  <div
                    key={role.id}
                    onClick={() => loadRoleIntoEditor(role)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        loadRoleIntoEditor(role);
                      }
                    }}
                    style={{
                      padding: '11px 12px',
                      borderRadius: '11px',
                      cursor: 'pointer',
                      background: isSelected ? 'var(--primary-muted)' : 'var(--bg-main)',
                      border: `1.5px solid ${isSelected ? 'var(--primary)' : 'var(--border-glass)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                      transition: 'border-color 0.16s ease, background 0.16s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                        <span style={{ fontWeight: 800, fontSize: '13.5px', color: isSelected ? 'var(--primary)' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {role.role_name}
                        </span>
                        {isSA && (
                          <span
                            title="Full System Access — Locked"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              padding: '1px 6px',
                              borderRadius: '9999px',
                              fontSize: '10px',
                              fontWeight: 800,
                              background: 'var(--warning-badge-bg)',
                              color: 'var(--warning)',
                              border: '1px solid var(--warning-badge-border)',
                              flexShrink: 0,
                            }}
                          >
                            <Lock size={9} /> Locked
                          </span>
                        )}
                      </div>

                      <div
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {canAdd && (
                          <button
                            type="button"
                            className="glass-btn glass-btn-sm"
                            title={`Duplicate ${role.role_name}`}
                            onClick={() => handleDuplicateRole(role)}
                            style={{ width: '27px', height: '27px', padding: 0 }}
                          >
                            <Copy size={12} />
                          </button>
                        )}
                        {canDelete && !isSA && (
                          <button
                            type="button"
                            className="glass-btn glass-btn-sm"
                            title={
                              usersCount > 0
                                ? `Cannot delete: ${usersCount} user(s) assigned`
                                : `Delete ${role.role_name}`
                            }
                            onClick={() => setDeleteTarget(role)}
                            style={{ width: '27px', height: '27px', padding: 0, color: 'var(--danger)' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <Users size={11} style={{ color: 'var(--text-muted)' }} />
                        {usersCount} {usersCount === 1 ? 'user' : 'users'}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                        {isSA ? 'All modules unlocked' : `${enabledModules}/${ALL_MODULES.length} modules`}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Grouped Permission Matrix */}
        <div className="glass-panel" style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {loading ? (
            <div style={{ padding: '16px' }}>
              <div className="table-responsive-wrapper">
                <table className="glass-table" style={{ minWidth: '580px' }}>
                  <thead>
                    <tr>
                      <th>Module</th>
                      <th style={{ textAlign: 'center' }}>View</th>
                      <th style={{ textAlign: 'center' }}>Add</th>
                      <th style={{ textAlign: 'center' }}>Edit</th>
                      <th style={{ textAlign: 'center' }}>Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    <TableSkeleton rows={7} columns={5} />
                  </tbody>
                </table>
              </div>
            </div>
          ) : !selectedRole && !isCreatingNew ? (
            <div style={{ padding: '32px' }}>
              <EmptyState
                icon="shield"
                title="Select a Role"
                description="Choose any role from the left panel or create a new role to configure permissions."
              />
            </div>
          ) : (
            <>
              {/* Top Role Editor Header */}
              <div
                style={{
                  padding: '18px 20px',
                  borderBottom: '1px solid var(--border-glass)',
                  background: 'var(--bg-card)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '14px', flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.4px',
                        color: 'var(--text-muted)',
                        marginBottom: '6px',
                      }}
                    >
                      <span>{isCreatingNew ? 'New Role Name' : 'Editing Role'}</span>
                      {isLockedSuperAdmin && (
                        <span style={{ color: 'var(--warning)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Lock size={11} /> Full System Access — Locked
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      className="glass-input"
                      value={draftName}
                      disabled={isReadOnly}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="e.g. Senior Trainer, Front Desk Counselor"
                      style={{ fontWeight: 700, fontSize: '15px', maxWidth: '420px' }}
                    />
                  </div>

                  {selectedRole && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '5px 11px',
                          borderRadius: '9999px',
                          fontSize: '12px',
                          fontWeight: 700,
                          background: 'var(--bg-main)',
                          border: '1px solid var(--border-glass)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Users size={13} />
                        {selectedRole.users_count ?? 0} assigned user{(selectedRole.users_count ?? 0) === 1 ? '' : 's'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Preset Templates Bar */}
                {!isReadOnly && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <AiMascotAvatar size={16} variant="head" animated={false} /> Quick Presets:
                    </span>
                    <button type="button" className="quick-pill" onClick={() => applyPreset('admin')}>
                      Admin Full
                    </button>
                    <button type="button" className="quick-pill" onClick={() => applyPreset('trainer')}>
                      Trainer / Staff
                    </button>
                    <button type="button" className="quick-pill" onClick={() => applyPreset('counselor')}>
                      Counselor / Front Desk
                    </button>
                    <button type="button" className="quick-pill" onClick={() => applyPreset('accountant')}>
                      Accountant
                    </button>
                  </div>
                )}
              </div>

              {/* Grouped Matrix Table */}
              <div className="table-responsive-wrapper" style={{ maxHeight: '62vh', overflowY: 'auto' }}>
                <table className="glass-table sticky-header-table" style={{ width: '100%', minWidth: '620px', fontSize: '13px' }}>
                  <thead>
                    <tr className="sticky-col-header-row">
                      <th style={{ textAlign: 'left', minWidth: '250px' }}>Module &amp; Capability</th>
                      {([
                        { field: 'can_view' as PermField, label: 'View' },
                        { field: 'can_add' as PermField, label: 'Add' },
                        { field: 'can_edit' as PermField, label: 'Edit' },
                        { field: 'can_delete' as PermField, label: 'Delete' },
                      ]).map((col) => (
                        <th key={col.field} style={{ textAlign: 'center', width: '92px' }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '4px',
                              cursor: isReadOnly ? 'default' : 'pointer',
                            }}
                          >
                            <span>{col.label}</span>
                            <input
                              type="checkbox"
                              checked={columnAllChecked(col.field)}
                              disabled={isReadOnly}
                              onChange={(e) => handleColumnSelectAll(col.field, e.target.checked)}
                              title={`Select all ${col.label}`}
                              style={{ width: '15px', height: '15px', accentColor: 'var(--primary)', cursor: isReadOnly ? 'not-allowed' : 'pointer' }}
                            />
                          </label>
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {DOMAIN_GROUPS.map((group) => {
                      const groupAllChecked = group.modules.every((m) => {
                        const p = permByModule.get(m.key);
                        return Boolean(p?.can_view && p?.can_add && p?.can_edit && p?.can_delete);
                      });

                      return (
                        <React.Fragment key={group.id}>
                          {/* Group Header Row */}
                          <tr style={{ background: 'var(--bg-main)' }}>
                            <td
                              colSpan={5}
                              style={{
                                padding: '9px 14px',
                                fontWeight: 800,
                                fontSize: '11.5px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px',
                                color: 'var(--primary)',
                                borderTop: '1px solid var(--border-glass)',
                                borderBottom: '1px solid var(--border-glass)',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                                <span>{group.title}</span>
                                <label
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    color: 'var(--text-secondary)',
                                    textTransform: 'none',
                                    letterSpacing: 0,
                                    cursor: isReadOnly ? 'default' : 'pointer',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={groupAllChecked}
                                    disabled={isReadOnly}
                                    onChange={(e) => handleGroupSelectAll(group, e.target.checked)}
                                    style={{ width: '14px', height: '14px', accentColor: 'var(--primary)', cursor: isReadOnly ? 'not-allowed' : 'pointer' }}
                                  />
                                  <span>Select All Group</span>
                                </label>
                              </div>
                            </td>
                          </tr>

                          {/* Module Rows */}
                          {group.modules.map((mod) => {
                            const row = permByModule.get(mod.key) || {
                              module_name: mod.key,
                              can_view: false,
                              can_add: false,
                              can_edit: false,
                              can_delete: false,
                            };

                            return (
                              <tr key={mod.key} className="activity-row-tr">
                                <td style={{ padding: '11px 14px' }}>
                                  <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{mod.label}</div>
                                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    {mod.description}
                                  </div>
                                </td>
                                {(['can_view', 'can_add', 'can_edit', 'can_delete'] as PermField[]).map((field) => (
                                  <td key={field} style={{ padding: '10px', textAlign: 'center' }}>
                                    <input
                                      type="checkbox"
                                      checked={Boolean(row[field])}
                                      disabled={isReadOnly}
                                      onChange={(e) => handleCellToggle(mod.key, field, e.target.checked)}
                                      style={{
                                        width: '17px',
                                        height: '17px',
                                        accentColor: field === 'can_delete' ? 'var(--danger)' : 'var(--primary)',
                                        cursor: isReadOnly ? 'not-allowed' : 'pointer',
                                      }}
                                    />
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Sticky Unsaved Changes Action Footer */}
              {!isReadOnly && (isDirty || isCreatingNew) && (
                <div
                  style={{
                    position: 'sticky',
                    bottom: 0,
                    padding: '13px 20px',
                    borderTop: '1px solid var(--border-glass)',
                    background: 'var(--bg-card)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    zIndex: 8,
                  }}
                >
                  <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--warning)' }}>
                    {isCreatingNew ? 'New role unsaved — configure permissions and save.' : 'You have unsaved permission changes.'}
                  </span>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={saving}
                      onClick={handleReset}
                    >
                      <RotateCcw size={14} />
                      <span>Reset</span>
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={saving}
                      onClick={handleSave}
                    >
                      {saving ? <AppLoader variant="button" /> : <Save size={15} />}
                      <span>{saving ? 'Saving...' : isCreatingNew ? 'Create Role' : 'Save Permissions'}</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete System Role?"
        message={
          deleteTarget
            ? `Delete role "${deleteTarget.role_name}"? Roles assigned to active users cannot be deleted until reassigned.`
            : ''
        }
        confirmLabel="Yes, Delete Role"
        variant="danger"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
};

export default RolesManager;
