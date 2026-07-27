import React, { useState } from 'react';
import { Package, Plus, Edit, IndianRupee, Layers, Search } from 'lucide-react';
import type { PackageItem } from '../types';

interface PackagesTabProps {
  packages: PackageItem[];
  packagesLoading: boolean;
  hasMorePackages?: boolean;
  loadMore?: () => void;
  onAddPackageTrigger: () => void;
  onEditPackageTrigger: (pkg: PackageItem) => void;
}

const PackagesTab: React.FC<PackagesTabProps> = ({ packages, packagesLoading, hasMorePackages, loadMore, onAddPackageTrigger, onEditPackageTrigger }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPackages = packages.filter(pkg => 
    pkg.package_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (pkg.description && pkg.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (packagesLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '64px' }}>
        <div className="pulse-indicator" style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
      </div>
    );
  }

  return (
    <div className="page-transition">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <h2 className="text-xl" style={{ fontWeight: '600', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Package size={20} style={{ color: 'var(--primary)' }} />
            Packages Management
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            Bundle courses together and set discounted pricing for comprehensive training paths.
          </p>
        </div>
        
        <button className="tab-button active" onClick={onAddPackageTrigger}>
          <Plus size={16} /> Create Package
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', width: '16px', height: '16px' }} />
          <input 
            type="text" 
            placeholder="Search packages by name or description..." 
            className="glass-input" 
            style={{ width: '100%', paddingLeft: '38px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredPackages.length === 0 ? (
        <div className="glass-panel" style={{ padding: '64px 24px', textAlign: 'center' }}>
          <Package size={48} style={{ color: 'rgba(255,255,255,0.1)', margin: '0 auto 16px auto' }} />
          <h3 className="text-lg" style={{ marginBottom: '8px' }}>No Packages Created</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Bundle courses together to create exciting learning paths for students.</p>
          <button className="tab-button" onClick={onAddPackageTrigger} style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-cyan)' }}>
            <Plus size={16} /> Create First Package
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '24px' }}>
          {filteredPackages.map((pkg) => (
            <div key={pkg.id} className="glass-panel stat-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', background: pkg.status === 'Active' ? 'rgba(52, 211, 153, 0.1)' : 'rgba(248, 113, 113, 0.1)', color: pkg.status === 'Active' ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                    {pkg.status}
                  </div>
                  <h3 className="text-lg" style={{ fontWeight: '600', marginBottom: '4px' }}>{pkg.package_name}</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{pkg.description || 'No description provided.'}</p>
                </div>
                <button onClick={() => onEditPackageTrigger(pkg)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
                  <Edit size={16} />
                </button>
              </div>

              <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Duration</span>
                  <div style={{ fontWeight: '600', fontSize: '13px' }}>{pkg.duration_hours} Hours ({pkg.daily_hours} hrs/day)</div>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '13px' }}>
                    <IndianRupee size={14} /> Pricing
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {pkg.discount_amount > 0 && (
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                        ₹{pkg.original_amount.toLocaleString()}
                      </div>
                    )}
                    <div style={{ fontWeight: '700', fontSize: '15px', color: 'var(--primary)' }}>
                      ₹{pkg.final_amount.toLocaleString()}
                    </div>
                    {pkg.gst_percentage > 0 && (
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Includes {pkg.gst_percentage}% GST
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 'auto' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Layers size={12} /> Included Courses ({pkg.courses?.length || 0})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {pkg.courses && pkg.courses.length > 0 ? (
                    pkg.courses.map(course => (
                      <span key={course.id} style={{ fontSize: '11px', padding: '4px 8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        {course.name}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No courses linked.</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Load More Button */}
      {!packagesLoading && hasMorePackages && !searchQuery && (
        <div style={{ textAlign: 'center', marginTop: '24px', marginBottom: '24px' }}>
          <button 
            className="btn-secondary" 
            onClick={loadMore}
            style={{ minWidth: '200px' }}
          >
            Load More Packages
          </button>
        </div>
      )}
      
      {packagesLoading && packages.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: '24px', padding: '20px', color: 'var(--text-muted)' }}>
          <div className="loader" style={{ margin: '0 auto 12px' }}></div>
          Loading more packages...
        </div>
      )}
    </div>
  );
};

export default PackagesTab;
