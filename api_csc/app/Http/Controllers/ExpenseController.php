<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Expense;
use Illuminate\Support\Facades\DB;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $query = Expense::query();
        
        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }
        if ($request->has('from_date') && $request->has('to_date')) {
            $query->whereBetween('expense_date', [$request->from_date, $request->to_date]);
        }
        
        // Sorting
        $sortField = $request->input('sort_by', 'expense_date');
        $sortOrder = $request->input('sort_order', 'desc');
        $query->orderBy($sortField, $sortOrder);

        $limit = $request->input('limit', 100);
        return response()->json($query->paginate($limit));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'category' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0',
            'expense_date' => 'required|date',
            'payment_method' => 'nullable|string',
            'reference_no' => 'nullable|string',
            'description' => 'nullable|string',
            'status' => 'required|string'
        ]);

        $expense = Expense::create($validated);
        return response()->json($expense, 201);
    }

    public function update(Request $request, Expense $expense)
    {
        $validated = $request->validate([
            'category' => 'sometimes|required|string|max:255',
            'amount' => 'sometimes|required|numeric|min:0',
            'expense_date' => 'sometimes|required|date',
            'payment_method' => 'nullable|string',
            'reference_no' => 'nullable|string',
            'description' => 'nullable|string',
            'status' => 'sometimes|required|string'
        ]);

        $expense->update($validated);
        return response()->json($expense);
    }

    public function destroy(Expense $expense)
    {
        $expense->delete();
        return response()->json(null, 204);
    }

    public function analytics(Request $request)
    {
        $month = $request->input('month', date('m'));
        $year = $request->input('year', date('Y'));

        // Base query for current month
        $baseQuery = Expense::whereMonth('expense_date', $month)->whereYear('expense_date', $year);

        $totalExpenses = (clone $baseQuery)->sum('amount');
        $pendingBills = (clone $baseQuery)->where('status', 'Pending')->sum('amount');
        
        $categoryBreakdown = (clone $baseQuery)
            ->select('category', DB::raw('SUM(amount) as total'))
            ->groupBy('category')
            ->orderByDesc('total')
            ->get()
            ->map(function ($item) {
                $item->total = (float) $item->total;
                return $item;
            });
            
        $highestCategory = $categoryBreakdown->first();

        // Daily breakdown for the chart
        $dailyBreakdown = (clone $baseQuery)
            ->select(DB::raw('DATE(expense_date) as date'), DB::raw('SUM(amount) as total'))
            ->groupBy(DB::raw('DATE(expense_date)'))
            ->orderBy('date')
            ->get()
            ->map(function ($item) {
                return [
                    'date' => $item->date,
                    'total' => (float) $item->total
                ];
            });

        // Days in month calculation for average
        $daysInMonth = cal_days_in_month(CAL_GREGORIAN, $month, $year);
        // If current month, only divide by days passed to be accurate, else total days
        $daysPassed = ($month == date('m') && $year == date('Y')) ? date('d') : $daysInMonth;
        $avgDaily = $daysPassed > 0 ? $totalExpenses / $daysPassed : 0;

        return response()->json([
            'total_expenses' => $totalExpenses,
            'pending_bills' => $pendingBills,
            'highest_category' => $highestCategory ? $highestCategory->category : 'N/A',
            'highest_category_amount' => $highestCategory ? $highestCategory->total : 0,
            'average_daily' => $avgDaily,
            'category_breakdown' => $categoryBreakdown,
            'daily_breakdown' => $dailyBreakdown
        ]);
    }
}
