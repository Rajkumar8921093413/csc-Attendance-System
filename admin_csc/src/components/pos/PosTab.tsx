import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw, Plus, Trash2, ChevronDown, ChevronRight, CheckCircle2, Save } from 'lucide-react';
import * as XLSX from 'xlsx';
import App3DIcon from '../App3DIcon';
import AppLoader from '../AppLoader';
import TableSkeleton from '../TableSkeleton';
import EmptyState from '../EmptyState';
import ConfirmDialog from '../ConfirmDialog';
import RowActionMenu from '../RowActionMenu';
import SearchableSelect from '../SearchableSelect';
import PosItemModal from './PosItemModal';
import StockAdjustModal from './StockAdjustModal';
import IssueBookModal from './IssueBookModal';
import ServiceModal from './ServiceModal';
import ServiceTimelineModal from './ServiceTimelineModal';
import { useStickyTableScroll } from '../../hooks/useStickyTableScroll';
import {
  POS_CATEGORIES,
  SERVICE_ASSET_CATEGORIES,
  getPosSummary,
  getPosItems,
  deletePosItem,
  getPosPurchases,
  createPosPurchase,
  getPosMovements,
  getBookIssues,
  getEligibleBookStudents,
  issueStudentBook,
  returnBookIssue,
  getPosServices,
  deletePosService,
  type PosSummary,
  type PosItem,
  type PosPurchase,
  type PosStockMovement,
  type PosBookIssue,
  type EligibleBookStudent,
  type PosServiceRecord,
} from '../../services/posService';
import type { User, PackageItem, CourseItem } from '../../types';

export type PosSubTab = 'catalog' | 'purchase' | 'book_issues' | 'services' | 'movements';

interface PosTabProps {
  currentUser: User | null;
  packages: PackageItem[];
  courses: CourseItem[];
  triggerToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
  initialSubTab?: PosSubTab;
  initialLowStockOnly?: boolean;
  navNonce?: number;
  onSubTabSync?: (subTab: PosSubTab, lowStockOnly: boolean) => void;
  prefillRestockItem?: PosItem | null;
  onClearPrefillRestock?: () => void;
  onLowStockChanged?: () => void;
}

interface PurchaseDraftRow {
  rowKey: number;
  pos_item_id: string;
  quantity: string;
  unit_cost: string;
}

