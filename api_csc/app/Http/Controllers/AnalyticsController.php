<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Payment;
use App\Models\Package;
use App\Models\Staff;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AnalyticsController extends Controller
{
    public function index()
    {
        // 1. Core Metrics
        $totalStudents = Student::count();
        $activeStudents = Student::where('status', 'Active')->count();
        $totalPackages = Package::count();
        $totalRevenue = Payment::sum('amount');
        
        // 2. Student Status Distribution
        $statusDistribution = Student::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->get();
            
        // 3. Demographics
        $genderDistribution = Student::select('gender', DB::raw('count(*) as count'))
            ->groupBy('gender')
            ->get();
            
        $categoryDistribution = Student::select('category', DB::raw('count(*) as count'))
            ->groupBy('category')
            ->get();

        // 4. Monthly Enrollments (Last 6 Months)
        $sixMonthsAgo = Carbon::now()->subMonths(5)->startOfMonth();
        $monthlyEnrollments = Student::select(
            DB::raw('strftime("%Y", created_at) as year'),
            DB::raw('strftime("%m", created_at) as month'),
            DB::raw('count(*) as count')
        )
        ->where('created_at', '>=', $sixMonthsAgo)
        ->groupBy('year', 'month')
        ->orderBy('year', 'asc')
        ->orderBy('month', 'asc')
        ->get();

        // 5. Monthly Revenue (Last 6 Months)
        $monthlyRevenue = Payment::select(
            DB::raw('strftime("%Y", payment_date) as year'),
            DB::raw('strftime("%m", payment_date) as month'),
            DB::raw('SUM(amount) as revenue')
        )
        ->where('payment_date', '>=', $sixMonthsAgo)
        ->groupBy('year', 'month')
        ->orderBy('year', 'asc')
        ->orderBy('month', 'asc')
        ->get();

        // Format Monthly Data
        $months = [];
        for ($i = 5; $i >= 0; $i--) {
            $date = Carbon::now()->subMonths($i);
            $monthKey = $date->format('M Y');
            
            // Find enrollment for this month
            $enrollment = $monthlyEnrollments->first(function($item) use ($date) {
                return $item->year == $date->year && $item->month == $date->month;
            });
            
            // Find revenue for this month
            $revenue = $monthlyRevenue->first(function($item) use ($date) {
                return $item->year == $date->year && $item->month == $date->month;
            });

            $months[] = [
                'name' => $monthKey,
                'enrollments' => $enrollment ? $enrollment->count : 0,
                'revenue' => $revenue ? (float)$revenue->revenue : 0
            ];
        }

        return response()->json([
            'core_metrics' => [
                'total_students' => $totalStudents,
                'active_students' => $activeStudents,
                'total_packages' => $totalPackages,
                'total_revenue' => (float)$totalRevenue,
            ],
            'status_distribution' => $statusDistribution,
            'gender_distribution' => $genderDistribution,
            'category_distribution' => $categoryDistribution,
            'monthly_trends' => $months
        ]);
    }
}
