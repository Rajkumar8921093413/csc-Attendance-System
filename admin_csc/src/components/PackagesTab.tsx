import React, { useState, useRef } from 'react';
import { LayoutGrid, List as ListIcon } from 'lucide-react';
import App3DIcon from './App3DIcon';
import type { PackageItem, User } from '../types';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useStickyTableScroll } from '../hooks/useStickyTableScroll';
import TableSkeleton from './TableSkeleton';
import CardGridSkeleton from './CardGridSkeleton';

interface PackagesTabProps {
  packages: PackageItem[];
  packagesLoading: boolean;
  hasMorePackages?: boolean;
  loadMore?: () => void;
  onAddPackageTrigger: () => void;
  onEditPackageTrigger: (pkg: PackageItem) => void;
  currentUser: User | null;
  packageStats?: { total: number; active: number; inactive: number };
  onSearch?: (query: string) => void;
}

const PackagesTab: React.FC<PackagesTabProps> = ({ packages, packagesLoading, hasMorePackages, loadMore, onAddPackageTrigger, onEditPackageTrigger, currentUser, packageStats, onSearch }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('newest');
  const tableCardRef = useRef<HTMLDivElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled } = useStickyTableScroll(
    tableCardRef,
    tableScrollRef,
    viewMode === 'list' && !packagesLoading && packages.length > 0
  );

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore: Boolean(hasMorePackages),
    isLoading: packagesLoading,
    onLoadMore: loadMore,
    enabled: !searchQuery,
    rootRef: viewMode === 'list' ? tableScrollRef : undefined,
    rootMargin: '160px',
  });

  React.useEffect(() => {
    if (!onSearch) return;
    const timeoutId = setTimeout(() => {
      onSearch(searchQuery);
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, onSearch]);

  const filteredPackages = packages.filter(pkg => 
    pkg.package_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (pkg.description && pkg.description.toLowerCase().includes(searchQuery.toLowerCase()))
  ).sort((a, b) => {
    switch (sortBy) {
      case 'name-asc':
        return a.package_name.localeCompare(b.package_name);
      case 'name-desc':
        return b.package_name.localeCompare(a.package_name);
      case 'price-desc':
        return (b.final_amount || 0) - (a.final_amount || 0);
      case 'price-asc':
        return (a.final_amount || 0) - (b.final_amount || 0);
      case 'newest':
      default:
        if (!isNaN(Number(a.id)) && !isNaN(Number(b.id))) {
            return Number(b.id) - Number(a.id);
        }
        return b.id.localeCompare(a.id);
    }
  });

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  if (packagesLoading && packages.length === 0 && viewMode === 'grid') {
    return (
      <div className="page-transition">
        <div style={{ marginBottom: '24px' }}>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="layers" size={28} />
            </span>
            <span>Packages Management</span>
          </h2>
          <p className="page-subtitle">Bundle courses together and set discounted pricing for comprehensive training paths.</p>
        </div>
        <CardGridSkeleton count={6} columns={3} height={180} />
      </div>
    );
  }

  return (
    <div className="page-transition">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 className="page-title" style={{ fontWeight: '700', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="layers" size={28} />
            </span>
            <span>Packages Management</span>
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            Bundle courses together and set discounted pricing for comprehensive training paths.
          </p>
        </div>
        
        {checkPermission('packages', 'add') && (
          <button className="tab-button active" onClick={onAddPackageTrigger} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <App3DIcon name="plus" size={16} /> Create Package
          </button>
        )}
      </div>

      {/* Package Stats Cards */}
      {packageStats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="layers" size={30} />
            </div>
            <div>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>Total Packages</div>
              <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>{packageStats.total}</div>
            </div>
          </div>
          
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--success-badge-bg)' }}>
              <App3DIcon name="ok" size={30} />
            </div>
            <div>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>Active Packages</div>
              <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>{packageStats.active}</div>
            </div>
          </div>
          
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="royal-icon-badge royal-icon-badge-lg" style={{ background: 'var(--danger-badge-bg)' }}>
              <App3DIcon name="error" size={30} />
            </div>
            <div>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>Inactive Packages</div>
              <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--text-primary)' }}>{packageStats.inactive}</div>
            </div>
          </div>
        </div>
      )}

      <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '12px', marginBottom: '24px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <App3DIcon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input 
            type="text" 
            placeholder="Search packages by name or description..." 
            className="glass-input" 
            style={{ width: '100%', paddingLeft: '38px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ position: 'relative' }}>
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="glass-input"
            style={{ appearance: 'none', paddingRight: '32px', minWidth: '160px', cursor: 'pointer' }}
          >
            <option value="newest">Newest Added</option>
            <option value="name-asc">Package Name (A-Z)</option>
            <option value="name-desc">Package Name (Z-A)</option>
            <option value="price-desc">Highest Price</option>
            <option value="price-asc">Lowest Price</option>
          </select>
          <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'flex', flexDirection: 'column', gap: '2px', color: 'var(--text-muted)' }}>
             <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </div>
        </div>

        {/* View Toggle */}
        <div style={{ display: 'flex', background: 'var(--bg-main)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
          <button
            onClick={() => setViewMode('grid')}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', transition: 'all 0.2s',
              background: viewMode === 'grid' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'grid' ? 'var(--btn-primary-text)' : 'var(--text-muted)'
            }}
          >
            <LayoutGrid size={16} /> Grid
          </button>
          <button
            onClick={() => setViewMode('list')}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', transition: 'all 0.2s',
              background: viewMode === 'list' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'list' ? 'var(--btn-primary-text)' : 'var(--text-muted)'
            }}
          >
            <ListIcon size={16} /> List
          </button>
        </div>
      </div>

      {!packagesLoading && filteredPackages.length === 0 ? (
        <div className="glass-panel" style={{ padding: '64px 24px', textAlign: 'center' }}>
          <App3DIcon name="layers" size={50} style={{ margin: '0 auto 16px auto' }} />
          <h3 className="text-lg" style={{ marginBottom: '8px' }}>No Packages Created</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Bundle courses together to create exciting learning paths for students.</p>
          {checkPermission('packages', 'add') && (
            <button className="tab-button" onClick={onAddPackageTrigger} style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-cyan)' }}>
              <App3DIcon name="plus" size={16} /> Create First Package
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '24px' }}>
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
                {checkPermission('packages', 'edit') && (
                  <button onClick={() => onEditPackageTrigger(pkg)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
                    <App3DIcon name="edit" size={16} />
                  </button>
                )}
              </div>

              <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Duration</span>
                  <div style={{ fontWeight: '600', fontSize: '13px' }}>{pkg.duration_hours} Hours ({pkg.daily_hours} hrs/day)</div>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '13px' }}>
                    <App3DIcon name="money-bag" size={16} /> Pricing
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
                  <App3DIcon name="layers" size={14} /> Included Courses ({pkg.courses?.length || 0})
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
      ) : (
        <div ref={tableCardRef} className="glass-panel sticky-table-card">
          <div
            ref={tableScrollRef}
            className={`sticky-table-scroll${isTableScrolled ? ' is-scrolled' : ''}`}
          >
          <table className="glass-table sticky-header-table" style={{ minWidth: '780px' }}>
            <thead>
              <tr className="sticky-col-header-row">
                <th style={{ width: '50px' }}>S.No</th>
                <th>Package Name</th>
                <th>Duration & Hours</th>
                <th>Included Courses</th>
                <th>Original Price</th>
                <th>Final Price (Inc. GST)</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {packagesLoading && packages.length === 0 ? (
                <TableSkeleton rows={6} columns={8} />
              ) : (
                filteredPackages.map((pkg, index) => (
                <tr key={pkg.id}>
                  <td style={{ color: 'var(--text-muted)', fontWeight: '600' }}>{index + 1}</td>
                  <td>
                    <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{pkg.package_name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{pkg.description ? (pkg.description.length > 50 ? pkg.description.substring(0, 50) + '...' : pkg.description) : 'No description'}</div>
                  </td>
                  <td>
                    <div>{pkg.duration_hours} Hrs</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{pkg.daily_hours} hrs/day</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '200px' }}>
                      {pkg.courses && pkg.courses.length > 0 ? pkg.courses.slice(0, 3).map((c, i) => (
                        <span key={i} style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'var(--border-glass)', color: 'var(--text-secondary)' }}>{c.name}</span>
                      )) : <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>None</span>}
                      {pkg.courses && pkg.courses.length > 3 && (
                        <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'var(--border-glass)', color: 'var(--text-muted)' }}>+{pkg.courses.length - 3}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    {pkg.discount_amount > 0 ? (
                      <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through' }}>₹{pkg.original_amount.toLocaleString()}</span>
                    ) : (
                      <span>₹{pkg.original_amount.toLocaleString()}</span>
                    )}
                  </td>
                  <td>
                    <div style={{ fontWeight: '600', color: 'var(--primary)' }}>₹{pkg.final_amount.toLocaleString()}</div>
                    {pkg.gst_percentage > 0 && <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Includes {pkg.gst_percentage}% GST</div>}
                  </td>
                  <td>
                    <span style={{ 
                      fontSize: '11px', padding: '4px 8px', borderRadius: '4px', fontWeight: '600',
                      background: pkg.status === 'Active' ? 'rgba(52, 211, 153, 0.1)' : 'rgba(248, 113, 113, 0.1)', 
                      color: pkg.status === 'Active' ? 'var(--accent-green)' : 'var(--accent-red)'
                    }}>
                      {pkg.status}
                    </span>
                  </td>
                  <td>
                    {checkPermission('packages', 'edit') && (
                      <button onClick={() => onEditPackageTrigger(pkg)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
                        <App3DIcon name="edit" size={16} />
                      </button>
                    )}
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>

            {hasMorePackages && !searchQuery && (
              <div ref={observerTarget} style={{ textAlign: 'center', padding: '14px 16px', color: 'var(--text-muted)' }}>
                {packagesLoading ? (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                    <span className="spinner spinner-sm" /> Loading more packages...
                  </div>
                ) : (
                  <span style={{ fontSize: '12px' }}>Scroll for more packages...</span>
                )}
              </div>
            )}
          </div>

          <div
            className="sticky-table-footer"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 18px',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Showing {filteredPackages.length} packages
            </span>
            {!hasMorePackages && (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                All packages loaded
              </span>
            )}
          </div>
        </div>
      )}

      {/* Infinite Scroll Sentinel (Grid mode only; list mode sentinel is inside sticky-table-scroll) */}
      {viewMode === 'grid' && hasMorePackages && !searchQuery && (
        <div ref={observerTarget} style={{ textAlign: 'center', marginTop: '24px', padding: '16px', color: 'var(--text-muted)' }}>
          {packagesLoading ? (
            <>
              <div className="loader" style={{ margin: '0 auto 10px' }}></div>
              <span style={{ fontSize: '13px' }}>Loading more packages...</span>
            </>
          ) : (
            <span style={{ fontSize: '12px' }}>Scroll for more packages...</span>
          )}
        </div>
      )}
    </div>
  );
};

export default PackagesTab;
