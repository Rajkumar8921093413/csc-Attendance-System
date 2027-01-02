import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, Save, Zap, Check } from 'lucide-react';
import App3DIcon from '../App3DIcon';
import AiMascotAvatar from '../AiMascotAvatar';
import AppLoader from '../AppLoader';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFormHotkeys } from '../../hooks/useFormHotkeys';
import { courseService } from '../../services/courseService';
import { packageService } from '../../services/packageService';
import { POS_CATEGORIES, createPosItem, updatePosItem, type PosItem } from '../../services/posService';
import type { PackageItem, CourseItem } from '../../types';

interface LoadedCourseOption {
  id: string;
  name: string;
  packages?: Array<{ id: number; package_name: string }>;
}

interface LoadedPackageOption {
  id: string;
  package_name: string;
  name: string;
  courses?: Array<{ id: number; course_name?: string; name?: string }>;
}

interface PosItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: PosItem | null;
  packages?: PackageItem[];
  courses?: CourseItem[];
  onSaved: (item: PosItem, addAnother: boolean) => void;
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const PosItemModal: React.FC<PosItemModalProps> = ({
  isOpen,
  onClose,
  editingItem,
  packages = [],
  courses = [],
  onSaved,
  triggerToast,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('Course Book');

  // Complete unpaginated catalog options
  const [allCourses, setAllCourses] = useState<LoadedCourseOption[]>([]);
  const [allPackages, setAllPackages] = useState<LoadedPackageOption[]>([]);
  const [loadingMappings, setLoadingMappings] = useState(false);

  // Course <-> Package smart auto-link state
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [selectedPackageIds, setSelectedPackageIds] = useState<number[]>([]);
  const [manualAddedPackageIds, setManualAddedPackageIds] = useState<number[]>([]);
  const [manualExcludedPackageIds, setManualExcludedPackageIds] = useState<number[]>([]);
  const [packageFilterMode, setPackageFilterMode] = useState<'matched' | 'all'>('all');

  const [courseSearch, setCourseSearch] = useState('');
  const [packageSearch, setPackageSearch] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [defaultUnitCost, setDefaultUnitCost] = useState('0');
  const [currentStock, setCurrentStock] = useState('0');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [defaultSupplier, setDefaultSupplier] = useState('CSC Head Office');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const addAnotherRef = useRef(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEscapeKey(isOpen && !isSaving, onClose);
  useFormHotkeys({
    isOpen,
    onSubmit: () => {
      addAnotherRef.current = false;
      formRef.current?.requestSubmit();
    },
    enabled: !isSaving,
  });

  // Compute all package IDs matched by any given array of course IDs via package_courses
  const computeMatchedPackageIds = useCallback(
    (
      courseIds: number[],
      pkgList: LoadedPackageOption[],
      courseList: LoadedCourseOption[]
    ): Set<number> => {
      const courseSet = new Set(courseIds);
      const matched = new Set<number>();
      if (courseSet.size === 0) return matched;

      for (const pkg of pkgList) {
        if (pkg.courses?.some((c) => courseSet.has(Number(c.id)))) {
          matched.add(Number(pkg.id));
        }
      }
      for (const crs of courseList) {
        if (courseSet.has(Number(crs.id))) {
          for (const p of crs.packages || []) {
            matched.add(Number(p.id));
          }
        }
      }
      return matched;
    },
    []
  );

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();
    let active = true;

    setCourseSearch('');
    setPackageSearch('');

    const initCourseIds = editingItem
      ? Array.isArray(editingItem.courses) && editingItem.courses.length > 0
        ? editingItem.courses.map((c) => Number(c.id))
        : editingItem.course_id
        ? [Number(editingItem.course_id)]
        : []
      : [];

    const initPackageIds = editingItem
      ? Array.isArray(editingItem.packages) && editingItem.packages.length > 0
        ? editingItem.packages.map((p) => Number(p.id))
        : editingItem.package_id
        ? [Number(editingItem.package_id)]
        : []
      : [];

    if (editingItem) {
      setName(editingItem.name || '');
      setCategory(editingItem.category || 'Course Book');
      setSelectedCourseIds(initCourseIds);
      setSelectedPackageIds(initPackageIds);
      setPackageFilterMode(initCourseIds.length > 0 ? 'matched' : 'all');
      setUnit(editingItem.unit || 'pcs');
      setDefaultUnitCost(String(editingItem.default_unit_cost ?? 0));
      setCurrentStock(String(editingItem.current_stock ?? 0));
      setLowStockThreshold(String(editingItem.low_stock_threshold ?? 10));
      setDefaultSupplier(editingItem.default_supplier || 'CSC Head Office');
      setStatus(editingItem.status || 'Active');
      setNotes(editingItem.notes || '');
    } else {
      setName('');
      setCategory('Course Book');
      setSelectedCourseIds([]);
      setSelectedPackageIds([]);
      setManualAddedPackageIds([]);
      setManualExcludedPackageIds([]);
      setPackageFilterMode('all');
      setUnit('pcs');
      setDefaultUnitCost('0');
      setCurrentStock('0');
      setLowStockThreshold('10');
      setDefaultSupplier('CSC Head Office');
      setStatus('Active');
      setNotes('');
    }

    // Seed with props immediately so UI is responsive, then hydrate 100% unpaginated lists from API
    const fallbackCourses: LoadedCourseOption[] = courses.map((c) => ({
      id: String(c.id),
      name: c.name,
      packages: [],
    }));
    const fallbackPackages: LoadedPackageOption[] = packages.map((p) => ({
      id: String(p.id),
      package_name: p.package_name,
      name: p.package_name,
      courses: p.courses?.map((c) => ({ id: Number(c.id), course_name: c.name })) || [],
    }));
    setAllCourses(fallbackCourses);
    setAllPackages(fallbackPackages);

    setLoadingMappings(true);
    Promise.all([
      courseService.getCoursesList('', controller.signal),
      packageService.getPackagesList('', controller.signal),
    ])
      .then(([fullCourses, fullPackages]) => {
        if (!active) return;
        const normalizedCourses: LoadedCourseOption[] = fullCourses.map((c) => ({
          id: String(c.id),
          name: c.name,
          packages: c.packages || [],
        }));
        const normalizedPackages: LoadedPackageOption[] = fullPackages.map((p) => ({
          id: String(p.id),
          package_name: p.package_name || p.name,
          name: p.name || p.package_name,
          courses: p.courses || [],
        }));

        setAllCourses(normalizedCourses);
        setAllPackages(normalizedPackages);

        // Separate saved packages into course-matched vs manual pins/exclusions
        const matchedInit = computeMatchedPackageIds(initCourseIds, normalizedPackages, normalizedCourses);
        setManualAddedPackageIds(initPackageIds.filter((id) => !matchedInit.has(id)));
        setManualExcludedPackageIds(
          Array.from(matchedInit).filter((id) => !initPackageIds.includes(id))
        );
      })
      .catch((err: any) => {
        if (active && err?.name !== 'AbortError') {
          triggerToast('Loaded partial course/package cache; full list unavailable.', 'info');
        }
      })
      .finally(() => {
        if (active) setLoadingMappings(false);
      });

    const timer = window.setTimeout(() => nameRef.current?.focus(), 40);
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingItem]);

  const matchedPackageIds = useMemo(
    () => computeMatchedPackageIds(selectedCourseIds, allPackages, allCourses),
    [selectedCourseIds, allPackages, allCourses, computeMatchedPackageIds]
  );

  const toggleCourseId = (courseId: number) => {
    const isSelected = selectedCourseIds.includes(courseId);
    const nextCourseIds = isSelected
      ? selectedCourseIds.filter((id) => id !== courseId)
      : [...selectedCourseIds, courseId];

    const nextMatched = computeMatchedPackageIds(nextCourseIds, allPackages, allCourses);
    const excludedSet = new Set(manualExcludedPackageIds);
    const nextSelectedPackages = Array.from(
      new Set([
        ...Array.from(nextMatched).filter((id) => !excludedSet.has(id)),
        ...manualAddedPackageIds,
      ])
    );

    setSelectedCourseIds(nextCourseIds);
    setSelectedPackageIds(nextSelectedPackages);

    if (nextCourseIds.length > 0 && !isSelected) {
      setPackageFilterMode('matched');
    } else if (nextCourseIds.length === 0) {
      setPackageFilterMode('all');
    }
  };

  const togglePackageId = (pkgId: number) => {
    const isChecked = selectedPackageIds.includes(pkgId);
    const isMatched = matchedPackageIds.has(pkgId);

    if (isChecked) {
      setSelectedPackageIds((prev) => prev.filter((id) => id !== pkgId));
      setManualAddedPackageIds((prev) => prev.filter((id) => id !== pkgId));
      if (isMatched) {
        setManualExcludedPackageIds((prev) => (prev.includes(pkgId) ? prev : [...prev, pkgId]));
      }
    } else {
      setSelectedPackageIds((prev) => (prev.includes(pkgId) ? prev : [...prev, pkgId]));
      setManualExcludedPackageIds((prev) => prev.filter((id) => id !== pkgId));
      if (!isMatched) {
        setManualAddedPackageIds((prev) => (prev.includes(pkgId) ? prev : [...prev, pkgId]));
      }
    }
  };

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return allCourses.filter((c) => !q || (c.name || '').toLowerCase().includes(q));
  }, [allCourses, courseSearch]);

  const sortedAndFilteredPackages = useMemo(() => {
    const q = packageSearch.trim().toLowerCase();
    const list = allPackages.filter((p) => {
      const matchesQuery = !q || (p.package_name || '').toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (packageFilterMode === 'matched' && selectedCourseIds.length > 0) {
        return matchedPackageIds.has(Number(p.id)) || selectedPackageIds.includes(Number(p.id));
      }
      return true;
    });

    // Always prioritize matched packages first, then manually checked packages, then alphabetical
    return [...list].sort((a, b) => {
      const aMatched = matchedPackageIds.has(Number(a.id)) ? 0 : 1;
      const bMatched = matchedPackageIds.has(Number(b.id)) ? 0 : 1;
      if (aMatched !== bMatched) return aMatched - bMatched;
      const aSel = selectedPackageIds.includes(Number(a.id)) ? 0 : 1;
      const bSel = selectedPackageIds.includes(Number(b.id)) ? 0 : 1;
      if (aSel !== bSel) return aSel - bSel;
      return (a.package_name || '').localeCompare(b.package_name || '');
    });
  }, [allPackages, packageSearch, packageFilterMode, selectedCourseIds.length, matchedPackageIds, selectedPackageIds]);

  const matchedPackageNames = useMemo(
    () =>
      allPackages
        .filter((p) => matchedPackageIds.has(Number(p.id)))
        .map((p) => p.package_name),
    [allPackages, matchedPackageIds]
  );

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      triggerToast('Item name is required.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        package_id: selectedPackageIds[0] ?? null,
        course_id: selectedCourseIds[0] ?? null,
        package_ids: selectedPackageIds,
        course_ids: selectedCourseIds,
        unit: unit.trim() || 'pcs',
        default_unit_cost: Number(defaultUnitCost || 0),
        ...(editingItem ? {} : { current_stock: Math.max(0, parseInt(currentStock || '0', 10) || 0) }),
        low_stock_threshold: Math.max(0, parseInt(lowStockThreshold || '10', 10) || 0),
        default_supplier: defaultSupplier.trim() || 'CSC Head Office',
        status,
        notes: notes.trim() || null,
      };

      const res = editingItem
        ? await updatePosItem(editingItem.id, payload)
        : await createPosItem(payload);

      triggerToast(res.message || 'Item saved successfully.', 'success');
      const keepOpen = !editingItem && addAnotherRef.current;
      addAnotherRef.current = false;
      onSaved(res.item, keepOpen);
      if (keepOpen) {
        setName('');
        setSelectedCourseIds([]);
        setSelectedPackageIds([]);
        setManualAddedPackageIds([]);
        setManualExcludedPackageIds([]);
        setPackageFilterMode('all');
        setCurrentStock('0');
        setNotes('');
        window.setTimeout(() => nameRef.current?.focus(), 40);
      } else {
        onClose();
      }
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to save item.', 'warning');
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3200,
        backgroundColor: 'var(--bg-modal-overlay)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div className="modern-modal-shell" style={{ maxWidth: '780px', width: '100%' }}>
        <div className="modern-modal-header">
          <div className="modern-modal-title-group">
            <div className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="layers" size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                {editingItem ? `Edit Item (${editingItem.item_code})` : 'New POS Inventory Item'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                Select courses to auto-link all matching packages via a single shared stock pool.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="icon-button" disabled={isSaving}>
            <X size={18} />
          </button>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="modern-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Item Name <span className="required-star">*</span></label>
                <input
                  ref={nameRef}
                  type="text"
                  className="glass-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Python Programming Book / CSC 2027 Diary"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category <span className="required-star">*</span></label>
                <select className="glass-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {POS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Smart Course -> Auto-Matched Packages Picker */}
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'var(--bg-main)',
                border: '1px solid var(--border-glass)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  1. Linked Courses &rarr; 2. Auto-Matched Packages {category === 'Course Book' ? '(Auto Book Checklist)' : '(Optional)'}
                </span>
                {loadingMappings && <AppLoader variant="inline" label="Loading all courses & packages..." />}
              </div>

              {/* Crisp Summary Strip */}
              <div
                style={{
                  padding: '8px 11px',
                  borderRadius: '8px',
                  background: selectedCourseIds.length > 0 || selectedPackageIds.length > 0 ? 'var(--primary-muted)' : 'var(--bg-card)',
                  border: `1px solid ${selectedCourseIds.length > 0 || selectedPackageIds.length > 0 ? 'var(--primary)' : 'var(--border-glass)'}`,
                  fontSize: '11.5px',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  lineHeight: 1.4,
                }}
              >
                <AiMascotAvatar size={16} variant="head" animated={false} />
                <span>
                  {selectedCourseIds.length > 0 ? (
                    <>
                      Linked to <strong>{selectedCourseIds.length} Course{selectedCourseIds.length === 1 ? '' : 's'}</strong> &rarr; Auto-matched{' '}
                      <strong>{matchedPackageIds.size} Package{matchedPackageIds.size === 1 ? '' : 's'}</strong>
                      {matchedPackageNames.length > 0
                        ? ` (${matchedPackageNames.slice(0, 3).join(', ')}${matchedPackageNames.length > 3 ? ` +${matchedPackageNames.length - 3} more` : ''})`
                        : ''}
                      {selectedPackageIds.length > matchedPackageIds.size
                        ? ` • Total selected: ${selectedPackageIds.length} package(s).`
                        : '.'}{' '}
                      Single shared stock pool will deduct when issued to students in any of these packages.
                    </>
                  ) : selectedPackageIds.length > 0 ? (
                    <>
                      Manually linked to <strong>{selectedPackageIds.length} Package(s)</strong>. Single shared stock pool will deduct across all selected packages.
                    </>
                  ) : (
                    <>Select one or more courses to automatically match &amp; check all packages containing them.</>
                  )}
                </span>
              </div>

              <div className="responsive-grid-2" style={{ gap: '12px' }}>
                {/* Linked Courses Picker */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label" style={{ marginBottom: 0, fontSize: '11.5px' }}>
                      Courses ({selectedCourseIds.length} / {allCourses.length})
                    </label>
                    {selectedCourseIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseIds([]);
                          setSelectedPackageIds(manualAddedPackageIds);
                          setPackageFilterMode('all');
                        }}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '11px', cursor: 'pointer', padding: 0 }}
                      >
                        Clear courses
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    className="glass-input"
                    style={{ height: '32px', fontSize: '12px' }}
                    placeholder={`Search all ${allCourses.length} courses (e.g. Python, Java)...`}
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                  />
                  <div
                    className="custom-scrollbar"
                    style={{
                      maxHeight: '145px',
                      overflowY: 'auto',
                      border: '1px solid var(--border-glass)',
                      borderRadius: '8px',
                      background: 'var(--bg-card)',
                      padding: '6px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '5px',
                      alignContent: 'flex-start',
                    }}
                  >
                    {filteredCourses.length === 0 ? (
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', padding: '4px' }}>
                        {loadingMappings ? 'Loading courses...' : 'No matching courses'}
                      </span>
                    ) : (
                      filteredCourses.map((c) => {
                        const cid = Number(c.id);
                        const checked = selectedCourseIds.includes(cid);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleCourseId(cid)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 9px',
                              borderRadius: '7px',
                              fontSize: '11.5px',
                              fontWeight: checked ? 700 : 500,
                              cursor: 'pointer',
                              border: `1px solid ${checked ? 'var(--primary)' : 'var(--border-glass)'}`,
                              background: checked ? 'var(--primary-muted)' : 'var(--bg-main)',
                              color: checked ? 'var(--primary)' : 'var(--text-secondary)',
                            }}
                          >
                            {checked && <Check size={12} />}
                            <span>{c.name}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Linked Packages Picker with Matched vs All Toggle */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                    <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                      {selectedCourseIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setPackageFilterMode('matched')}
                          className={`quick-pill ${packageFilterMode === 'matched' ? 'active' : ''}`}
                          style={{ padding: '2px 7px', fontSize: '10.5px' }}
                        >
                          Matched ({matchedPackageIds.size})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPackageFilterMode('all')}
                        className={`quick-pill ${packageFilterMode === 'all' || selectedCourseIds.length === 0 ? 'active' : ''}`}
                        style={{ padding: '2px 7px', fontSize: '10.5px' }}
                      >
                        All Packages ({allPackages.length})
                      </button>
                    </div>
                    {selectedPackageIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPackageIds([]);
                          setManualAddedPackageIds([]);
                          setManualExcludedPackageIds(Array.from(matchedPackageIds));
                        }}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '11px', cursor: 'pointer', padding: 0 }}
                      >
                        Clear ({selectedPackageIds.length})
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    className="glass-input"
                    style={{ height: '32px', fontSize: '12px' }}
                    placeholder={`Search ${packageFilterMode === 'matched' && selectedCourseIds.length > 0 ? 'matched' : `all ${allPackages.length}`} packages...`}
                    value={packageSearch}
                    onChange={(e) => setPackageSearch(e.target.value)}
                  />
                  <div
                    className="custom-scrollbar"
                    style={{
                      maxHeight: '145px',
                      overflowY: 'auto',
                      border: '1px solid var(--border-glass)',
                      borderRadius: '8px',
                      background: 'var(--bg-card)',
                      padding: '6px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '5px',
                      alignContent: 'flex-start',
                    }}
                  >
                    {sortedAndFilteredPackages.length === 0 ? (
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', padding: '4px' }}>
                        {loadingMappings
                          ? 'Loading packages...'
                          : packageFilterMode === 'matched' && selectedCourseIds.length > 0
                          ? 'No packages bundled with selected course(s) yet — switch to "All Packages" to map manually.'
                          : 'No matching packages'}
                      </span>
                    ) : (
                      sortedAndFilteredPackages.map((p) => {
                        const pid = Number(p.id);
                        const checked = selectedPackageIds.includes(pid);
                        const isAutoMatched = matchedPackageIds.has(pid);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => togglePackageId(pid)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '4px 9px',
                              borderRadius: '7px',
                              fontSize: '11.5px',
                              fontWeight: checked ? 700 : 500,
                              cursor: 'pointer',
                              border: `1px solid ${
                                checked
                                  ? 'var(--primary)'
                                  : isAutoMatched
                                  ? 'var(--warning-badge-border)'
                                  : 'var(--border-glass)'
                              }`,
                              background: checked ? 'var(--primary-muted)' : 'var(--bg-main)',
                              color: checked ? 'var(--primary)' : 'var(--text-secondary)',
                            }}
                          >
                            {checked && <Check size={12} />}
                            <span>{p.package_name}</span>
                            {isAutoMatched && (
                              <span
                                style={{
                                  fontSize: '9.5px',
                                  fontWeight: 700,
                                  padding: '1px 5px',
                                  borderRadius: '999px',
                                  background: 'var(--success-badge-bg)',
                                  color: 'var(--success)',
                                }}
                              >
                                Auto-linked via Course
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="responsive-grid-4" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input type="text" className="glass-input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pcs / set / box" />
              </div>

              <div className="form-group">
                <label className="form-label">Default Unit Cost (₹)</label>
                <input type="number" min="0" step="0.01" className="glass-input" value={defaultUnitCost} onChange={(e) => setDefaultUnitCost(e.target.value)} />
              </div>

              {!editingItem ? (
                <div className="form-group">
                  <label className="form-label">Opening Stock</label>
                  <input type="number" min="0" className="glass-input" value={currentStock} onChange={(e) => setCurrentStock(e.target.value)} />
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Current Stock</label>
                  <input type="text" className="glass-input" value={`${editingItem.current_stock} ${editingItem.unit}`} disabled />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Low Stock Alert (&lt;=)</label>
                <input type="number" min="0" className="glass-input" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} />
              </div>
            </div>

            <div className="responsive-grid-2" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Default Supplier</label>
                <input type="text" className="glass-input" value={defaultSupplier} onChange={(e) => setDefaultSupplier(e.target.value)} placeholder="CSC Head Office" />
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="glass-input" value={status} onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea rows={2} className="glass-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional edition, rack location, or supplier notes..." />
            </div>
          </div>

          <div className="modern-modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSaving}>
              Cancel
            </button>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              {!editingItem && (
                <button
                  type="submit"
                  className="btn-secondary"
                  disabled={isSaving}
                  onClick={() => {
                    addAnotherRef.current = true;
                  }}
                >
                  {isSaving ? <AppLoader variant="button" /> : <Zap size={15} />}
                  <span>Save &amp; Add Another</span>
                </button>
              )}
              <button
                type="submit"
                className="btn-primary"
                disabled={isSaving}
                onClick={() => {
                  addAnotherRef.current = false;
                }}
              >
                {isSaving ? <AppLoader variant="button" /> : <Save size={15} />}
                <span>{editingItem ? 'Save Changes' : 'Create Item'}</span>
                <kbd className="kbd-hint">Ctrl ↵</kbd>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default PosItemModal;
