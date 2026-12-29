<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\Fee;
use App\Models\PosBookIssue;
use App\Models\PosItem;
use App\Models\PosPurchase;
use App\Models\PosPurchaseItem;
use App\Models\PosServiceLog;
use App\Models\PosServiceRecord;
use App\Models\PosStockMovement;
use App\Models\Student;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class PosController extends Controller
{
    private function generateUniqueCode(string $table, string $column, string $prefix, int $pad = 4): string
    {
        $maxId = (int) (DB::table($table)->max('id') ?? 0);
        $seq = $maxId + 1;
        do {
            $code = $prefix . '-' . str_pad((string) $seq, $pad, '0', STR_PAD_LEFT);
            $exists = DB::table($table)->where($column, $code)->exists();
            $seq++;
        } while ($exists);

        return $code;
    }

    /**
     * Dashboard KPIs for POS Command Center.
     */
    public function summary()
    {
        $now = Carbon::now();
        $monthStart = $now->copy()->startOfMonth()->toDateString();

        $totalItems = PosItem::where('status', 'Active')->count();
        $totalStockUnits = (int) PosItem::where('status', 'Active')->sum('current_stock');
        $lowStockCount = PosItem::where('status', 'Active')
            ->whereColumn('current_stock', '<=', 'low_stock_threshold')
            ->count();
        $outOfStockCount = PosItem::where('status', 'Active')
            ->where('current_stock', '<=', 0)
            ->count();

        $pendingBookIssuesCount = Student::where(function ($q) {
            $q->whereNull('book_status')
              ->orWhereIn('book_status', ['Not Issued', 'Partial']);
        })
            ->whereHas('fees', function ($fq) {
                $fq->whereIn('payment_status', ['Paid', 'Completed'])
                   ->orWhere('pending_amount', '<=', 0);
            })
            ->count();

        $activeServicesCount = PosServiceRecord::whereIn('status', ['Sent Out', 'In Progress'])->count();
        $monthlyPurchaseSpend = (float) PosPurchase::where('purchase_date', '>=', $monthStart)->sum('total_amount');
        $monthlyServiceSpend = (float) PosServiceRecord::where('sent_out_date', '>=', $monthStart)->sum('service_cost');

        return response()->json([
            'success' => true,
            'summary' => [
                'total_items' => $totalItems,
                'total_stock_units' => $totalStockUnits,
                'low_stock_count' => $lowStockCount,
                'out_of_stock_count' => $outOfStockCount,
                'pending_book_issues_count' => $pendingBookIssuesCount,
                'active_services_count' => $activeServicesCount,
                'monthly_purchase_spend' => round($monthlyPurchaseSpend, 2),
                'monthly_service_spend' => round($monthlyServiceSpend, 2),
            ],
        ]);
    }

    /**
     * Lightweight low-stock feed for Header alert bell & Sidebar badge.
     * Accessible to users with `pos` or `dashboard` view permissions (and Super Admin).
     */
    public function lowStock(Request $request)
    {
        $user = $request->user();
        if ($user && $user->role?->role_name !== 'Super Admin') {
            $user->loadMissing('role.permissions');
            $canSee = $user->role?->permissions?->contains(function ($p) {
                return in_array($p->module_name, ['pos', 'dashboard'], true) && (bool) $p->can_view;
            });
            if (!$canSee) {
                return response()->json([
                    'success' => true,
                    'count' => 0,
                    'items' => [],
                ]);
            }
        }

        if (!Schema::hasTable('pos_items')) {
            return response()->json(['success' => true, 'count' => 0, 'items' => []]);
        }

        $items = PosItem::with([
            'package:id,package_name',
            'course.packages:id,package_name',
            'packages:id,package_name',
            'courses.packages:id,package_name',
        ])
            ->where('status', 'Active')
            ->whereColumn('current_stock', '<=', 'low_stock_threshold')
            ->orderBy('current_stock', 'asc')
            ->orderBy('name', 'asc')
            ->get();

        self::attachEffectivePackagesToItems($items);

        return response()->json([
            'success' => true,
            'count' => $items->count(),
            'items' => $items,
        ]);
    }

    /**
     * Compute deduplicated effective packages (direct + course-inherited via package_courses) on PosItem models.
     *
     * @param iterable<int, PosItem> $items
     */
    public static function attachEffectivePackagesToItems(iterable $items): void
    {
        $collection = \Illuminate\Database\Eloquent\Collection::make(collect($items)->filter()->values());
        if ($collection->isEmpty()) {
            return;
        }

        $collection->loadMissing([
            'package:id,package_name',
            'course.packages:id,package_name',
            'packages:id,package_name',
            'courses.packages:id,package_name',
        ]);

        foreach ($collection as $item) {
            $pkgMap = [];
            if ($item->package) {
                $pkgMap[(int) $item->package->id] = [
                    'id' => (int) $item->package->id,
                    'package_name' => $item->package->package_name,
                ];
            }
            foreach ($item->packages ?? [] as $pkg) {
                $pkgMap[(int) $pkg->id] = [
                    'id' => (int) $pkg->id,
                    'package_name' => $pkg->package_name,
                ];
            }
            if ($item->course && $item->course->packages) {
                foreach ($item->course->packages as $pkg) {
                    $pkgMap[(int) $pkg->id] = [
                        'id' => (int) $pkg->id,
                        'package_name' => $pkg->package_name,
                    ];
                }
            }
            foreach ($item->courses ?? [] as $crs) {
                foreach ($crs->packages ?? [] as $pkg) {
                    $pkgMap[(int) $pkg->id] = [
                        'id' => (int) $pkg->id,
                        'package_name' => $pkg->package_name,
                    ];
                }
            }

            $effective = array_values($pkgMap);
            usort($effective, fn ($a, $b) => strcmp((string) $a['package_name'], (string) $b['package_name']));
            $item->setAttribute('effective_packages', $effective);
            $item->setAttribute('effective_packages_count', count($effective));
        }
    }

    /**
     * List POS Inventory Items.
     */
    public function items(Request $request)
    {
        $query = PosItem::with([
            'package:id,package_name',
            'course:id,course_name',
            'packages:id,package_name',
            'courses:id,course_name',
        ]);

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('item_code', 'like', "%{$search}%")
                  ->orWhere('default_supplier', 'like', "%{$search}%")
                  ->orWhere('category', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category') && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }

        if ($request->boolean('low_stock_only')) {
            $query->whereColumn('current_stock', '<=', 'low_stock_threshold');
        }

        if ($request->filled('package_id')) {
            $pkgFilterId = (int) $request->package_id;
            $query->where(function ($q) use ($pkgFilterId) {
                $q->where('package_id', $pkgFilterId)
                  ->orWhereHas('packages', function ($pq) use ($pkgFilterId) {
                      $pq->where('packages.id', $pkgFilterId);
                  });
            });
        }

        $query->orderByRaw('CASE WHEN current_stock <= low_stock_threshold THEN 0 ELSE 1 END ASC')
              ->orderByDesc('id');

        if ($request->boolean('all')) {
            $allItems = $query->get();
            self::attachEffectivePackagesToItems($allItems);
            return response()->json([
                'success' => true,
                'items' => $allItems,
            ]);
        }

        $perPage = min(max((int) $request->input('per_page', 50), 1), 500);
        $paginated = $query->paginate($perPage);
        self::attachEffectivePackagesToItems($paginated->getCollection());

        return response()->json([
            'success' => true,
            'items' => $paginated,
        ]);
    }

    /**
     * Create a new POS catalog item.
     */
    public function storeItem(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|max:100',
            'package_id' => 'nullable|integer|exists:packages,id',
            'course_id' => 'nullable|integer|exists:courses,id',
            'package_ids' => 'nullable|array',
            'package_ids.*' => 'integer|exists:packages,id',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'integer|exists:courses,id',
            'unit' => 'nullable|string|max:30',
            'default_unit_cost' => 'nullable|numeric|min:0',
            'current_stock' => 'nullable|integer|min:0',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'default_supplier' => 'nullable|string|max:255',
            'status' => 'nullable|string|in:Active,Inactive',
            'notes' => 'nullable|string',
        ]);

        $packageIds = $request->has('package_ids')
            ? array_values(array_unique(array_map('intval', $validated['package_ids'] ?? [])))
            : (!empty($validated['package_id']) ? [(int) $validated['package_id']] : []);

        $courseIds = $request->has('course_ids')
            ? array_values(array_unique(array_map('intval', $validated['course_ids'] ?? [])))
            : (!empty($validated['course_id']) ? [(int) $validated['course_id']] : []);

        $item = DB::transaction(function () use ($validated, $request, $packageIds, $courseIds) {
            $initialStock = (int) ($validated['current_stock'] ?? 0);

            $created = PosItem::create([
                'item_code' => $this->generateUniqueCode('pos_items', 'item_code', 'POS'),
                'name' => $validated['name'],
                'category' => $validated['category'],
                'package_id' => $packageIds[0] ?? null,
                'course_id' => $courseIds[0] ?? null,
                'unit' => $validated['unit'] ?? 'pcs',
                'default_unit_cost' => $validated['default_unit_cost'] ?? 0,
                'current_stock' => $initialStock,
                'low_stock_threshold' => $validated['low_stock_threshold'] ?? 10,
                'default_supplier' => $validated['default_supplier'] ?? 'CSC Head Office',
                'status' => $validated['status'] ?? 'Active',
                'notes' => $validated['notes'] ?? null,
            ]);

            $created->packages()->sync($packageIds);
            $created->courses()->sync($courseIds);

            if ($initialStock > 0) {
                PosStockMovement::create([
                    'pos_item_id' => $created->id,
                    'movement_type' => 'ADJUSTMENT_IN',
                    'quantity_change' => $initialStock,
                    'stock_before' => 0,
                    'stock_after' => $initialStock,
                    'reference_type' => 'opening_stock',
                    'reference_id' => $created->id,
                    'notes' => 'Opening stock on catalog creation',
                    'created_by' => $request->user()?->id,
                ]);
            }

            $created->load([
                'package:id,package_name',
                'course:id,course_name',
                'packages:id,package_name',
                'courses:id,course_name',
            ]);
            self::attachEffectivePackagesToItems([$created]);
            return $created;
        });

        return response()->json([
            'success' => true,
            'message' => 'Inventory item created successfully.',
            'item' => $item,
        ], 201);
    }

    /**
     * Update item metadata.
     */
    public function updateItem(Request $request, int $id)
    {
        $item = PosItem::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => 'required|string|max:100',
            'package_id' => 'nullable|integer|exists:packages,id',
            'course_id' => 'nullable|integer|exists:courses,id',
            'package_ids' => 'nullable|array',
            'package_ids.*' => 'integer|exists:packages,id',
            'course_ids' => 'nullable|array',
            'course_ids.*' => 'integer|exists:courses,id',
            'unit' => 'nullable|string|max:30',
            'default_unit_cost' => 'nullable|numeric|min:0',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'default_supplier' => 'nullable|string|max:255',
            'status' => 'nullable|string|in:Active,Inactive',
            'notes' => 'nullable|string',
        ]);

        $packageIds = $request->has('package_ids')
            ? array_values(array_unique(array_map('intval', $validated['package_ids'] ?? [])))
            : (!empty($validated['package_id']) ? [(int) $validated['package_id']] : $item->packages()->pluck('packages.id')->map(fn ($v) => (int) $v)->all());

        $courseIds = $request->has('course_ids')
            ? array_values(array_unique(array_map('intval', $validated['course_ids'] ?? [])))
            : (!empty($validated['course_id']) ? [(int) $validated['course_id']] : $item->courses()->pluck('courses.id')->map(fn ($v) => (int) $v)->all());

        DB::transaction(function () use ($item, $validated, $packageIds, $courseIds) {
            $item->update([
                'name' => $validated['name'],
                'category' => $validated['category'],
                'package_id' => $packageIds[0] ?? null,
                'course_id' => $courseIds[0] ?? null,
                'unit' => $validated['unit'] ?? $item->unit,
                'default_unit_cost' => $validated['default_unit_cost'] ?? $item->default_unit_cost,
                'low_stock_threshold' => $validated['low_stock_threshold'] ?? $item->low_stock_threshold,
                'default_supplier' => $validated['default_supplier'] ?? $item->default_supplier,
                'status' => $validated['status'] ?? $item->status,
                'notes' => $validated['notes'] ?? null,
            ]);

            $item->packages()->sync($packageIds);
            $item->courses()->sync($courseIds);
        });

        $freshItem = $item->fresh([
            'package:id,package_name',
            'course:id,course_name',
            'packages:id,package_name',
            'courses:id,course_name',
        ]);
        self::attachEffectivePackagesToItems([$freshItem]);

        return response()->json([
            'success' => true,
            'message' => 'Inventory item updated successfully.',
            'item' => $freshItem,
        ]);
    }

    /**
     * Safely delete an item only if it has no purchases or book issues.
     */
    public function destroyItem(int $id)
    {
        $item = PosItem::findOrFail($id);

        if ($item->purchaseItems()->exists() || $item->bookIssues()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete item with existing purchase or book issue history. Mark it Inactive instead.',
            ], 422);
        }

        $item->delete();

        return response()->json([
            'success' => true,
            'message' => 'Inventory item deleted.',
        ]);
    }

    /**
     * Manual stock adjustment or general non-student distribution (staff diaries, calendars, etc.).
     */
    public function adjustItem(Request $request, int $id)
    {
        $validated = $request->validate([
            'movement_type' => 'required|string|in:ADJUSTMENT_IN,ADJUSTMENT_OUT,GENERAL_OUT',
            'quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string|max:500',
        ]);

        $movement = DB::transaction(function () use ($id, $validated, $request) {
            $item = PosItem::lockForUpdate()->findOrFail($id);
            $qty = (int) $validated['quantity'];
            $isOut = in_array($validated['movement_type'], ['ADJUSTMENT_OUT', 'GENERAL_OUT'], true);

            if ($isOut && $item->current_stock < $qty) {
                throw ValidationException::withMessages([
                    'quantity' => ["Insufficient stock for {$item->name}. Available: {$item->current_stock}."],
                ]);
            }

            $before = (int) $item->current_stock;
            $change = $isOut ? -$qty : $qty;
            $after = $before + $change;

            $item->current_stock = $after;
            $item->save();

            return PosStockMovement::create([
                'pos_item_id' => $item->id,
                'movement_type' => $validated['movement_type'],
                'quantity_change' => $change,
                'stock_before' => $before,
                'stock_after' => $after,
                'reference_type' => 'manual_adjustment',
                'reference_id' => $item->id,
                'notes' => $validated['notes'] ?? ($validated['movement_type'] === 'GENERAL_OUT' ? 'General distribution' : 'Manual stock adjustment'),
                'created_by' => $request->user()?->id,
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Stock updated successfully.',
            'movement' => $movement->load(['item:id,item_code,name,current_stock,low_stock_threshold,unit']),
        ]);
    }

    /**
     * List purchase bills.
     */
    public function purchases(Request $request)
    {
        $query = PosPurchase::with(['items.item:id,item_code,name,category,unit', 'creator:id,name'])
            ->orderByDesc('purchase_date')
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('purchase_no', 'like', "%{$search}%")
                  ->orWhere('supplier_name', 'like', "%{$search}%")
                  ->orWhere('invoice_no', 'like', "%{$search}%");
            });
        }

        if ($request->filled('from_date') && $request->filled('to_date')) {
            $query->whereBetween('purchase_date', [$request->from_date, $request->to_date]);
        }

        $perPage = min(max((int) $request->input('per_page', 30), 1), 200);
        return response()->json([
            'success' => true,
            'purchases' => $query->paginate($perPage),
        ]);
    }

    public function showPurchase(int $id)
    {
        $purchase = PosPurchase::with(['items.item', 'creator:id,name', 'expense'])->findOrFail($id);
        return response()->json(['success' => true, 'purchase' => $purchase]);
    }

    /**
     * Fast bulk or single stock purchase entry (atomic stock increment + optional Expense sync).
     */
    public function storePurchase(Request $request)
    {
        $validated = $request->validate([
            'purchase_date' => 'required|date',
            'supplier_name' => 'nullable|string|max:255',
            'invoice_no' => 'nullable|string|max:120',
            'payment_mode' => 'nullable|string|max:50',
            'payment_status' => 'nullable|string|in:Paid,Pending',
            'notes' => 'nullable|string',
            'sync_to_expense' => 'nullable|boolean',
            'items' => 'required|array|min:1',
            'items.*.pos_item_id' => 'required|integer|exists:pos_items,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_cost' => 'required|numeric|min:0',
        ]);

        $purchase = DB::transaction(function () use ($validated, $request) {
            $purchaseNo = $this->generateUniqueCode('pos_purchases', 'purchase_no', 'PUR');
            $supplier = trim((string) ($validated['supplier_name'] ?? '')) ?: 'CSC Head Office';
            $paymentMode = $validated['payment_mode'] ?? 'Cash';
            $paymentStatus = $validated['payment_status'] ?? 'Paid';

            $purchaseRecord = PosPurchase::create([
                'purchase_no' => $purchaseNo,
                'purchase_date' => $validated['purchase_date'],
                'supplier_name' => $supplier,
                'invoice_no' => $validated['invoice_no'] ?? null,
                'payment_mode' => $paymentMode,
                'payment_status' => $paymentStatus,
                'total_amount' => 0,
                'total_quantity' => 0,
                'notes' => $validated['notes'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            $totalAmount = 0.0;
            $totalQty = 0;

            foreach ($validated['items'] as $row) {
                $item = PosItem::lockForUpdate()->findOrFail((int) $row['pos_item_id']);
                $qty = (int) $row['quantity'];
                $unitCost = round((float) $row['unit_cost'], 2);
                $lineTotal = round($qty * $unitCost, 2);

                $before = (int) $item->current_stock;
                $after = $before + $qty;

                $item->current_stock = $after;
                if ($unitCost > 0) {
                    $item->default_unit_cost = $unitCost;
                }
                $item->save();

                PosPurchaseItem::create([
                    'purchase_id' => $purchaseRecord->id,
                    'pos_item_id' => $item->id,
                    'quantity' => $qty,
                    'unit_cost' => $unitCost,
                    'line_total' => $lineTotal,
                ]);

                PosStockMovement::create([
                    'pos_item_id' => $item->id,
                    'movement_type' => 'PURCHASE_IN',
                    'quantity_change' => $qty,
                    'stock_before' => $before,
                    'stock_after' => $after,
                    'reference_type' => 'pos_purchase',
                    'reference_id' => $purchaseRecord->id,
                    'notes' => "Purchase {$purchaseNo} from {$supplier}",
                    'created_by' => $request->user()?->id,
                ]);

                $totalAmount += $lineTotal;
                $totalQty += $qty;
            }

            $expenseId = null;
            if ($request->boolean('sync_to_expense', true) && $totalAmount > 0) {
                $expense = Expense::create([
                    'category' => 'Inventory & Books Purchase',
                    'amount' => round($totalAmount, 2),
                    'expense_date' => $validated['purchase_date'],
                    'payment_method' => $paymentMode,
                    'reference_no' => $validated['invoice_no'] ?: $purchaseNo,
                    'description' => "POS Purchase {$purchaseNo} ({$totalQty} units) from {$supplier}",
                    'status' => $paymentStatus,
                ]);
                $expenseId = $expense->id;
            }

            $purchaseRecord->update([
                'total_amount' => round($totalAmount, 2),
                'total_quantity' => $totalQty,
                'expense_id' => $expenseId,
            ]);

            return $purchaseRecord->load(['items.item:id,item_code,name,category,unit', 'creator:id,name']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Purchase recorded and stock updated.',
            'purchase' => $purchase,
        ], 201);
    }

    /**
     * Filterable immutable stock audit ledger.
     */
    public function movements(Request $request)
    {
        $query = PosStockMovement::with(['item:id,item_code,name,category,unit', 'creator:id,name'])
            ->orderByDesc('id');

        if ($request->filled('pos_item_id')) {
            $query->where('pos_item_id', $request->pos_item_id);
        }

        if ($request->filled('movement_type') && $request->movement_type !== 'All') {
            $query->where('movement_type', $request->movement_type);
        }

        if ($request->filled('from_date') && $request->filled('to_date')) {
            $query->whereBetween('created_at', [
                Carbon::parse($request->from_date)->startOfDay(),
                Carbon::parse($request->to_date)->endOfDay(),
            ]);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('notes', 'like', "%{$search}%")
                  ->orWhereHas('item', function ($iq) use ($search) {
                      $iq->where('name', 'like', "%{$search}%")
                         ->orWhere('item_code', 'like', "%{$search}%");
                  });
            });
        }

        $perPage = min(max((int) $request->input('per_page', 50), 1), 250);
        return response()->json([
            'success' => true,
            'movements' => $query->paginate($perPage),
        ]);
    }

    /**
     * Batch-resolve required active Course Books for multiple package IDs (direct + via package_courses -> pos_item_course).
     * Eliminates N+1 queries on StudentController / FeeController listings.
     *
     * @param array<int|string|null> $packageIds
     * @return array<int, \Illuminate\Support\Collection<int, PosItem>>
     */
    public static function getPackageRequiredBooksMap(array $packageIds): array
    {
        $uniquePkgIds = array_values(array_unique(array_filter(array_map('intval', $packageIds), fn ($id) => $id > 0)));
        if (empty($uniquePkgIds)) {
            return [];
        }

        if (!Schema::hasTable('pos_items')) {
            return [];
        }

        $pkgCourseRows = Schema::hasTable('package_courses')
            ? DB::table('package_courses')->whereIn('package_id', $uniquePkgIds)->get(['package_id', 'course_id'])
            : collect();

        $pkgToCourses = [];
        $allCourseIds = [];
        foreach ($pkgCourseRows as $row) {
            $pId = (int) $row->package_id;
            $cId = (int) $row->course_id;
            $pkgToCourses[$pId][$cId] = $cId;
            $allCourseIds[$cId] = $cId;
        }
        $allCourseIds = array_values($allCourseIds);

        $pkgToItemIds = [];
        if (Schema::hasTable('pos_item_package')) {
            foreach (DB::table('pos_item_package')->whereIn('package_id', $uniquePkgIds)->get(['package_id', 'pos_item_id']) as $row) {
                $pkgToItemIds[(int) $row->package_id][(int) $row->pos_item_id] = (int) $row->pos_item_id;
            }
        }
        foreach (DB::table('pos_items')->whereIn('package_id', $uniquePkgIds)->get(['id', 'package_id']) as $row) {
            $pkgToItemIds[(int) $row->package_id][(int) $row->id] = (int) $row->id;
        }

        $courseToItemIds = [];
        if (!empty($allCourseIds)) {
            if (Schema::hasTable('pos_item_course')) {
                foreach (DB::table('pos_item_course')->whereIn('course_id', $allCourseIds)->get(['course_id', 'pos_item_id']) as $row) {
                    $courseToItemIds[(int) $row->course_id][(int) $row->pos_item_id] = (int) $row->pos_item_id;
                }
            }
            foreach (DB::table('pos_items')->whereIn('course_id', $allCourseIds)->get(['id', 'course_id']) as $row) {
                $courseToItemIds[(int) $row->course_id][(int) $row->id] = (int) $row->id;
            }
        }

        $allItemIds = [];
        $pkgResolvedItemIds = [];
        foreach ($uniquePkgIds as $pkgId) {
            $ids = $pkgToItemIds[$pkgId] ?? [];
            foreach ($pkgToCourses[$pkgId] ?? [] as $cId) {
                foreach ($courseToItemIds[$cId] ?? [] as $itemId) {
                    $ids[$itemId] = $itemId;
                }
            }
            $pkgResolvedItemIds[$pkgId] = array_values($ids);
            foreach ($ids as $itemId) {
                $allItemIds[$itemId] = $itemId;
            }
        }

        if (empty($allItemIds)) {
            return array_fill_keys($uniquePkgIds, collect());
        }

        $booksById = PosItem::whereIn('id', array_values($allItemIds))
            ->where('category', 'Course Book')
            ->where('status', 'Active')
            ->orderBy('name')
            ->get()
            ->keyBy('id');

        self::attachEffectivePackagesToItems($booksById->values());

        $result = [];
        foreach ($uniquePkgIds as $pkgId) {
            $items = collect();
            foreach ($pkgResolvedItemIds[$pkgId] ?? [] as $itemId) {
                if ($booksById->has($itemId)) {
                    $items->push($booksById->get($itemId));
                }
            }
            $result[$pkgId] = $items->sortBy('name')->values();
        }

        return $result;
    }

    /**
     * Resolve all active Course Books required for a single package.
     */
    public static function getPackageRequiredBooks(?int $packageId)
    {
        if (!$packageId) {
            return collect();
        }
        $map = self::getPackageRequiredBooksMap([$packageId]);
        return $map[$packageId] ?? collect();
    }

    /**
     * Build normalized book-issuance summary & attention flags for a student.
     */
    public static function buildStudentBookSummary(Student $student, ?\Illuminate\Support\Collection $preloadedRequiredBooks = null): array
    {
        $student->loadMissing(['bookIssues.item', 'fees']);
        $requiredBooks = $preloadedRequiredBooks ?? self::getPackageRequiredBooks($student->package_id);

        $activeIssues = $student->bookIssues->where('status', 'Issued');
        $issuedByItemId = $activeIssues->keyBy('pos_item_id');

        $requiredList = $requiredBooks->map(function (PosItem $book) use ($issuedByItemId) {
            $issue = $issuedByItemId->get($book->id);
            $issuedDate = null;
            if ($issue && $issue->issued_date) {
                $issuedDate = $issue->issued_date instanceof \Carbon\CarbonInterface
                    ? $issue->issued_date->format('Y-m-d')
                    : substr((string) $issue->issued_date, 0, 10);
            }

            return [
                'id' => (int) $book->id,
                'item_code' => $book->item_code,
                'name' => $book->name,
                'unit' => $book->unit,
                'current_stock' => (int) $book->current_stock,
                'low_stock_threshold' => (int) $book->low_stock_threshold,
                'is_low_stock' => (int) $book->current_stock <= (int) $book->low_stock_threshold,
                'effective_packages_count' => (int) ($book->getAttribute('effective_packages_count') ?? 0),
                'is_issued' => (bool) $issue,
                'issue_id' => $issue?->id ? (int) $issue->id : null,
                'issued_date' => $issuedDate,
            ];
        })->values()->all();

        $requiredCount = count($requiredList);
        if ($requiredCount > 0) {
            $issuedCount = collect($requiredList)->where('is_issued', true)->count();
            $pendingCount = max(0, $requiredCount - $issuedCount);
            $bookStatus = $pendingCount === 0
                ? 'Issued'
                : ($issuedCount > 0 ? 'Partial' : 'Not Issued');
        } else {
            $issuedCount = $activeIssues->count();
            $pendingCount = 0;
            $bookStatus = $issuedCount > 0 ? 'Issued' : 'Not Issued';
        }

        $latestFee = $student->fees->sortByDesc('id')->first();
        $isFullFeesPaid = $latestFee
            ? (in_array($latestFee->payment_status, ['Paid', 'Completed'], true) || (float) $latestFee->pending_amount <= 0)
            : false;

        $needsAttention = $isFullFeesPaid && $bookStatus !== 'Issued';

        return [
            'required_books' => $requiredList,
            'required_count' => $requiredCount,
            'issued_count' => $issuedCount,
            'pending_count' => $pendingCount,
            'book_status' => $bookStatus,
            'is_full_fees_paid' => $isFullFeesPaid,
            'needs_book_attention' => $needsAttention,
        ];
    }

    /**
     * Attach `book_summary` efficiently to a collection of students without N+1 queries.
     *
     * @param iterable<int, Student> $students
     */
    public static function attachBookSummariesToStudents(iterable $students): void
    {
        $collection = collect($students)->filter();
        if ($collection->isEmpty()) {
            return;
        }

        $packageIds = $collection->pluck('package_id')->filter()->unique()->values()->all();
        $booksByPkg = self::getPackageRequiredBooksMap($packageIds);

        foreach ($collection as $stu) {
            $pkgBooks = $stu->package_id ? ($booksByPkg[(int) $stu->package_id] ?? collect()) : collect();
            $stu->setAttribute('book_summary', self::buildStudentBookSummary($stu, $pkgBooks));
        }
    }

    /**
     * Recalculate and persist students.book_status based on package required books + active issues.
     */
    public static function recalculateStudentBookStatus(Student $student): array
    {
        $student->load(['bookIssues.item', 'fees']);
        $summary = self::buildStudentBookSummary($student);
        $hasAnyActiveIssue = $student->bookIssues->where('status', 'Issued')->isNotEmpty();

        $student->book_status = $summary['book_status'];
        $student->book_issued_at = $hasAnyActiveIssue ? ($student->book_issued_at ?? now()) : null;
        $student->save();

        return $summary;
    }

    /**
     * Reusable atomic single or multi-book issuance helper (must execute inside an active DB transaction).
     * Strictly enforces full fees payment completion before issuing any book.
     *
     * @param array<int> $posItemIds
     * @return \Illuminate\Support\Collection<int, PosBookIssue>
     */
    public static function performStudentBookIssuesBatch(
        int $studentId,
        array $posItemIds,
        ?int $feeId = null,
        int $quantity = 1,
        ?string $issuedDate = null,
        ?string $remarks = null,
        ?int $issuedBy = null,
        bool $skipDuplicates = false
    ) {
        $student = Student::lockForUpdate()->findOrFail($studentId);

        $fee = $feeId
            ? Fee::where('student_id', $studentId)->find($feeId)
            : Fee::where('student_id', $studentId)->orderByDesc('id')->first();

        if (!$fee) {
            throw ValidationException::withMessages([
                'fee_id' => ['No fee ledger found for this student. Book can only be issued after full fees payment is completed.'],
            ]);
        }

        $isPaid = in_array($fee->payment_status, ['Paid', 'Completed'], true) || (float) $fee->pending_amount <= 0;
        if (!$isPaid) {
            throw ValidationException::withMessages([
                'fee_id' => ['Book can only be issued after full fees payment is completed.'],
            ]);
        }

        $cleanIds = array_values(array_unique(array_filter(array_map('intval', $posItemIds), fn ($id) => $id > 0)));
        if (empty($cleanIds)) {
            throw ValidationException::withMessages([
                'pos_item_ids' => ['Please select at least one book to issue.'],
            ]);
        }

        $alreadyIssuedIds = PosBookIssue::where('student_id', $student->id)
            ->where('status', 'Issued')
            ->whereIn('pos_item_id', $cleanIds)
            ->pluck('pos_item_id')
            ->map(fn ($v) => (int) $v)
            ->all();

        if (!empty($alreadyIssuedIds) && !$skipDuplicates) {
            $dupNames = PosItem::whereIn('id', $alreadyIssuedIds)->pluck('name')->implode(', ');
            throw ValidationException::withMessages([
                'pos_item_id' => ["Already actively issued to this student: {$dupNames}."],
            ]);
        }

        $idsToIssue = array_values(array_diff($cleanIds, $alreadyIssuedIds));
        if (empty($idsToIssue)) {
            throw ValidationException::withMessages([
                'pos_item_id' => ['All selected books are already actively issued to this student.'],
            ]);
        }

        $issueDate = $issuedDate ?: Carbon::today()->toDateString();
        $stuRef = trim(($student->first_name ?? '') . ' ' . ($student->last_name ?? '')) . ' (' . ($student->enrollment_no ?: $student->student_code) . ')';
        $createdIssues = new \Illuminate\Database\Eloquent\Collection();

        foreach ($idsToIssue as $posItemId) {
            $item = PosItem::lockForUpdate()->findOrFail($posItemId);
            if ((int) $item->current_stock < $quantity) {
                throw ValidationException::withMessages([
                    'pos_item_id' => ["Insufficient stock for selected book ({$item->name}). Available: {$item->current_stock}."],
                ]);
            }

            $before = (int) $item->current_stock;
            $after = $before - $quantity;
            $item->current_stock = $after;
            $item->save();

            $bookIssue = PosBookIssue::create([
                'student_id' => $student->id,
                'fee_id' => $fee->id,
                'pos_item_id' => $item->id,
                'quantity' => $quantity,
                'issued_date' => $issueDate,
                'status' => 'Issued',
                'remarks' => $remarks,
                'issued_by' => $issuedBy,
            ]);

            PosStockMovement::create([
                'pos_item_id' => $item->id,
                'movement_type' => 'STUDENT_BOOK_ISSUE',
                'quantity_change' => -$quantity,
                'stock_before' => $before,
                'stock_after' => $after,
                'reference_type' => 'pos_book_issue',
                'reference_id' => $bookIssue->id,
                'notes' => "Book issued to {$stuRef}" . ($remarks ? " — {$remarks}" : ''),
                'created_by' => $issuedBy,
            ]);

            $createdIssues->push($bookIssue);
        }

        self::recalculateStudentBookStatus($student);

        return $createdIssues;
    }

    /**
     * Backward-compatible single-book issuance wrapper.
     */
    public static function performStudentBookIssue(
        int $studentId,
        int $posItemId,
        ?int $feeId = null,
        int $quantity = 1,
        ?string $issuedDate = null,
        ?string $remarks = null,
        ?int $issuedBy = null
    ): PosBookIssue {
        return self::performStudentBookIssuesBatch(
            studentId: $studentId,
            posItemIds: [$posItemId],
            feeId: $feeId,
            quantity: $quantity,
            issuedDate: $issuedDate,
            remarks: $remarks,
            issuedBy: $issuedBy,
            skipDuplicates: false
        )->first();
    }

    /**
     * Per-student book checklist & status endpoint (accessible to pos, fees, or students viewers).
     */
    public function studentBooks(Request $request, int $studentId)
    {
        $user = $request->user();
        if ($user && $user->role?->role_name !== 'Super Admin') {
            $user->loadMissing('role.permissions');
            $canSee = $user->role?->permissions?->contains(function ($p) {
                return in_array($p->module_name, ['pos', 'fees', 'students'], true) && (bool) $p->can_view;
            });
            if (!$canSee) {
                return response()->json([
                    'success' => false,
                    'message' => 'You do not have permission to view student books.',
                ], 403);
            }
        }

        $student = Student::with([
            'package:id,package_name',
            'fees' => function ($fq) {
                $fq->orderByDesc('id');
            },
            'bookIssues.item',
        ])->findOrFail($studentId);

        $summary = self::buildStudentBookSummary($student);
        $requiredIds = collect($summary['required_books'])->pluck('id')->all();

        $extraIssuedBooks = $student->bookIssues
            ->where('status', 'Issued')
            ->filter(fn ($bi) => !in_array((int) $bi->pos_item_id, $requiredIds, true))
            ->map(function ($bi) {
                $issuedDate = null;
                if ($bi->issued_date) {
                    $issuedDate = $bi->issued_date instanceof \Carbon\CarbonInterface
                        ? $bi->issued_date->format('Y-m-d')
                        : substr((string) $bi->issued_date, 0, 10);
                }
                return [
                    'issue_id' => (int) $bi->id,
                    'id' => (int) $bi->pos_item_id,
                    'item_code' => $bi->item?->item_code,
                    'name' => $bi->item?->name ?: ('Item #' . $bi->pos_item_id),
                    'category' => $bi->item?->category,
                    'issued_date' => $issuedDate,
                    'remarks' => $bi->remarks,
                ];
            })
            ->values()
            ->all();

        $allActiveBooks = PosItem::where('status', 'Active')
            ->orderByRaw("CASE WHEN category = 'Course Book' THEN 0 ELSE 1 END ASC")
            ->orderBy('name')
            ->get(['id', 'item_code', 'name', 'category', 'unit', 'current_stock', 'low_stock_threshold']);

        return response()->json([
            'success' => true,
            'student' => [
                'id' => (int) $student->id,
                'name' => trim(($student->first_name ?? '') . ' ' . ($student->last_name ?? '')),
                'enrollment_no' => $student->enrollment_no ?: $student->student_code,
                'package_id' => $student->package_id ? (int) $student->package_id : null,
                'package_name' => $student->package?->package_name,
            ],
            'required_books' => $summary['required_books'],
            'extra_issued_books' => $extraIssuedBooks,
            'required_count' => $summary['required_count'],
            'issued_count' => $summary['issued_count'],
            'pending_count' => $summary['pending_count'],
            'book_status' => $summary['book_status'],
            'is_full_fees_paid' => $summary['is_full_fees_paid'],
            'needs_book_attention' => $summary['needs_book_attention'],
            'all_active_books' => $allActiveBooks,
        ]);
    }

    /**
     * List student book issuance history.
     */
    public function bookIssues(Request $request)
    {
        $query = PosBookIssue::with([
            'student:id,first_name,last_name,student_code,enrollment_no,mobile,package_id,book_status',
            'item:id,item_code,name,category,current_stock,low_stock_threshold',
            'issuer:id,name',
        ])->orderByDesc('id');

        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->whereHas('student', function ($sq) use ($search) {
                    $sq->where('first_name', 'like', "%{$search}%")
                       ->orWhere('last_name', 'like', "%{$search}%")
                       ->orWhere('enrollment_no', 'like', "%{$search}%")
                       ->orWhere('student_code', 'like', "%{$search}%")
                       ->orWhere('mobile', 'like', "%{$search}%");
                })->orWhereHas('item', function ($iq) use ($search) {
                    $iq->where('name', 'like', "%{$search}%")
                       ->orWhere('item_code', 'like', "%{$search}%");
                });
            });
        }

        $perPage = min(max((int) $request->input('per_page', 50), 1), 250);
        return response()->json([
            'success' => true,
            'book_issues' => $query->paginate($perPage),
        ]);
    }

    /**
     * Full-fees-paid enrolled students awaiting one or more package books (Not Issued or Partial).
     */
    public function eligibleStudents(Request $request)
    {
        $query = Student::with([
            'package:id,package_name',
            'fees' => function ($fq) {
                $fq->orderByDesc('id');
            },
            'bookIssues.item',
        ])
            ->where(function ($q) {
                $q->whereNull('book_status')
                  ->orWhereIn('book_status', ['Not Issued', 'Partial']);
            })
            ->whereHas('fees', function ($fq) {
                $fq->whereIn('payment_status', ['Paid', 'Completed'])
                   ->orWhere('pending_amount', '<=', 0);
            })
            ->orderByDesc('id');

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('enrollment_no', 'like', "%{$search}%")
                  ->orWhere('student_code', 'like', "%{$search}%")
                  ->orWhere('mobile', 'like', "%{$search}%");
            });
        }

        $students = $query->limit(200)->get();
        self::attachBookSummariesToStudents($students);

        $enriched = $students->map(function ($stu) {
            $arr = $stu->toArray();
            $summary = $stu->getAttribute('book_summary') ?? [];
            $unissuedReq = collect($summary['required_books'] ?? [])->first(fn ($b) => empty($b['is_issued']));
            $arr['suggested_item'] = $unissuedReq ?: null;
            return $arr;
        });

        return response()->json([
            'success' => true,
            'students' => $enriched,
        ]);
    }

    /**
     * Issue one or multiple books to an enrolled full-fees-paid student.
     */
    public function issueBook(Request $request)
    {
        $validated = $request->validate([
            'student_id' => 'required|integer|exists:students,id',
            'pos_item_id' => 'nullable|integer|exists:pos_items,id',
            'pos_item_ids' => 'nullable|array|min:1',
            'pos_item_ids.*' => 'integer|exists:pos_items,id',
            'fee_id' => 'nullable|integer|exists:fees,id',
            'quantity' => 'nullable|integer|min:1',
            'issued_date' => 'nullable|date',
            'remarks' => 'nullable|string|max:500',
        ]);

        $itemIds = $validated['pos_item_ids'] ?? [];
        if (!empty($validated['pos_item_id'])) {
            $itemIds[] = (int) $validated['pos_item_id'];
        }
        $itemIds = array_values(array_unique(array_filter(array_map('intval', $itemIds), fn ($id) => $id > 0)));
        if (empty($itemIds)) {
            throw ValidationException::withMessages([
                'pos_item_ids' => ['Please select at least one book to issue.'],
            ]);
        }

        $issues = DB::transaction(function () use ($validated, $request, $itemIds) {
            return self::performStudentBookIssuesBatch(
                studentId: (int) $validated['student_id'],
                posItemIds: $itemIds,
                feeId: $validated['fee_id'] ?? null,
                quantity: (int) ($validated['quantity'] ?? 1),
                issuedDate: $validated['issued_date'] ?? null,
                remarks: $validated['remarks'] ?? null,
                issuedBy: $request->user()?->id,
                skipDuplicates: !empty($validated['pos_item_ids'])
            );
        });

        $issues->load(['student', 'item', 'issuer:id,name']);
        $student = Student::with(['bookIssues.item', 'fees'])->find((int) $validated['student_id']);
        $summary = $student ? self::buildStudentBookSummary($student) : null;
        $count = $issues->count();

        return response()->json([
            'success' => true,
            'message' => $count > 1
                ? "{$count} books issued and inventory stock deducted successfully."
                : 'Book issued and inventory stock deducted successfully.',
            'book_issue' => $issues->first(),
            'book_issues' => $issues,
            'book_summary' => $summary,
        ], 201);
    }

    /**
     * Return / undo an issued student book and restore stock.
     */
    public function returnBookIssue(int $id, Request $request)
    {
        $validated = $request->validate([
            'remarks' => 'nullable|string|max:500',
        ]);

        $issue = DB::transaction(function () use ($id, $validated, $request) {
            $bookIssue = PosBookIssue::lockForUpdate()->findOrFail($id);
            if ($bookIssue->status === 'Returned') {
                throw ValidationException::withMessages([
                    'status' => ['This book issue has already been returned.'],
                ]);
            }

            $item = PosItem::lockForUpdate()->findOrFail($bookIssue->pos_item_id);
            $before = (int) $item->current_stock;
            $after = $before + (int) $bookIssue->quantity;
            $item->current_stock = $after;
            $item->save();

            $bookIssue->status = 'Returned';
            $bookIssue->returned_at = now();
            if (!empty($validated['remarks'])) {
                $bookIssue->remarks = trim(($bookIssue->remarks ? $bookIssue->remarks . ' | ' : '') . 'Return: ' . $validated['remarks']);
            }
            $bookIssue->save();

            $student = Student::lockForUpdate()->find($bookIssue->student_id);
            $stuLabel = $student
                ? trim(($student->first_name ?? '') . ' ' . ($student->last_name ?? '')) . ' (' . ($student->enrollment_no ?: $student->student_code) . ')'
                : ('Student #' . $bookIssue->student_id);

            PosStockMovement::create([
                'pos_item_id' => $item->id,
                'movement_type' => 'STUDENT_BOOK_RETURN',
                'quantity_change' => (int) $bookIssue->quantity,
                'stock_before' => $before,
                'stock_after' => $after,
                'reference_type' => 'pos_book_issue',
                'reference_id' => $bookIssue->id,
                'notes' => "Book returned from {$stuLabel}",
                'created_by' => $request->user()?->id,
            ]);

            if ($student) {
                self::recalculateStudentBookStatus($student);
            }

            return $bookIssue->load(['student', 'item', 'issuer:id,name']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Book returned and stock restored.',
            'book_issue' => $issue,
        ]);
    }

    /**
     * List hardware outward & maintenance service records.
     */
    public function services(Request $request)
    {
        $query = PosServiceRecord::with(['logs.logger:id,name', 'handler:id,name', 'expense'])
            ->orderByDesc('sent_out_date')
            ->orderByDesc('id');

        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }

        if ($request->filled('asset_category') && $request->asset_category !== 'All') {
            $query->where('asset_category', $request->asset_category);
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('service_code', 'like', "%{$search}%")
                  ->orWhere('asset_name', 'like', "%{$search}%")
                  ->orWhere('asset_tag', 'like', "%{$search}%")
                  ->orWhere('vendor_name', 'like', "%{$search}%")
                  ->orWhere('issue_description', 'like', "%{$search}%");
            });
        }

        $perPage = min(max((int) $request->input('per_page', 50), 1), 250);
        return response()->json([
            'success' => true,
            'services' => $query->paginate($perPage),
        ]);
    }

    /**
     * Create a new hardware outward/service ticket + initial log timeline row.
     */
    public function storeService(Request $request)
    {
        $validated = $request->validate([
            'asset_name' => 'required|string|max:255',
            'asset_category' => 'required|string|max:100',
            'asset_tag' => 'nullable|string|max:100',
            'issue_description' => 'required|string',
            'vendor_name' => 'required|string|max:255',
            'vendor_phone' => 'nullable|string|max:50',
            'sent_out_date' => 'required|date',
            'expected_return_date' => 'nullable|date',
            'status' => 'nullable|string|in:Sent Out,In Progress,Completed,Scrapped',
            'service_cost' => 'nullable|numeric|min:0',
            'payment_status' => 'nullable|string|in:Pending,Paid',
            'work_done_notes' => 'nullable|string',
            'sync_to_expense' => 'nullable|boolean',
        ]);

        $record = DB::transaction(function () use ($validated, $request) {
            $code = $this->generateUniqueCode('pos_service_records', 'service_code', 'SRV');
            $status = $validated['status'] ?? 'Sent Out';
            $cost = round((float) ($validated['service_cost'] ?? 0), 2);
            $paymentStatus = $validated['payment_status'] ?? 'Pending';

            $expenseId = null;
            if ($request->boolean('sync_to_expense') && $cost > 0) {
                $expense = Expense::create([
                    'category' => 'Hardware & Service Maintenance',
                    'amount' => $cost,
                    'expense_date' => $validated['sent_out_date'],
                    'payment_method' => 'Cash',
                    'reference_no' => $code,
                    'description' => "Service {$code}: {$validated['asset_name']} ({$validated['vendor_name']})",
                    'status' => $paymentStatus,
                ]);
                $expenseId = $expense->id;
            }

            $srv = PosServiceRecord::create([
                'service_code' => $code,
                'asset_name' => $validated['asset_name'],
                'asset_category' => $validated['asset_category'],
                'asset_tag' => $validated['asset_tag'] ?? null,
                'issue_description' => $validated['issue_description'],
                'vendor_name' => $validated['vendor_name'],
                'vendor_phone' => $validated['vendor_phone'] ?? null,
                'sent_out_date' => $validated['sent_out_date'],
                'expected_return_date' => $validated['expected_return_date'] ?? null,
                'returned_date' => $status === 'Completed' ? ($validated['sent_out_date']) : null,
                'status' => $status,
                'service_cost' => $cost,
                'payment_status' => $paymentStatus,
                'work_done_notes' => $validated['work_done_notes'] ?? null,
                'expense_id' => $expenseId,
                'handled_by' => $request->user()?->id,
            ]);

            PosServiceLog::create([
                'service_record_id' => $srv->id,
                'status' => $status,
                'remarks' => "Sent to {$validated['vendor_name']}: {$validated['issue_description']}",
                'cost_delta' => $cost > 0 ? $cost : null,
                'logged_by' => $request->user()?->id,
            ]);

            return $srv->load(['logs.logger:id,name', 'handler:id,name']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Hardware outward service record created.',
            'service' => $record,
        ], 201);
    }

    /**
     * Update service status/cost/work done and record maintenance timeline log.
     */
    public function updateServiceStatus(Request $request, int $id)
    {
        $validated = $request->validate([
            'status' => 'required|string|in:Sent Out,In Progress,Completed,Scrapped',
            'returned_date' => 'nullable|date',
            'service_cost' => 'nullable|numeric|min:0',
            'payment_status' => 'nullable|string|in:Pending,Paid',
            'work_done_notes' => 'nullable|string',
            'remarks' => 'nullable|string',
            'sync_to_expense' => 'nullable|boolean',
        ]);

        $record = DB::transaction(function () use ($id, $validated, $request) {
            $srv = PosServiceRecord::lockForUpdate()->findOrFail($id);
            $oldCost = (float) $srv->service_cost;
            $newCost = array_key_exists('service_cost', $validated) && $validated['service_cost'] !== null
                ? round((float) $validated['service_cost'], 2)
                : $oldCost;
            $costDelta = round($newCost - $oldCost, 2);
            $newStatus = $validated['status'];
            $newPaymentStatus = $validated['payment_status'] ?? $srv->payment_status;
            $returnedDate = $validated['returned_date']
                ?? ($newStatus === 'Completed' && !$srv->returned_date ? Carbon::today()->toDateString() : $srv->returned_date);

            $expenseId = $srv->expense_id;
            if ($request->boolean('sync_to_expense') && $newCost > 0) {
                if ($expenseId && ($existingExpense = Expense::find($expenseId))) {
                    $existingExpense->update([
                        'amount' => $newCost,
                        'expense_date' => $returnedDate ?: $srv->sent_out_date,
                        'status' => $newPaymentStatus,
                        'description' => "Service {$srv->service_code}: {$srv->asset_name} ({$srv->vendor_name})" . (!empty($validated['work_done_notes']) ? " — {$validated['work_done_notes']}" : ''),
                    ]);
                } else {
                    $expense = Expense::create([
                        'category' => 'Hardware & Service Maintenance',
                        'amount' => $newCost,
                        'expense_date' => $returnedDate ?: Carbon::today()->toDateString(),
                        'payment_method' => 'Cash',
                        'reference_no' => $srv->service_code,
                        'description' => "Service {$srv->service_code}: {$srv->asset_name} ({$srv->vendor_name})" . (!empty($validated['work_done_notes']) ? " — {$validated['work_done_notes']}" : ''),
                        'status' => $newPaymentStatus,
                    ]);
                    $expenseId = $expense->id;
                }
            }

            $srv->update([
                'status' => $newStatus,
                'returned_date' => $returnedDate,
                'service_cost' => $newCost,
                'payment_status' => $newPaymentStatus,
                'work_done_notes' => array_key_exists('work_done_notes', $validated)
                    ? $validated['work_done_notes']
                    : $srv->work_done_notes,
                'expense_id' => $expenseId,
            ]);

            $logText = trim((string) ($validated['remarks'] ?? ''));
            if ($logText === '') {
                $logText = trim((string) ($validated['work_done_notes'] ?? ''));
            }
            if ($logText === '') {
                $logText = "Status updated to {$newStatus}";
            }

            PosServiceLog::create([
                'service_record_id' => $srv->id,
                'status' => $newStatus,
                'remarks' => $logText,
                'cost_delta' => $costDelta != 0.0 ? $costDelta : null,
                'logged_by' => $request->user()?->id,
            ]);

            return $srv->fresh(['logs.logger:id,name', 'handler:id,name', 'expense']);
        });

        return response()->json([
            'success' => true,
            'message' => 'Service record updated.',
            'service' => $record,
        ]);
    }

    public function updateService(Request $request, int $id)
    {
        return $this->updateServiceStatus($request, $id);
    }

    public function destroyService(int $id)
    {
        $srv = PosServiceRecord::findOrFail($id);
        $srv->delete();

        return response()->json([
            'success' => true,
            'message' => 'Service record deleted.',
        ]);
    }
}