const formatCurrency = (val: number | string) => {
  const num = Number(val || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
};

const PosTab: React.FC<PosTabProps> = ({
  currentUser,
  packages,
  courses,
  triggerToast,
  initialSubTab,
  initialLowStockOnly,
  navNonce = 0,
  onSubTabSync,
  prefillRestockItem,
  onClearPrefillRestock,
  onLowStockChanged,
}) => {
  const [subTab, setSubTab] = useState<PosSubTab>(initialSubTab || 'catalog');
  const [summary, setSummary] = useState<PosSummary | null>(null);

  // Catalog state
  const [items, setItems] = useState<PosItem[]>([]);
  const [allActiveItems, setAllActiveItems] = useState<PosItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemSearch, setItemSearch] = useState('');
  const [itemCategory, setItemCategory] = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState<boolean>(Boolean(initialLowStockOnly));
  const lastNavNonceRef = useRef<number>(navNonce);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PosItem | null>(null);
  const [adjustingItem, setAdjustingItem] = useState<PosItem | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState<PosItem | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  // Quick Purchase state
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [supplierName, setSupplierName] = useState('CSC Head Office');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [syncPurchaseToExpense, setSyncPurchaseToExpense] = useState(true);
  const [purchaseNotes, setPurchaseNotes] = useState('');
  const [draftRows, setDraftRows] = useState<PurchaseDraftRow[]>([
    { rowKey: 1, pos_item_id: '', quantity: '1', unit_cost: '0' },
  ]);
  const [nextRowKey, setNextRowKey] = useState(2);
  const [isSubmittingPurchase, setIsSubmittingPurchase] = useState(false);
  const [purchases, setPurchases] = useState<PosPurchase[]>([]);
  const [purchasesLoading, setPurchasesLoading] = useState(false);
  const [expandedPurchaseId, setExpandedPurchaseId] = useState<number | null>(null);

  // Book Issues state
  const [bookSubView, setBookSubView] = useState<'queue' | 'history'>('queue');
  const [eligibleStudents, setEligibleStudents] = useState<EligibleBookStudent[]>([]);
  const [eligibleLoading, setEligibleLoading] = useState(false);
  const [bookQueueSearch, setBookQueueSearch] = useState('');
  const [bookIssues, setBookIssues] = useState<PosBookIssue[]>([]);
  const [bookHistoryLoading, setBookHistoryLoading] = useState(false);
  const [bookHistorySearch, setBookHistorySearch] = useState('');
  const [bookHistoryStatus, setBookHistoryStatus] = useState('All');
  const [issuingStudentTarget, setIssuingStudentTarget] = useState<{
    student: { id: number; name: string; enrollment_no?: string; package_id?: number | null; package_name?: string };
    feeId?: number | null;
    suggestedItemId?: number | null;
  } | null>(null);
  const [oneClickIssuingId, setOneClickIssuingId] = useState<number | null>(null);
  const [returnTargetIssue, setReturnTargetIssue] = useState<PosBookIssue | null>(null);
  const [isReturningIssue, setIsReturningIssue] = useState(false);

  // Hardware Service state
  const [services, setServices] = useState<PosServiceRecord[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [serviceStatusFilter, setServiceStatusFilter] = useState('All');
  const [serviceCatFilter, setServiceCatFilter] = useState('All');
  const [serviceSearch, setServiceSearch] = useState('');
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<PosServiceRecord | null>(null);
  const [timelineService, setTimelineService] = useState<PosServiceRecord | null>(null);
  const [deleteServiceTarget, setDeleteServiceTarget] = useState<PosServiceRecord | null>(null);
  const [isDeletingService, setIsDeletingService] = useState(false);

  // Movements state
  const [movements, setMovements] = useState<PosStockMovement[]>([]);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementItemFilter, setMovementItemFilter] = useState('');
  const [movementTypeFilter, setMovementTypeFilter] = useState('All');
  const [movementFromDate, setMovementFromDate] = useState('');
  const [movementToDate, setMovementToDate] = useState('');
  const [movementSearch, setMovementSearch] = useState('');

  // Sticky table refs for catalog
  const catalogCardRef = useRef<HTMLDivElement | null>(null);
  const catalogScrollRef = useRef<HTMLDivElement | null>(null);
  const { isTableScrolled: isCatalogScrolled } = useStickyTableScroll(catalogCardRef, catalogScrollRef, !itemsLoading);

  const checkPermission = (action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === 'pos');
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const loadSummaryAndAllItems = useCallback(async () => {
    try {
      const [sumRes, allRes] = await Promise.all([
        getPosSummary(),
        getPosItems({ status: 'Active', all: true }),
      ]);
      setSummary(sumRes);
      const list = Array.isArray(allRes.items) ? allRes.items : allRes.items?.data || [];
      setAllActiveItems(list);
      onLowStockChanged?.();
    } catch {
      // silent fallback
    }
  }, [onLowStockChanged]);

  const loadCatalog = useCallback(async () => {
    setItemsLoading(true);
    try {
      const res = await getPosItems({
        search: itemSearch,
        category: itemCategory,
        low_stock_only: lowStockOnly,
        all: true,
      });
      const list = Array.isArray(res.items) ? res.items : res.items?.data || [];
      setItems(list);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load catalog.', 'warning');
    } finally {
      setItemsLoading(false);
    }
  }, [itemSearch, itemCategory, lowStockOnly, triggerToast]);

  const loadPurchases = useCallback(async () => {
    setPurchasesLoading(true);
    try {
      const res = await getPosPurchases({ per_page: 50 });
      setPurchases(res.purchases?.data || []);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load purchase history.', 'warning');
    } finally {
      setPurchasesLoading(false);
    }
  }, [triggerToast]);

  const loadBookQueues = useCallback(async () => {
    if (bookSubView === 'queue') {
      setEligibleLoading(true);
      try {
        const res = await getEligibleBookStudents(bookQueueSearch);
        setEligibleStudents(res.students || []);
      } catch (err: any) {
        triggerToast(err?.message || 'Failed to load eligible students.', 'warning');
      } finally {
        setEligibleLoading(false);
      }
    } else {
      setBookHistoryLoading(true);
      try {
        const res = await getBookIssues({
          search: bookHistorySearch,
          status: bookHistoryStatus,
          per_page: 100,
        });
        setBookIssues(res.book_issues?.data || []);
      } catch (err: any) {
        triggerToast(err?.message || 'Failed to load book issues history.', 'warning');
      } finally {
        setBookHistoryLoading(false);
      }
    }
  }, [bookSubView, bookQueueSearch, bookHistorySearch, bookHistoryStatus, triggerToast]);

  const loadServices = useCallback(async () => {
    setServicesLoading(true);
    try {
      const res = await getPosServices({
        status: serviceStatusFilter,
        asset_category: serviceCatFilter,
        search: serviceSearch,
        per_page: 100,
      });
      setServices(res.services?.data || []);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load service records.', 'warning');
    } finally {
      setServicesLoading(false);
    }
  }, [serviceStatusFilter, serviceCatFilter, serviceSearch, triggerToast]);

  const loadMovements = useCallback(async () => {
    setMovementsLoading(true);
    try {
      const res = await getPosMovements({
        pos_item_id: movementItemFilter,
        movement_type: movementTypeFilter,
        from_date: movementFromDate,
        to_date: movementToDate,
        search: movementSearch,
        per_page: 100,
      });
      setMovements(res.movements?.data || []);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to load stock movements.', 'warning');
    } finally {
      setMovementsLoading(false);
    }
  }, [movementItemFilter, movementTypeFilter, movementFromDate, movementToDate, movementSearch, triggerToast]);

  useEffect(() => {
    loadSummaryAndAllItems();
  }, [loadSummaryAndAllItems]);

  useEffect(() => {
    if (subTab === 'catalog') loadCatalog();
    if (subTab === 'purchase') loadPurchases();
    if (subTab === 'book_issues') loadBookQueues();
    if (subTab === 'services') loadServices();
    if (subTab === 'movements') loadMovements();
  }, [subTab, loadCatalog, loadPurchases, loadBookQueues, loadServices, loadMovements]);

  // Support external Quick Restock jump (from Header alert bell or catalog action)
  const triggerQuickRestock = useCallback(
    (item: PosItem) => {
      setSubTab('purchase');
      setSupplierName(item.default_supplier || 'CSC Head Office');
      setDraftRows([
        {
          rowKey: nextRowKey,
          pos_item_id: String(item.id),
          quantity: '10',
          unit_cost: String(Number(item.default_unit_cost || 0)),
        },
      ]);
      setNextRowKey((k) => k + 1);
    },
    [nextRowKey]
  );

  useEffect(() => {
    if (navNonce !== lastNavNonceRef.current) {
      lastNavNonceRef.current = navNonce;
      if (initialSubTab) {
        setSubTab(initialSubTab);
      }
      if (initialLowStockOnly !== undefined) {
        setLowStockOnly(initialLowStockOnly);
      }
    }
  }, [navNonce, initialSubTab, initialLowStockOnly]);

  useEffect(() => {
    onSubTabSync?.(subTab, subTab === 'catalog' ? lowStockOnly : false);
  }, [subTab, lowStockOnly, onSubTabSync]);

  useEffect(() => {
    if (prefillRestockItem) {
      triggerQuickRestock(prefillRestockItem);
      onClearPrefillRestock?.();
    }
  }, [prefillRestockItem, triggerQuickRestock, onClearPrefillRestock]);

  const handleExportCatalog = () => {
    if (items.length === 0) {
      triggerToast('No items to export.', 'info');
      return;
    }
    const rows = items.map((it) => ({
      Code: it.item_code,
      Name: it.name,
      Category: it.category,
      Package: it.package?.package_name || '-',
      Course: it.course?.course_name || it.course?.name || '—',
      Unit: it.unit,
      'Unit Cost': Number(it.default_unit_cost || 0),
      'Current Stock': it.current_stock,
      'Low Threshold': it.low_stock_threshold,
      'Low Stock Flag': it.current_stock <= it.low_stock_threshold ? 'LOW STOCK' : 'OK',
      Supplier: it.default_supplier || '-',
      Status: it.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'POS Inventory');
    XLSX.writeFile(wb, `CSC_POS_Inventory_${new Date().toISOString().split('T')[0]}.xlsx`);
    triggerToast('Exported POS Inventory to Excel.', 'success');
  };

  const confirmDeleteItem = async () => {
    if (!deleteItemTarget) return;
    setIsDeletingItem(true);
    try {
      await deletePosItem(deleteItemTarget.id);
      triggerToast(`Deleted item "${deleteItemTarget.name}".`, 'success');
      setDeleteItemTarget(null);
      await Promise.all([loadCatalog(), loadSummaryAndAllItems()]);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to delete item.', 'warning');
    } finally {
      setIsDeletingItem(false);
    }
  };

  // Purchase Draft Helpers
  const addDraftRow = () => {
    setDraftRows((prev) => [...prev, { rowKey: nextRowKey, pos_item_id: '', quantity: '1', unit_cost: '0' }]);
    setNextRowKey((k) => k + 1);
  };

  const removeDraftRow = (rowKey: number) => {
    setDraftRows((prev) => (prev.length > 1 ? prev.filter((r) => r.rowKey !== rowKey) : prev));
  };

  const updateDraftRow = (rowKey: number, field: keyof PurchaseDraftRow, value: string) => {
    setDraftRows((prev) =>
      prev.map((row) => {
        if (row.rowKey !== rowKey) return row;
        if (field === 'pos_item_id') {
          const picked = allActiveItems.find((i) => String(i.id) === value);
          return {
            ...row,
            pos_item_id: value,
            unit_cost: picked ? String(Number(picked.default_unit_cost || 0)) : row.unit_cost,
          };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const draftTotalQty = draftRows.reduce((acc, r) => acc + Math.max(0, parseInt(r.quantity || '0', 10) || 0), 0);
  const draftTotalAmount = draftRows.reduce(
    (acc, r) => acc + Math.max(0, parseInt(r.quantity || '0', 10) || 0) * Math.max(0, Number(r.unit_cost || 0)),
    0
  );

  const handleSubmitPurchase = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const validItems = draftRows
      .filter((r) => r.pos_item_id && parseInt(r.quantity || '0', 10) > 0)
      .map((r) => ({
        pos_item_id: Number(r.pos_item_id),
        quantity: parseInt(r.quantity, 10),
        unit_cost: Math.max(0, Number(r.unit_cost || 0)),
      }));

    if (validItems.length === 0) {
      triggerToast('Add at least one valid item with quantity > 0.', 'warning');
      return;
    }

    setIsSubmittingPurchase(true);
    try {
      const res = await createPosPurchase({
        purchase_date: purchaseDate,
        supplier_name: supplierName.trim() || 'CSC Head Office',
        invoice_no: invoiceNo.trim() || undefined,
        payment_mode: paymentMode,
        payment_status: 'Paid',
        notes: purchaseNotes.trim() || undefined,
        sync_to_expense: syncPurchaseToExpense,
        items: validItems,
      });
      triggerToast(res.message || 'Purchase recorded and stock added!', 'success');
      setInvoiceNo('');
      setPurchaseNotes('');
      setDraftRows([{ rowKey: nextRowKey, pos_item_id: '', quantity: '1', unit_cost: '0' }]);
      setNextRowKey((k) => k + 1);
      await Promise.all([loadPurchases(), loadSummaryAndAllItems(), loadCatalog()]);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to save purchase bill.', 'warning');
    } finally {
      setIsSubmittingPurchase(false);
    }
  };

  const handleOneClickIssueBook = async (stu: EligibleBookStudent) => {
    if (!stu.suggested_item || stu.suggested_item.current_stock <= 0) {
      setIssuingStudentTarget({
        student: {
          id: stu.id,
          name: `${stu.first_name} ${stu.last_name}`.trim(),
          enrollment_no: stu.enrollment_no || stu.student_code,
          package_id: stu.package_id,
          package_name: stu.package?.package_name,
        },
        feeId: stu.fees?.[0]?.id ?? null,
        suggestedItemId: stu.suggested_item?.id ?? null,
      });
      return;
    }

    setOneClickIssuingId(stu.id);
    try {
      const res = await issueStudentBook({
        student_id: stu.id,
        pos_item_id: stu.suggested_item.id,
        fee_id: stu.fees?.[0]?.id ?? null,
        quantity: 1,
        issued_date: new Date().toISOString().split('T')[0],
      });
      triggerToast(res.message || 'Book issued successfully!', 'success');
      await Promise.all([loadBookQueues(), loadSummaryAndAllItems(), loadCatalog()]);
    } catch (err: any) {
      triggerToast(err?.message || 'Could not issue book.', 'warning');
    } finally {
      setOneClickIssuingId(null);
    }
  };

  const confirmReturnIssue = async () => {
    if (!returnTargetIssue) return;
    setIsReturningIssue(true);
    try {
      const res = await returnBookIssue(returnTargetIssue.id);
      triggerToast(res.message || 'Book returned and stock restored.', 'success');
      setReturnTargetIssue(null);
      await Promise.all([loadBookQueues(), loadSummaryAndAllItems(), loadCatalog()]);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to return book issue.', 'warning');
    } finally {
      setIsReturningIssue(false);
    }
  };

  const confirmDeleteService = async () => {
    if (!deleteServiceTarget) return;
    setIsDeletingService(true);
    try {
      await deletePosService(deleteServiceTarget.id);
      triggerToast(`Deleted service record ${deleteServiceTarget.service_code}.`, 'success');
      setDeleteServiceTarget(null);
      await Promise.all([loadServices(), loadSummaryAndAllItems()]);
    } catch (err: any) {
      triggerToast(err?.message || 'Failed to delete service record.', 'warning');
    } finally {
      setIsDeletingService(false);
    }
  };

  const itemSelectOptions = allActiveItems.map((it) => ({
    value: String(it.id),
    label: `${it.item_code} — ${it.name} (${it.current_stock} ${it.unit})`,
  }));

  const getServiceBadge = (status: string) => {
    switch (status) {
      case 'Completed':
        return { bg: 'var(--success-badge-bg)', border: 'var(--success-badge-border)', color: 'var(--success)' };
      case 'In Progress':
        return { bg: 'var(--info-badge-bg)', border: 'var(--info-badge-border)', color: 'var(--accent-cyan)' };
      case 'Scrapped':
        return { bg: 'var(--danger-badge-bg)', border: 'var(--danger-badge-border)', color: 'var(--danger)' };
      default:
        return { bg: 'var(--warning-badge-bg)', border: 'var(--warning-badge-border)', color: 'var(--warning)' };
    }
  };

  const lowStockCount = summary?.low_stock_count ?? 0;

  return (
    <div className="page-transition" style={{ paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="page-title-section" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="layers" size={28} />
            </span>
            <span>POS, Inventory &amp; Service Hub</span>
          </h1>
          <p className="page-subtitle">
            Manage books, stationery &amp; diaries, fast stock purchases, full-fees student book issuance, and lab hardware servicing.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {checkPermission('add') && (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSubTab('purchase')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <App3DIcon name="upload" size={16} /> Quick Stock Purchase
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setEditingItem(null);
                  setIsItemModalOpen(true);
                }}
              >
                <App3DIcon name="plus" size={16} /> New Item
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4 Royal KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '16px' }}>
        <div
          className="glass-panel"
          onClick={() => {
            setSubTab('catalog');
            setLowStockOnly(false);
          }}
          style={{ padding: '18px 20px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '10px', borderLeft: '4px solid var(--primary)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Inventory</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="layers" size={22} />
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {summary?.total_items ?? 0} <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Items</span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {(summary?.total_stock_units ?? 0).toLocaleString('en-IN')} total units in stock
          </div>
        </div>

        <div
          className="glass-panel"
          onClick={() => {
            setSubTab('catalog');
            setLowStockOnly((v) => (subTab === 'catalog' ? !v : true));
          }}
          style={{
            padding: '18px 20px',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            borderLeft: `4px solid ${lowStockCount > 0 ? 'var(--danger)' : 'var(--success)'}`,
            borderColor: lowStockCount > 0 ? 'var(--danger-badge-border)' : undefined,
            boxShadow: lowStockCount > 0 ? '0 0 18px var(--danger-badge-bg)' : undefined,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: lowStockCount > 0 ? 'var(--danger)' : 'var(--text-muted)', textTransform: 'uppercase' }}>
              Low Stock Alerts (&lt;= 10)
            </span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: lowStockCount > 0 ? 'var(--danger-badge-bg)' : 'var(--success-badge-bg)' }}>
              <App3DIcon name={lowStockCount > 0 ? 'error' : 'ok'} size={22} />
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: '26px', fontWeight: 800, color: lowStockCount > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {lowStockCount}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {summary?.out_of_stock_count ? `${summary.out_of_stock_count} out of stock` : 'Click to filter low stock items'}
          </div>
        </div>

        <div
          className="glass-panel"
          onClick={() => {
            setSubTab('book_issues');
            setBookSubView('queue');
          }}
          style={{ padding: '18px 20px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '10px', borderLeft: '4px solid var(--success)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pending Book Issues</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--success-badge-bg)' }}>
              <App3DIcon name="books" size={22} />
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {summary?.pending_book_issues_count ?? 0}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Full-fees-paid students ready for books
          </div>
        </div>

        <div
          className="glass-panel"
          onClick={() => setSubTab('services')}
          style={{ padding: '18px 20px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '10px', borderLeft: '4px solid var(--warning)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Hardware Out for Service</span>
            <span className="royal-icon-badge royal-icon-badge-sm" style={{ background: 'var(--warning-badge-bg)' }}>
              <App3DIcon name="gear" size={22} />
            </span>
          </div>
          <div className="tabular-nums" style={{ fontSize: '26px', fontWeight: 800, color: 'var(--warning)' }}>
            {summary?.active_services_count ?? 0}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Month spend: {formatCurrency((summary?.monthly_purchase_spend ?? 0) + (summary?.monthly_service_spend ?? 0))}
          </div>
        </div>
      </div>

      {/* Sub-Tabs Bar */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'catalog' as const, label: 'Stock Catalog', icon: 'layers' as const },
          { id: 'purchase' as const, label: 'Quick Purchase (Stock In)', icon: 'upload' as const },
          { id: 'book_issues' as const, label: 'Student Book Issues', icon: 'books' as const },
          { id: 'services' as const, label: 'Hardware & Service', icon: 'gear' as const },
          { id: 'movements' as const, label: 'Stock Audit Ledger', icon: 'clock' as const },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-button ${subTab === tab.id ? 'active' : ''}`}
            onClick={() => setSubTab(tab.id)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <App3DIcon name={tab.icon} size={16} />
            <span>{tab.label}</span>
            {tab.id === 'catalog' && lowStockCount > 0 && (
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 800,
                  padding: '1px 7px',
                  borderRadius: '999px',
                  background: 'var(--danger)',
                  color: '#ffffff',
                }}
              >
                {lowStockCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* =================================================================== */}
      {/* SUB-TAB 1: STOCK CATALOG                                            */}
      {/* =================================================================== */}
      {subTab === 'catalog' && (
        <div ref={catalogCardRef} className="glass-panel sticky-table-card" style={{ padding: 0 }}>
          <div
            className="sticky-table-toolbar"
            style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ position: 'relative', flex: '1 1 260px', minWidth: '220px' }}>
                <App3DIcon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  className="glass-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Search item code, name, supplier..."
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setLowStockOnly((v) => !v)}
                  className={`quick-pill ${lowStockOnly ? 'active' : ''}`}
                  style={{
                    borderColor: lowStockOnly || lowStockCount > 0 ? 'var(--danger-badge-border)' : undefined,
                    background: lowStockOnly ? 'var(--danger)' : lowStockCount > 0 ? 'var(--danger-badge-bg)' : undefined,
                    color: lowStockOnly ? '#ffffff' : lowStockCount > 0 ? 'var(--danger)' : undefined,
                    fontWeight: 700,
                  }}
                >
                  Low Stock Only (&lt;= 10){lowStockCount > 0 ? ` (${lowStockCount})` : ''}
                </button>

                <button type="button" className="btn-secondary" onClick={handleExportCatalog} style={{ padding: '8px 14px' }}>
                  <App3DIcon name="table-1" size={16} /> Export Excel
                </button>
              </div>
            </div>

            <div className="quick-pill-group">
              {['All', ...POS_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`quick-pill ${itemCategory === cat ? 'active' : ''}`}
                  onClick={() => setItemCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div ref={catalogScrollRef} className={`sticky-table-scroll${isCatalogScrolled ? ' is-scrolled' : ''}`}>
            <table className="glass-table sticky-header-table" style={{ minWidth: '920px' }}>
              <thead>
                <tr className="sticky-col-header-row">
                  <th>Code</th>
                  <th>Item Name</th>
                  <th>Category</th>
                  <th>Linked Package / Course</th>
                  <th style={{ textAlign: 'right' }}>Unit Cost</th>
                  <th style={{ textAlign: 'center' }}>Stock Level</th>
                  <th>Supplier</th>
                  <th>Status</th>
                  <th className="sticky-action-col sticky-action-col-compact">Actions</th>
                </tr>
              </thead>
              <tbody>
                {itemsLoading ? (
                  <TableSkeleton rows={6} columns={9} />
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: 0 }}>
                      <EmptyState
                        icon="layers"
                        title={lowStockOnly ? 'Zero Low Stock Alerts' : 'No Inventory Items Found'}
                        description={
                          lowStockOnly
                            ? 'All active inventory items are above their low stock threshold.'
                            : 'Add books, calendars, diaries, or stationery items to start tracking stock.'
                        }
                        actionLabel={checkPermission('add') && !lowStockOnly ? 'Add First Item' : undefined}
                        onAction={
                          checkPermission('add') && !lowStockOnly
                            ? () => {
                                setEditingItem(null);
                                setIsItemModalOpen(true);
                              }
                            : undefined
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const isLow = item.current_stock <= item.low_stock_threshold;
                    const isOut = item.current_stock <= 0;
                    return (
                      <tr
                        key={item.id}
                        style={{
                          background: isLow ? 'var(--danger-badge-bg)' : undefined,
                          borderBottom: '1px solid var(--border-glass)',
                        }}
                      >
                        <td style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'monospace' }}>{item.item_code}</td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.name}</div>
                          {item.notes && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.notes}</div>}
                        </td>
                        <td>
                          <span style={{ fontSize: '12px', padding: '3px 9px', borderRadius: '999px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                            {item.category}
                          </span>
                        </td>
                        <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                          {item.package?.package_name || item.course?.course_name || item.course?.name || '—'}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(item.default_unit_cost)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {isLow ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '4px 10px',
                                borderRadius: '999px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                background: 'var(--danger)',
                                color: '#ffffff',
                              }}
                            >
                              {isOut ? 'Out of Stock: 0' : `Low Stock: ${item.current_stock} ${item.unit}`}
                            </span>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                padding: '4px 10px',
                                borderRadius: '999px',
                                fontSize: '12px',
                                fontWeight: 700,
                                background: 'var(--success-badge-bg)',
                                color: 'var(--success)',
                                border: '1px solid var(--success-badge-border)',
                              }}
                            >
                              {item.current_stock} {item.unit}
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{item.default_supplier || '—'}</td>
                        <td>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: '6px',
                              background: item.status === 'Active' ? 'var(--success-badge-bg)' : 'var(--bg-main)',
                              color: item.status === 'Active' ? 'var(--success)' : 'var(--text-muted)',
                            }}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="sticky-action-col sticky-action-col-compact">
                          <RowActionMenu
                            ariaLabel={`Actions for ${item.name}`}
                            items={[
                              {
                                key: 'restock',
                                label: 'Quick Restock (+In)',
                                icon: <App3DIcon name="upload" size={16} />,
                                variant: 'success',
                                hidden: !checkPermission('add'),
                                onClick: () => triggerQuickRestock(item),
                              },
                              {
                                key: 'adjust',
                                label: 'Adjust / Distribute',
                                icon: <App3DIcon name="filter" size={16} />,
                                hidden: !checkPermission('edit'),
                                onClick: () => setAdjustingItem(item),
                              },
                              {
                                key: 'ledger',
                                label: 'View Stock Ledger',
                                icon: <App3DIcon name="clock" size={16} />,
                                onClick: () => {
                                  setMovementItemFilter(String(item.id));
                                  setSubTab('movements');
                                },
                              },
                              {
                                key: 'edit',
                                label: 'Edit Item',
                                icon: <App3DIcon name="edit" size={16} />,
                                variant: 'primary',
                                hidden: !checkPermission('edit'),
                                onClick: () => {
                                  setEditingItem(item);
                                  setIsItemModalOpen(true);
                                },
                              },
                              {
                                key: 'delete',
                                label: 'Delete Item',
                                icon: <App3DIcon name="trash" size={16} />,
                                variant: 'danger',
                                dividerBefore: true,
                                hidden: !checkPermission('delete'),
                                onClick: () => setDeleteItemTarget(item),
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="sticky-table-footer" style={{ padding: '12px 18px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
              Showing {items.length} inventory item(s)
            </span>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: QUICK PURCHASE (BULK STOCK IN)                           */}
      {/* =================================================================== */}
      {subTab === 'purchase' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <form
            onSubmit={handleSubmitPurchase}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSubmitPurchase();
              }
            }}
            className="glass-panel"
            style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Fast Bulk / Single Purchase Entry
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Add Head Office or local vendor stock bills in seconds. Press Enter on Unit Cost to append another row, Ctrl+Enter to save.
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditingItem(null);
                  setIsItemModalOpen(true);
                }}
              >
                <Plus size={15} /> Quick Create Item
              </button>
            </div>

            <div className="responsive-grid-4" style={{ gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Purchase Date <span className="required-star">*</span></label>
                <input type="date" className="glass-input" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">Supplier / Source</label>
                <input type="text" className="glass-input" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} placeholder="CSC Head Office" />
              </div>
              <div className="form-group">
                <label className="form-label">Invoice / Challan No</label>
                <input type="text" className="glass-input" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="e.g. HO-INV-2026-41" />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Mode</label>
                <select className="glass-input" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                </select>
              </div>
            </div>

            {/* Purchase Items Builder */}
            <div className="table-responsive-wrapper" style={{ border: '1px solid var(--border-glass)', borderRadius: '12px', overflow: 'visible' }}>
              <table className="glass-table" style={{ minWidth: '720px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '46%' }}>Item (Book / Stationery / Diary / Hardware)</th>
                    <th style={{ width: '14%' }}>Qty</th>
                    <th style={{ width: '16%' }}>Unit Cost (₹)</th>
                    <th style={{ width: '16%', textAlign: 'right' }}>Line Total</th>
                    <th style={{ width: '8%', textAlign: 'center' }}>Row</th>
                  </tr>
                </thead>
                <tbody>
                  {draftRows.map((row, idx) => {
                    const qty = Math.max(0, parseInt(row.quantity || '0', 10) || 0);
                    const cost = Math.max(0, Number(row.unit_cost || 0));
                    const lineTotal = qty * cost;
                    return (
                      <tr key={row.rowKey}>
                        <td>
                          <SearchableSelect
                            options={itemSelectOptions}
                            value={row.pos_item_id}
                            onChange={(val) => updateDraftRow(row.rowKey, 'pos_item_id', val)}
                            placeholder="Search & pick inventory item..."
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            className="glass-input"
                            value={row.quantity}
                            onChange={(e) => updateDraftRow(row.rowKey, 'quantity', e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="glass-input"
                            value={row.unit_cost}
                            onChange={(e) => updateDraftRow(row.rowKey, 'unit_cost', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && idx === draftRows.length - 1) {
                                e.preventDefault();
                                addDraftRow();
                              }
                            }}
                          />
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(lineTotal)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => removeDraftRow(row.rowKey)}
                            disabled={draftRows.length <= 1}
                            title="Remove row"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="btn-secondary" onClick={addDraftRow}>
                  <Plus size={15} /> Add Row
                </button>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-primary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={syncPurchaseToExpense}
                    onChange={(e) => setSyncPurchaseToExpense(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                  />
                  <span>Sync total bill to Expenses Tracking (&quot;Inventory &amp; Books Purchase&quot;)</span>
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Total: {draftTotalQty} Units</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(draftTotalAmount)}
                  </div>
                </div>
                <button type="submit" className="btn-primary" disabled={isSubmittingPurchase || !checkPermission('add')}>
                  {isSubmittingPurchase ? <AppLoader variant="button" /> : <Save size={16} />}
                  <span>Save Purchase Bill</span>
                  <kbd className="kbd-hint">Ctrl ↵</kbd>
                </button>
              </div>
            </div>
          </form>

          {/* Recent Purchases History */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Recent Purchases History
            </h3>
            <div className="table-responsive-wrapper">
              <table className="glass-table" style={{ minWidth: '760px' }}>
                <thead>
                  <tr>
                    <th></th>
                    <th>Purchase No</th>
                    <th>Date</th>
                    <th>Supplier</th>
                    <th>Invoice No</th>
                    <th style={{ textAlign: 'center' }}>Qty</th>
                    <th style={{ textAlign: 'right' }}>Total Amount</th>
                    <th>Expense Sync</th>
                  </tr>
                </thead>
                <tbody>
                  {purchasesLoading ? (
                    <TableSkeleton rows={4} columns={8} />
                  ) : purchases.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: 0 }}>
                        <EmptyState icon="upload" title="No Purchases Recorded" description="Submit a purchase entry above to add stock and track supplier bills." />
                      </td>
                    </tr>
                  ) : (
                    purchases.map((pur) => {
                      const isExpanded = expandedPurchaseId === pur.id;
                      return (
                        <React.Fragment key={pur.id}>
                          <tr
                            onClick={() => setExpandedPurchaseId(isExpanded ? null : pur.id)}
                            style={{ cursor: 'pointer', borderBottom: '1px solid var(--border-glass)' }}
                          >
                            <td>{isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</td>
                            <td style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'monospace' }}>{pur.purchase_no}</td>
                            <td>{pur.purchase_date?.split('T')[0]}</td>
                            <td style={{ fontWeight: 600 }}>{pur.supplier_name}</td>
                            <td>{pur.invoice_no || '—'}</td>
                            <td style={{ textAlign: 'center', fontWeight: 700 }}>{pur.total_quantity}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(pur.total_amount)}</td>
                            <td>
                              {pur.expense_id ? (
                                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--success)', background: 'var(--success-badge-bg)', padding: '2px 8px', borderRadius: '999px' }}>
                                  Expense #{pur.expense_id}
                                </span>
                              ) : (
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Not synced</span>
                              )}
                            </td>
                          </tr>
                          {isExpanded && pur.items && (
                            <tr>
                              <td colSpan={8} style={{ background: 'var(--bg-main)', padding: '12px 24px' }}>
                                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>LINE ITEMS BREAKDOWN</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                  {pur.items.map((pi) => (
                                    <div
                                      key={pi.id}
                                      style={{
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        background: 'var(--bg-card)',
                                        border: '1px solid var(--border-glass)',
                                        fontSize: '12.5px',
                                      }}
                                    >
                                      <strong>{pi.item?.name || `Item #${pi.pos_item_id}`}</strong> • {pi.quantity} × {formatCurrency(pi.unit_cost)} ={' '}
                                      <strong style={{ color: 'var(--primary)' }}>{formatCurrency(pi.line_total || 0)}</strong>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 3: STUDENT BOOK ISSUES (ENROLLED + FULL FEES PAID ONLY)     */}
      {/* =================================================================== */}
      {subTab === 'book_issues' && (
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div className="quick-pill-group">
              <button
                type="button"
                className={`quick-pill ${bookSubView === 'queue' ? 'active' : ''}`}
                onClick={() => setBookSubView('queue')}
              >
                Ready to Issue Queue ({eligibleStudents.length})
              </button>
              <button
                type="button"
                className={`quick-pill ${bookSubView === 'history' ? 'active' : ''}`}
                onClick={() => setBookSubView('history')}
              >
                Issued Books History
              </button>
            </div>

            {bookSubView === 'queue' ? (
              <div style={{ position: 'relative', minWidth: '250px', flex: '0 1 320px' }}>
                <App3DIcon name="search" size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  className="glass-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Search eligible full-paid students..."
                  value={bookQueueSearch}
                  onChange={(e) => setBookQueueSearch(e.target.value)}
                />
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <select className="glass-input" style={{ width: '140px' }} value={bookHistoryStatus} onChange={(e) => setBookHistoryStatus(e.target.value)}>
                  <option value="All">All Status</option>
                  <option value="Issued">Issued</option>
                  <option value="Returned">Returned</option>
                </select>
                <input
                  type="text"
                  className="glass-input"
                  style={{ width: '240px' }}
                  placeholder="Search student or book..."
                  value={bookHistorySearch}
                  onChange={(e) => setBookHistorySearch(e.target.value)}
                />
              </div>
            )}
          </div>

          {bookSubView === 'queue' ? (
            <div className="table-responsive-wrapper">
              <table className="glass-table" style={{ minWidth: '820px' }}>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Enroll No</th>
                    <th>Package</th>
                    <th>Fee Status</th>
                    <th>Auto-Suggested Book</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {eligibleLoading ? (
                    <TableSkeleton rows={5} columns={6} />
                  ) : eligibleStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: 0 }}>
                        <EmptyState
                          icon="books"
                          title="All Eligible Students Issued"
                          description="Only enrolled students with 100% completed fees and status 'Not Issued' appear here."
                        />
                      </td>
                    </tr>
                  ) : (
                    eligibleStudents.map((stu) => {
                      const suggested = stu.suggested_item;
                      const stockLow = suggested ? suggested.current_stock <= suggested.low_stock_threshold : false;
                      return (
                        <tr key={stu.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                              {stu.first_name} {stu.last_name}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{stu.mobile || '—'}</div>
                          </td>
                          <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{stu.enrollment_no || stu.student_code || '—'}</td>
                          <td>{stu.package?.package_name || '—'}</td>
                          <td>
                            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 9px', borderRadius: '999px', background: 'var(--success-badge-bg)', color: 'var(--success)' }}>
                              Full Fees Paid
                            </span>
                          </td>
                          <td>
                            {suggested ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 600, fontSize: '13px' }}>{suggested.name}</span>
                                <span
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    padding: '2px 8px',
                                    borderRadius: '999px',
                                    background: stockLow ? 'var(--danger)' : 'var(--primary-muted)',
                                    color: stockLow ? '#ffffff' : 'var(--primary)',
                                  }}
                                >
                                  Stock: {suggested.current_stock}
                                </span>
                              </div>
                            ) : (
                              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Pick manually</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={!checkPermission('add') || oneClickIssuingId === stu.id}
                              onClick={() => handleOneClickIssueBook(stu)}
                              style={{ padding: '7px 14px', fontSize: '12.5px' }}
                            >
                              {oneClickIssuingId === stu.id ? <AppLoader variant="button" /> : <CheckCircle2 size={15} />}
                              <span>{suggested && suggested.current_stock > 0 ? 'Issue Book' : 'Select & Issue'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-responsive-wrapper">
              <table className="glass-table" style={{ minWidth: '820px' }}>
                <thead>
                  <tr>
                    <th>Issued Date</th>
                    <th>Student</th>
                    <th>Enroll No</th>
                    <th>Book Issued</th>
                    <th>Issued By</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bookHistoryLoading ? (
                    <TableSkeleton rows={5} columns={7} />
                  ) : bookIssues.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: 0 }}>
                        <EmptyState icon="books" title="No Book Issuance History" description="Issued student books will appear here." />
                      </td>
                    </tr>
                  ) : (
                    bookIssues.map((bi) => (
                      <tr key={bi.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                        <td>{bi.issued_date?.split('T')[0]}</td>
                        <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {bi.student ? `${bi.student.first_name} ${bi.student.last_name}` : `Student #${bi.student_id}`}
                        </td>
                        <td style={{ color: 'var(--primary)', fontWeight: 600 }}>
                          {bi.student?.enrollment_no || bi.student?.student_code || '—'}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{bi.item?.name || `Item #${bi.pos_item_id}`}</div>
                          {bi.remarks && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{bi.remarks}</div>}
                        </td>
                        <td>{bi.issuer?.name || 'System'}</td>
                        <td>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              background: bi.status === 'Issued' ? 'var(--success-badge-bg)' : 'var(--warning-badge-bg)',
                              color: bi.status === 'Issued' ? 'var(--success)' : 'var(--warning)',
                            }}
                          >
                            {bi.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {bi.status === 'Issued' && checkPermission('edit') && (
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => setReturnTargetIssue(bi)}
                              style={{ padding: '5px 11px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                            >
                              <RotateCcw size={13} /> Return / Undo
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 4: HARDWARE & SERVICE TRACKER                               */}
      {/* =================================================================== */}
      {subTab === 'services' && (
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div className="quick-pill-group">
              {['All', 'Sent Out', 'In Progress', 'Completed', 'Scrapped'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`quick-pill ${serviceStatusFilter === st ? 'active' : ''}`}
                  onClick={() => setServiceStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <select className="glass-input" style={{ width: '160px' }} value={serviceCatFilter} onChange={(e) => setServiceCatFilter(e.target.value)}>
                <option value="All">All Asset Types</option>
                {SERVICE_ASSET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="text"
                className="glass-input"
                style={{ width: '220px' }}
                placeholder="Search asset, code, vendor..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
              />
              {checkPermission('add') && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setEditingService(null);
                    setIsServiceModalOpen(true);
                  }}
                >
                  <App3DIcon name="plus" size={16} /> Send Item Out
                </button>
              )}
            </div>
          </div>

          <div className="table-responsive-wrapper">
            <table className="glass-table" style={{ minWidth: '900px' }}>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Asset &amp; Tag</th>
                  <th>Issue Description</th>
                  <th>Vendor</th>
                  <th>Dates</th>
                  <th style={{ textAlign: 'right' }}>Cost</th>
                  <th>Status</th>
                  <th className="sticky-action-col sticky-action-col-compact">Actions</th>
                </tr>
              </thead>
              <tbody>
                {servicesLoading ? (
                  <TableSkeleton rows={5} columns={8} />
                ) : services.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 0 }}>
                      <EmptyState
                        icon="gear"
                        title="No Hardware Service Tickets"
                        description="Track CPUs, monitors, UPS units, and printers sent out for repair."
                        actionLabel={checkPermission('add') ? 'Send Item Out' : undefined}
                        onAction={
                          checkPermission('add')
                            ? () => {
                                setEditingService(null);
                                setIsServiceModalOpen(true);
                              }
                            : undefined
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  services.map((srv) => {
                    const badge = getServiceBadge(srv.status);
                    return (
                      <tr
                        key={srv.id}
                        onClick={() => setTimelineService(srv)}
                        style={{ cursor: 'pointer', borderBottom: '1px solid var(--border-glass)' }}
                      >
                        <td style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'monospace' }}>{srv.service_code}</td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{srv.asset_name}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                            {srv.asset_category} {srv.asset_tag ? `• ${srv.asset_tag}` : ''}
                          </div>
                        </td>
                        <td style={{ maxWidth: '240px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>{srv.issue_description}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{srv.vendor_name}</div>
                          {srv.vendor_phone && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{srv.vendor_phone}</div>}
                        </td>
                        <td style={{ fontSize: '12px' }}>
                          <div>Out: {srv.sent_out_date?.split('T')[0]}</div>
                          <div style={{ color: 'var(--text-muted)' }}>
                            {srv.returned_date ? `In: ${srv.returned_date.split('T')[0]}` : `Due: ${srv.expected_return_date?.split('T')[0] || '—'}`}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrency(srv.service_cost)}
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              background: badge.bg,
                              border: `1px solid ${badge.border}`,
                              color: badge.color,
                            }}
                          >
                            {srv.status}
                          </span>
                        </td>
                        <td className="sticky-action-col sticky-action-col-compact" onClick={(e) => e.stopPropagation()}>
                          <RowActionMenu
                            ariaLabel={`Actions for ${srv.service_code}`}
                            items={[
                              {
                                key: 'timeline',
                                label: 'View History Timeline',
                                icon: <App3DIcon name="clock" size={16} />,
                                onClick: () => setTimelineService(srv),
                              },
                              {
                                key: 'update',
                                label: 'Update / Complete Service',
                                icon: <App3DIcon name="edit" size={16} />,
                                variant: 'primary',
                                hidden: !checkPermission('edit'),
                                onClick: () => {
                                  setEditingService(srv);
                                  setIsServiceModalOpen(true);
                                },
                              },
                              {
                                key: 'delete',
                                label: 'Delete Ticket',
                                icon: <App3DIcon name="trash" size={16} />,
                                variant: 'danger',
                                dividerBefore: true,
                                hidden: !checkPermission('delete'),
                                onClick: () => setDeleteServiceTarget(srv),
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 5: STOCK AUDIT LEDGER                                       */}
      {/* =================================================================== */}
      {subTab === 'movements' && (
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: '1 1 200px' }}>
              <label className="form-label">Filter Item</label>
              <select className="glass-input" value={movementItemFilter} onChange={(e) => setMovementItemFilter(e.target.value)}>
                <option value="">All Items</option>
                {allActiveItems.map((it) => (
                  <option key={it.id} value={String(it.id)}>{it.item_code} — {it.name}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: '1 1 180px' }}>
              <label className="form-label">Movement Type</label>
              <select className="glass-input" value={movementTypeFilter} onChange={(e) => setMovementTypeFilter(e.target.value)}>
                <option value="All">All Movements</option>
                <option value="PURCHASE_IN">PURCHASE_IN (+)</option>
                <option value="STUDENT_BOOK_ISSUE">STUDENT_BOOK_ISSUE (-)</option>
                <option value="STUDENT_BOOK_RETURN">STUDENT_BOOK_RETURN (+)</option>
                <option value="GENERAL_OUT">GENERAL_OUT (-)</option>
                <option value="ADJUSTMENT_IN">ADJUSTMENT_IN (+)</option>
                <option value="ADJUSTMENT_OUT">ADJUSTMENT_OUT (-)</option>
              </select>
            </div>
            <div style={{ flex: '0 1 150px' }}>
              <label className="form-label">From Date</label>
              <input type="date" className="glass-input" value={movementFromDate} onChange={(e) => setMovementFromDate(e.target.value)} />
            </div>
            <div style={{ flex: '0 1 150px' }}>
              <label className="form-label">To Date</label>
              <input type="date" className="glass-input" value={movementToDate} onChange={(e) => setMovementToDate(e.target.value)} />
            </div>
            <div style={{ flex: '1 1 200px' }}>
              <label className="form-label">Search Notes</label>
              <input type="text" className="glass-input" value={movementSearch} onChange={(e) => setMovementSearch(e.target.value)} placeholder="Search student/note..." />
            </div>
          </div>

          <div className="table-responsive-wrapper">
            <table className="glass-table" style={{ minWidth: '860px' }}>
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Item</th>
                  <th>Type</th>
                  <th style={{ textAlign: 'center' }}>Before → Change → After</th>
                  <th>Notes / Reference</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {movementsLoading ? (
                  <TableSkeleton rows={6} columns={6} />
                ) : movements.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 0 }}>
                      <EmptyState icon="clock" title="No Stock Movements" description="All purchases, student book issues, returns, and adjustments appear here." />
                    </td>
                  </tr>
                ) : (
                  movements.map((mv) => {
                    const isPositive = mv.quantity_change >= 0;
                    return (
                      <tr key={mv.id} style={{ borderBottom: '1px solid var(--border-glass)' }}>
                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {new Date(mv.created_at).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{mv.item?.name || `Item #${mv.pos_item_id}`}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{mv.item?.item_code}</div>
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              background: isPositive ? 'var(--success-badge-bg)' : 'var(--warning-badge-bg)',
                              color: isPositive ? 'var(--success)' : 'var(--warning)',
                            }}
                          >
                            {mv.movement_type}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{mv.stock_before}</span>
                          <span style={{ margin: '0 6px', color: isPositive ? 'var(--success)' : 'var(--danger)' }}>
                            ({isPositive ? `+${mv.quantity_change}` : mv.quantity_change})
                          </span>
                          <span style={{ color: 'var(--text-primary)' }}>→ {mv.stock_after}</span>
                        </td>
                        <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{mv.notes || '—'}</td>
                        <td style={{ fontSize: '12.5px' }}>{mv.creator?.name || 'System'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODALS */}
      <PosItemModal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        editingItem={editingItem}
        packages={packages}
        courses={courses}
        onSaved={() => {
          loadCatalog();
          loadSummaryAndAllItems();
        }}
        triggerToast={triggerToast}
      />

      <StockAdjustModal
        item={adjustingItem}
        onClose={() => setAdjustingItem(null)}
        onSaved={() => {
          loadCatalog();
          loadSummaryAndAllItems();
          if (subTab === 'movements') loadMovements();
        }}
        triggerToast={triggerToast}
      />

      <IssueBookModal
        isOpen={Boolean(issuingStudentTarget)}
        onClose={() => setIssuingStudentTarget(null)}
        student={issuingStudentTarget?.student || null}
        feeId={issuingStudentTarget?.feeId}
        suggestedItemId={issuingStudentTarget?.suggestedItemId}
        onIssued={() => {
          loadBookQueues();
          loadSummaryAndAllItems();
          loadCatalog();
        }}
        triggerToast={triggerToast}
      />

      <ServiceModal
        isOpen={isServiceModalOpen}
        onClose={() => setIsServiceModalOpen(false)}
        editingService={editingService}
        onSaved={() => {
          loadServices();
          loadSummaryAndAllItems();
        }}
        triggerToast={triggerToast}
      />

      <ServiceTimelineModal
        service={timelineService}
        onClose={() => setTimelineService(null)}
        onEditClick={(srv) => {
          setEditingService(srv);
          setIsServiceModalOpen(true);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteItemTarget)}
        title="Delete Inventory Item"
        message={deleteItemTarget ? `Delete "${deleteItemTarget.name}" (${deleteItemTarget.item_code})?` : ''}
        confirmLabel="Delete Item"
        variant="danger"
        isLoading={isDeletingItem}
        onConfirm={confirmDeleteItem}
        onCancel={() => {
          if (!isDeletingItem) setDeleteItemTarget(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(returnTargetIssue)}
        title="Return / Undo Book Issue"
        message={
          returnTargetIssue
            ? `Return "${returnTargetIssue.item?.name}" from ${returnTargetIssue.student?.first_name || 'Student'} and restore +${returnTargetIssue.quantity} unit(s) to stock?`
            : ''
        }
        confirmLabel="Confirm Return"
        variant="warning"
        isLoading={isReturningIssue}
        onConfirm={confirmReturnIssue}
        onCancel={() => {
          if (!isReturningIssue) setReturnTargetIssue(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteServiceTarget)}
        title="Delete Service Record"
        message={deleteServiceTarget ? `Delete service ticket ${deleteServiceTarget.service_code} (${deleteServiceTarget.asset_name})?` : ''}
        confirmLabel="Delete Ticket"
        variant="danger"
        isLoading={isDeletingService}
        onConfirm={confirmDeleteService}
        onCancel={() => {
          if (!isDeletingService) setDeleteServiceTarget(null);
        }}
      />
    </div>
  );
};

export default PosTab;
