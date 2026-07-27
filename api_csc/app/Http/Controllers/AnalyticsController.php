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
        $filter = $request->query('filter', 'all');
        $startDate = null;
        $endDate = Carbon::now()->endOfDay();

        if ($filter === 'today') {
            $startDate = Carbon::today()->startOfDay();
        } elseif ($filter === 'week') {
            $startDate = Carbon::now()->startOfWeek();
        } elseif ($filter === 'month') {
            $startDate = Carbon::now()->startOfMonth();
        } elseif ($filter === 'year') {
            $startDate = Carbon::now()->startOfYear();
        }

        // Apply scopes based on date
        $studentsQuery = Student::query();
        $paymentsQuery = Payment::query();
        $feesQuery = DB::table('fees');

        if ($startDate) {
            $studentsQuery->whereBetween('students.created_at', [$startDate, $endDate]);
            $paymentsQuery->whereBetween('payment_date', [$startDate, $endDate]);
            $feesQuery->whereBetween('created_at', [$startDate, $endDate]);
        }

        // 1. Core Metrics
        $totalStudents = (clone $studentsQuery)->count();
        $activeStudents = (clone $studentsQuery)->where('status', 'Active')->count();
        $totalPackages = Package::count(); 
        
        $totalRevenue = (clone $paymentsQuery)->sum('amount');
        $totalOutstandingDues = (clone $feesQuery)->sum('pending_amount');
        $totalDiscountsGiven = (clone $feesQuery)->sum('discount');
        
        // 2. Student Status Distribution
        $statusDistribution = (clone $studentsQuery)->select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->get();
            
        // 3. Demographics
        $genderDistribution = (clone $studentsQuery)->select('gender', DB::raw('count(*) as count'))
            ->groupBy('gender')
            ->get();
            
        $categoryDistribution = (clone $studentsQuery)->select('category', DB::raw('count(*) as count'))
            ->groupBy('category')
            ->get();

        // 4. Package Distribution & Financials
        $pkgFinQuery = DB::table('packages')
            ->leftJoin('students', function($join) use ($startDate, $endDate) {
                $join->on('packages.id', '=', 'students.package_id');
                if ($startDate) {
                    $join->whereBetween('students.created_at', [$startDate, $endDate]);
                }
            })
            ->leftJoin('fees', 'students.id', '=', 'fees.student_id')
            ->select(
                'packages.package_name as package',
                DB::raw('COUNT(DISTINCT students.id) as student_count'),
                DB::raw('COALESCE(SUM(fees.total_amount), 0) as total_generated'),
                DB::raw('COALESCE(SUM(fees.paid_amount), 0) as total_paid'),
                DB::raw('COALESCE(SUM(fees.pending_amount), 0) as total_pending')
            )
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        // 5. Offer Distribution & Financials
        $offerFinQuery = DB::table('offers')
            ->leftJoin('students', function($join) use ($startDate, $endDate) {
                $join->on('offers.id', '=', 'students.offer_id');
                if ($startDate) {
                    $join->whereBetween('students.created_at', [$startDate, $endDate]);
                }
            })
            ->leftJoin('fees', 'students.id', '=', 'fees.student_id')
            ->select(
                'offers.offer_name as offer',
                DB::raw('COUNT(DISTINCT students.id) as student_count'),
                DB::raw('COALESCE(SUM(fees.total_amount), 0) as total_generated'),
                DB::raw('COALESCE(SUM(fees.paid_amount), 0) as total_paid'),
                DB::raw('COALESCE(SUM(fees.pending_amount), 0) as total_pending'),
                DB::raw('COALESCE(SUM(fees.discount), 0) as total_discount')
            )
            ->groupBy('offers.id', 'offers.offer_name')
            ->get();

        // 6. Course Distribution
        $courseDistribution = (clone $studentsQuery)->join('package_courses', 'students.package_id', '=', 'package_courses.package_id')
            ->join('courses', 'package_courses.course_id', '=', 'courses.id')
            ->select('courses.course_name as course', DB::raw('count(students.id) as count'))
            ->groupBy('courses.id', 'courses.course_name')
            ->get();

        // 7. Time Trends
        $trends = $this->getSmartTrends($filter);

        return response()->json([
            'core_metrics' => [
                'total_students' => $totalStudents,
                'active_students' => $activeStudents,
                'total_packages' => $totalPackages,
                'total_revenue' => (float)$totalRevenue,
                'total_outstanding_dues' => (float)$totalOutstandingDues,
                'total_discounts_given' => (float)$totalDiscountsGiven,
            ],
            'status_distribution' => $statusDistribution,
            'gender_distribution' => $genderDistribution,
            'category_distribution' => $categoryDistribution,
            
            'package_distribution' => collect($pkgFinQuery)->filter(function($p) { return $p->student_count > 0; })->map(function($p) { return ['package' => $p->package, 'count' => $p->student_count]; })->values(),
            'offer_distribution' => collect($offerFinQuery)->filter(function($o) { return $o->student_count > 0; })->map(function($o) { return ['offer' => $o->offer, 'count' => $o->student_count]; })->values(),
            'course_distribution' => $courseDistribution,
            
            'package_financials' => $pkgFinQuery,
            'offer_financials' => $offerFinQuery,
            
            'trends' => $trends,
            
            'package_names' => collect($pkgFinQuery)->pluck('package')->filter()->values(),
            'offer_names' => collect($offerFinQuery)->pluck('offer')->filter()->values()
        ]);
    }

    private function getSmartTrends($filter) {
        $data = [];
        
        if ($filter === 'year') {
            // Last 12 months for the current year
            $start = Carbon::now()->startOfYear();
            $enrollments = Student::leftJoin('packages', 'students.package_id', '=', 'packages.id')
                ->where('students.created_at', '>=', $start)
                ->select(DB::raw('DATE_FORMAT(students.created_at, "%Y-%m") as ym'), 'packages.package_name', DB::raw('count(students.id) as count'))
                ->groupBy('ym', 'packages.package_name')->get();
            $revenue = Payment::where('payment_date', '>=', $start)
                ->select(DB::raw('DATE_FORMAT(payment_date, "%Y-%m") as ym'), DB::raw('SUM(amount) as revenue'))
                ->groupBy('ym')->get()->keyBy('ym');

            $groupedEnrollments = [];
            foreach($enrollments as $e) {
                if(!isset($groupedEnrollments[$e->ym])) $groupedEnrollments[$e->ym] = [];
                $groupedEnrollments[$e->ym][$e->package_name ?: 'Other'] = $e->count;
            }

            for ($i = 0; $i < 12; $i++) {
                $date = (clone $start)->addMonths($i);
                $key = $date->format('Y-m');
                if ($date > Carbon::now()) break; 
                
                $item = [
                    'name' => $date->format('M'),
                    'revenue' => isset($revenue[$key]) ? (float)$revenue[$key]->revenue : 0,
                    'enrollments' => 0
                ];
                if(isset($groupedEnrollments[$key])) {
                    foreach($groupedEnrollments[$key] as $pkg => $count) {
                        $item[$pkg] = $count;
                        $item['enrollments'] += $count;
                    }
                }
                $data[] = $item;
            }
        } elseif ($filter === 'month' || $filter === 'today') {
            $start = $filter === 'month' ? Carbon::now()->startOfMonth() : Carbon::now()->subDays(6)->startOfDay();
            $end = Carbon::now()->endOfDay();
            $daysCount = $filter === 'month' ? (int)Carbon::now()->format('d') : 7;
            $startDay = $filter === 'month' ? 1 : 0;
            
            $enrollments = Student::leftJoin('packages', 'students.package_id', '=', 'packages.id')
                ->whereBetween('students.created_at', [$start, $end])
                ->select(DB::raw('DATE_FORMAT(students.created_at, "%Y-%m-%d") as ymd'), 'packages.package_name', DB::raw('count(students.id) as count'))
                ->groupBy('ymd', 'packages.package_name')->get();
            $revenue = Payment::whereBetween('payment_date', [$start, $end])
                ->select(DB::raw('DATE_FORMAT(payment_date, "%Y-%m-%d") as ymd'), DB::raw('SUM(amount) as revenue'))
                ->groupBy('ymd')->get()->keyBy('ymd');

            $groupedEnrollments = [];
            foreach($enrollments as $e) {
                if(!isset($groupedEnrollments[$e->ymd])) $groupedEnrollments[$e->ymd] = [];
                $groupedEnrollments[$e->ymd][$e->package_name ?: 'Other'] = $e->count;
            }

            for ($i = $startDay; $i <= $daysCount; $i++) {
                if ($filter === 'month') {
                    $date = Carbon::createFromDate(Carbon::now()->year, Carbon::now()->month, $i);
                } else {
                    if ($i == 7) break; 
                    $date = (clone $start)->addDays($i);
                }
                $key = $date->format('Y-m-d');
                
                $item = [
                    'name' => $date->format('d M'),
                    'revenue' => isset($revenue[$key]) ? (float)$revenue[$key]->revenue : 0,
                    'enrollments' => 0
                ];
                if(isset($groupedEnrollments[$key])) {
                    foreach($groupedEnrollments[$key] as $pkg => $count) {
                        $item[$pkg] = $count;
                        $item['enrollments'] += $count;
                    }
                }
                $data[] = $item;
            }
        } elseif ($filter === 'week') {
            $start = Carbon::now()->startOfWeek();
            $enrollments = Student::leftJoin('packages', 'students.package_id', '=', 'packages.id')
                ->where('students.created_at', '>=', $start)
                ->select(DB::raw('DATE_FORMAT(students.created_at, "%Y-%m-%d") as ymd'), 'packages.package_name', DB::raw('count(students.id) as count'))
                ->groupBy('ymd', 'packages.package_name')->get();
            $revenue = Payment::where('payment_date', '>=', $start)
                ->select(DB::raw('DATE_FORMAT(payment_date, "%Y-%m-%d") as ymd'), DB::raw('SUM(amount) as revenue'))
                ->groupBy('ymd')->get()->keyBy('ymd');

            $groupedEnrollments = [];
            foreach($enrollments as $e) {
                if(!isset($groupedEnrollments[$e->ymd])) $groupedEnrollments[$e->ymd] = [];
                $groupedEnrollments[$e->ymd][$e->package_name ?: 'Other'] = $e->count;
            }

            for ($i = 0; $i <= Carbon::now()->dayOfWeekIso - 1; $i++) {
                $date = (clone $start)->addDays($i);
                $key = $date->format('Y-m-d');
                $item = [
                    'name' => $date->format('D'),
                    'revenue' => isset($revenue[$key]) ? (float)$revenue[$key]->revenue : 0,
                    'enrollments' => 0
                ];
                if(isset($groupedEnrollments[$key])) {
                    foreach($groupedEnrollments[$key] as $pkg => $count) {
                        $item[$pkg] = $count;
                        $item['enrollments'] += $count;
                    }
                }
                $data[] = $item;
            }
        } else {
            // 'all' -> Last 12 months rolling
            $start = Carbon::now()->subMonths(11)->startOfMonth();
            $enrollments = Student::leftJoin('packages', 'students.package_id', '=', 'packages.id')
                ->where('students.created_at', '>=', $start)
                ->select(DB::raw('DATE_FORMAT(students.created_at, "%Y-%m") as ym'), 'packages.package_name', DB::raw('count(students.id) as count'))
                ->groupBy('ym', 'packages.package_name')->get();
            $revenue = Payment::where('payment_date', '>=', $start)
                ->select(DB::raw('DATE_FORMAT(payment_date, "%Y-%m") as ym'), DB::raw('SUM(amount) as revenue'))
                ->groupBy('ym')->get()->keyBy('ym');

            $groupedEnrollments = [];
            foreach($enrollments as $e) {
                if(!isset($groupedEnrollments[$e->ym])) $groupedEnrollments[$e->ym] = [];
                $groupedEnrollments[$e->ym][$e->package_name ?: 'Other'] = $e->count;
            }

            for ($i = 11; $i >= 0; $i--) {
                $date = Carbon::now()->subMonths($i);
                $key = $date->format('Y-m');
                $item = [
                    'name' => $date->format('M Y'),
                    'revenue' => isset($revenue[$key]) ? (float)$revenue[$key]->revenue : 0,
                    'enrollments' => 0
                ];
                if(isset($groupedEnrollments[$key])) {
                    foreach($groupedEnrollments[$key] as $pkg => $count) {
                        $item[$pkg] = $count;
                        $item['enrollments'] += $count;
                    }
                }
                $data[] = $item;
            }
        }
        
        return $data;
    }
}
