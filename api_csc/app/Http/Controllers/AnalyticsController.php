<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Payment;
use App\Models\Package;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AnalyticsController extends Controller
{
    public function index(Request $request)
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

        // 4. Package Distribution
        $packageDistribution = Student::join('packages', 'students.package_id', '=', 'packages.id')
            ->select('packages.package_name as package', DB::raw('count(students.id) as count'))
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        // 5. Offer Distribution
        $offerDistribution = Student::join('offers', 'students.offer_id', '=', 'offers.id')
            ->select('offers.offer_name as offer', DB::raw('count(students.id) as count'))
            ->groupBy('offers.id', 'offers.offer_name')
            ->get();

        // 6. Course Distribution
        $courseDistribution = Student::join('package_courses', 'students.package_id', '=', 'package_courses.package_id')
            ->join('courses', 'package_courses.course_id', '=', 'courses.id')
            ->select('courses.course_name as course', DB::raw('count(students.id) as count'))
            ->groupBy('courses.id', 'courses.course_name')
            ->get();

        // 7. Time Trends Helper
        $monthly_trends = $this->getMonthlyTrends();
        $weekly_trends = $this->getWeeklyTrends();
        $yearly_trends = $this->getYearlyTrends();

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
            'package_distribution' => $packageDistribution,
            'offer_distribution' => $offerDistribution,
            'course_distribution' => $courseDistribution,
            'monthly_trends' => $monthly_trends,
            'weekly_trends' => $weekly_trends,
            'yearly_trends' => $yearly_trends
        ]);
    }

    private function getMonthlyTrends() {
        $sixMonthsAgo = Carbon::now()->subMonths(11)->startOfMonth();
        
        $enrollments = Student::select(DB::raw('strftime("%Y-%m", created_at) as ym'), DB::raw('count(*) as count'))
            ->where('created_at', '>=', $sixMonthsAgo)
            ->groupBy('ym')->get()->keyBy('ym');
            
        $revenue = Payment::select(DB::raw('strftime("%Y-%m", payment_date) as ym'), DB::raw('SUM(amount) as revenue'))
            ->where('payment_date', '>=', $sixMonthsAgo)
            ->groupBy('ym')->get()->keyBy('ym');

        $data = [];
        for ($i = 11; $i >= 0; $i--) {
            $date = Carbon::now()->subMonths($i);
            $key = $date->format('Y-m');
            $data[] = [
                'name' => $date->format('M Y'),
                'enrollments' => isset($enrollments[$key]) ? $enrollments[$key]->count : 0,
                'revenue' => isset($revenue[$key]) ? (float)$revenue[$key]->revenue : 0
            ];
        }
        return $data;
    }

    private function getWeeklyTrends() {
        $data = [];
        for ($i = 11; $i >= 0; $i--) {
            $startOfWeek = Carbon::now()->subWeeks($i)->startOfWeek();
            $endOfWeek = Carbon::now()->subWeeks($i)->endOfWeek();
            
            $enrollments = Student::whereBetween('created_at', [$startOfWeek, $endOfWeek])->count();
            $revenue = Payment::whereBetween('payment_date', [$startOfWeek, $endOfWeek])->sum('amount');
            
            $data[] = [
                'name' => 'W' . $startOfWeek->format('W') . ' (' . $startOfWeek->format('M d') . ')',
                'enrollments' => $enrollments,
                'revenue' => (float)$revenue
            ];
        }
        return $data;
    }

    private function getYearlyTrends() {
        $data = [];
        for ($i = 4; $i >= 0; $i--) {
            $year = Carbon::now()->subYears($i)->year;
            $startOfYear = Carbon::create($year, 1, 1)->startOfDay();
            $endOfYear = Carbon::create($year, 12, 31)->endOfDay();
            
            $enrollments = Student::whereBetween('created_at', [$startOfYear, $endOfYear])->count();
            $revenue = Payment::whereBetween('payment_date', [$startOfYear, $endOfYear])->sum('amount');
            
            $data[] = [
                'name' => (string)$year,
                'enrollments' => $enrollments,
                'revenue' => (float)$revenue
            ];
        }
        return $data;
    }
}
