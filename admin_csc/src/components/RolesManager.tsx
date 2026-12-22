import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import App3DIcon from './App3DIcon';

interface Permission {
  id?: number;
  role_id?: number;
  module_name: string;
  can_view: boolean;
  can_add: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

interface Role {
  id: number;
  role_name: string;
  permissions: Permission[];
}

const MODULES = [
  'dashboard', 'kiosk', 'students', 'attendance', 'staff', 'courses', 
  'packages', 'offers', 'batches', 'timetable', 'fees', 'expenses', 
  'analytics', 'reports', 'notifications', 'settings', 'profile'
];

interface RolesManagerProps {
  triggerToast: (msg: string, type?: 'success' | 'info') => void;
}

const RolesManager: React.FC<RolesManagerProps> = ({ triggerToast }) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form State
  const [roleName, setRoleName] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const token = sessionStorage.getItem('csc_token');
      const res = await fetch(`${API_BASE}/api/roles`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setRoles(data.data);
      }
    } catch (err) {
      console.error(err);
      triggerToast('Failed to fetch roles', 'info');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setRoleName('');
    setPermissions(MODULES.map(m => ({
      module_name: m,
      can_view: false,
      can_add: false,
      can_edit: false,
      can_delete: false
    })));
    setSelectedRole(null);
    setIsEditing(true);
  };

  const handleEdit = (role: Role) => {
    if (role.role_name === 'Super Admin') {
      triggerToast('Super Admin role cannot be modified', 'info');
      return;
    }
    setRoleName(role.role_name);
    
    // Map existing permissions or defaults
    const mappedPerms = MODULES.map(m => {
      const existing = role.permissions.find(p => p.module_name === m);
      if (existing) return { ...existing };
      return { module_name: m, can_view: false, can_add: false, can_edit: false, can_delete: false };
    });
    setPermissions(mappedPerms);
    setSelectedRole(role);
    setIsEditing(true);
  };

  const handleDelete = async (role: Role) => {
    if (role.role_name === 'Super Admin') {
      triggerToast('Super Admin role cannot be deleted', 'info');
      return;
    }
    if (!confirm(`Are you sure you want to delete the role ${role.role_name}?`)) return;

    try {
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const token = sessionStorage.getItem('csc_token');
      const res = await fetch(`${API_BASE}/api/roles/${role.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        triggerToast('Role deleted successfully', 'success');
        fetchRoles();
      } else {
        triggerToast(data.message, 'info');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Failed to delete role', 'info');
    }
  };

  const handlePermissionChange = (index: number, field: keyof Permission, value: boolean) => {
    const updated = [...permissions];
    updated[index] = { ...updated[index], [field]: value };
    setPermissions(updated);
  };

  const handleSave = async () => {
    if (!roleName.trim()) {
      triggerToast('Role name is required', 'info');
      return;
    }

    try {
      const API_BASE = import.meta.env.VITE_API_BASE ?? '';
      const token = sessionStorage.getItem('csc_token');
      
      const url = selectedRole ? `${API_BASE}/api/roles/${selectedRole.id}` : `${API_BASE}/api/roles`;
      const method = selectedRole ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          role_name: roleName,
          permissions
        })
      });

      const data = await res.json();
      if (data.success) {
        triggerToast(`Role ${selectedRole ? 'updated' : 'created'} successfully`, 'success');
        setIsEditing(false);
        fetchRoles();
      } else {
        triggerToast(data.message, 'info');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Failed to save role', 'info');
    }
  };

  if (loading) return <div>Loading roles...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
      {!isEditing ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
                <App3DIcon name="shield" size={22} />
              </span>
              <span>Roles &amp; Permissions</span>
            </h3>
            <button className="btn-primary" onClick={handleAddNew} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '8px' }}>
              <App3DIcon name="plus" size={16} /> Create Role
            </button>
          </div>
          <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
            <div className="table-responsive-wrapper">
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '480px' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '16px', textAlign: 'left', color: 'var(--text-muted)' }}>Role Name</th>
                  <th style={{ padding: '16px', textAlign: 'left', color: 'var(--text-muted)' }}>Permissions Configured</th>
                  <th style={{ padding: '16px', textAlign: 'right', color: 'var(--text-muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {roles.map(role => (
                  <tr key={role.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                    <td style={{ padding: '16px', color: 'var(--text-primary)', fontWeight: '600' }}>
                      {role.role_name}
                      {role.role_name === 'Super Admin' && <App3DIcon name="shield" size={15} style={{ marginLeft: '8px' }} />}
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                      {role.permissions.length} modules
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      <button 
                        onClick={() => handleEdit(role)}
                        disabled={role.role_name === 'Super Admin'}
                        style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--primary)', border: 'none', padding: '8px', borderRadius: '8px', cursor: role.role_name === 'Super Admin' ? 'not-allowed' : 'pointer', opacity: role.role_name === 'Super Admin' ? 0.5 : 1, display: 'inline-flex' }}
                      >
                        <App3DIcon name="edit" size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(role)}
                        disabled={role.role_name === 'Super Admin' || role.role_name === 'Admin'}
                        style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-pink)', border: 'none', padding: '8px', borderRadius: '8px', cursor: (role.role_name === 'Super Admin' || role.role_name === 'Admin') ? 'not-allowed' : 'pointer', opacity: (role.role_name === 'Super Admin' || role.role_name === 'Admin') ? 0.5 : 1, display: 'inline-flex' }}
                      >
                        <App3DIcon name="trash" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </>
      ) : (
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{selectedRole ? 'Edit Role' : 'Create New Role'}</h3>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={() => setIsEditing(false)}
                style={{ background: 'transparent', border: '1px solid var(--border-glass)', color: 'var(--text-secondary)', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button 
                onClick={handleSave}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '8px' }}
              >
                <Save size={16} /> Save Role
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>Role Name</label>
            <input 
              type="text" 
              className="glass-input" 
              value={roleName} 
              onChange={e => setRoleName(e.target.value)}
              placeholder="e.g. Senior Trainer, Receptionist"
              style={{ width: '100%', maxWidth: '400px' }}
            />
          </div>

          <div style={{ marginTop: '16px' }}>
            <h4 style={{ color: 'var(--text-primary)', marginBottom: '16px' }}>Module Permissions</h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-glass)' }}>
                    <th style={{ padding: '12px', textAlign: 'left', color: 'var(--text-muted)' }}>Module</th>
                    <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>View</th>
                    <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>Add</th>
                    <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>Edit</th>
                    <th style={{ padding: '12px', textAlign: 'center', color: 'var(--text-muted)' }}>Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {permissions.map((perm, index) => (
                    <tr key={perm.module_name} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                      <td style={{ padding: '12px', color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                        {perm.module_name}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={perm.can_view}
                          onChange={(e) => handlePermissionChange(index, 'can_view', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                        />
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={perm.can_add}
                          onChange={(e) => handlePermissionChange(index, 'can_add', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                        />
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={perm.can_edit}
                          onChange={(e) => handlePermissionChange(index, 'can_edit', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                        />
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={perm.can_delete}
                          onChange={(e) => handlePermissionChange(index, 'can_delete', e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RolesManager;
