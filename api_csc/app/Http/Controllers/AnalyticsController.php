<?php

namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\Payment;
use App\Models\Package;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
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
                DB::raw('COALESCE(SUM(fees.final_amount), 0) as total_generated'),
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
                DB::raw('COALESCE(SUM(fees.final_amount), 0) as total_generated'),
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

    private function getSmartTrends(string $filter) {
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

    public function overviewDashboard(Request $request)
    {
        $now = Carbon::now();
        
        // Date boundaries
        $startOfWeek = (clone $now)->startOfWeek();
        $startOfMonth = (clone $now)->startOfMonth();
        $startOfYear = (clone $now)->startOfYear();
        $startOfDay = (clone $now)->startOfDay();

        // ----------------------------------------------------
        // Overall Data
        // ----------------------------------------------------
        $overallRevenueQuery = DB::table('fees')
            ->select(
                DB::raw('COALESCE(SUM(final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(pending_amount), 0) as pending')
            )->first();
            
        $overallRevenueByPackage = DB::table('packages')
            ->leftJoin('fees', 'packages.id', '=', 'fees.package_id')
            ->select(
                'packages.package_name as package',
                DB::raw('COALESCE(SUM(fees.final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(fees.paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(fees.pending_amount), 0) as pending')
            )
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        // ----------------------------------------------------
        // Current Month Data
        // ----------------------------------------------------
        $monthAdmissions = Student::where('created_at', '>=', $startOfMonth)->count();
        
        $monthAdmissionsRaw = Student::where('created_at', '>=', $startOfMonth)->get(['created_at']);
        $monthAdmissionsByWeek = [
            ['week' => 'Week 1', 'count' => 0],
            ['week' => 'Week 2', 'count' => 0],
            ['week' => 'Week 3', 'count' => 0],
            ['week' => 'Week 4', 'count' => 0],
            ['week' => 'Week 5', 'count' => 0],
            ['week' => 'Week 6', 'count' => 0],
            ['week' => 'Week 7', 'count' => 0],
        ];
        foreach ($monthAdmissionsRaw as $adm) {
            $day = Carbon::parse($adm->created_at)->day;
            $weekNum = ceil($day / 7);
            if ($weekNum > 7) $weekNum = 7;
            $monthAdmissionsByWeek[$weekNum - 1]['count']++;
        }
            
        $monthAdmissionsByPackage = Student::where('students.created_at', '>=', $startOfMonth)
            ->join('packages', 'students.package_id', '=', 'packages.id')
            ->select('packages.package_name as package', DB::raw('COUNT(students.id) as count'))
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $monthFees = DB::table('fees')
            ->where('created_at', '>=', $startOfMonth)
            ->select(
                DB::raw('COALESCE(SUM(final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(pending_amount), 0) as pending')
            )->first();

        $monthRevenueByPackage = DB::table('packages')
            ->leftJoin('fees', function($join) use ($startOfMonth) {
                $join->on('packages.id', '=', 'fees.package_id')
                     ->where('fees.created_at', '>=', $startOfMonth);
            })
            ->select(
                'packages.package_name as package',
                DB::raw('COALESCE(SUM(fees.final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(fees.paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(fees.pending_amount), 0) as pending')
            )
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $monthExpenses = DB::table('expenses')->where('expense_date', '>=', $startOfMonth)->sum('amount');
        $monthIncome = DB::table('payments')->where('payment_date', '>=', $startOfMonth)->sum('amount');

        // ----------------------------------------------------
        // Current Year Data
        // ----------------------------------------------------
        $yearAdmissions = Student::where('created_at', '>=', $startOfYear)->count();
        
        $yearAdmissionsRaw = Student::where('created_at', '>=', $startOfYear)->get(['created_at']);
        $yearAdmissionsByMonth = [];
        for ($i = 1; $i <= 12; $i++) {
            $yearAdmissionsByMonth[$i] = ['month' => Carbon::create()->month($i)->shortMonthName, 'count' => 0];
        }
        foreach ($yearAdmissionsRaw as $adm) {
            $month = Carbon::parse($adm->created_at)->month;
            $yearAdmissionsByMonth[$month]['count']++;
        }
        $yearAdmissionsByMonth = array_values($yearAdmissionsByMonth);

        $yearAdmissionsByPackage = Student::where('students.created_at', '>=', $startOfYear)
            ->join('packages', 'students.package_id', '=', 'packages.id')
            ->select('packages.package_name as package', DB::raw('COUNT(students.id) as count'))
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $yearFees = DB::table('fees')
            ->where('created_at', '>=', $startOfYear)
            ->select(
                DB::raw('COALESCE(SUM(final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(pending_amount), 0) as pending')
            )->first();

        $yearRevenueByPackage = DB::table('packages')
            ->leftJoin('fees', function($join) use ($startOfYear) {
                $join->on('packages.id', '=', 'fees.package_id')
                     ->where('fees.created_at', '>=', $startOfYear);
            })
            ->select(
                'packages.package_name as package',
                DB::raw('COALESCE(SUM(fees.final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(fees.paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(fees.pending_amount), 0) as pending')
            )
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $yearExpenses = DB::table('expenses')->where('expense_date', '>=', $startOfYear)->sum('amount');
        $yearIncome = DB::table('payments')->where('payment_date', '>=', $startOfYear)->sum('amount');

        // ----------------------------------------------------
        // Current Week Data
        // ----------------------------------------------------
        $weekAdmissions = Student::where('created_at', '>=', $startOfWeek)->count();
        $weekAdmissionsRaw = Student::where('created_at', '>=', $startOfWeek)->get(['created_at']);
        $weekAdmissionsByDay = [
            ['day' => 'Mon', 'count' => 0],
            ['day' => 'Tue', 'count' => 0],
            ['day' => 'Wed', 'count' => 0],
            ['day' => 'Thu', 'count' => 0],
            ['day' => 'Fri', 'count' => 0],
            ['day' => 'Sat', 'count' => 0],
            ['day' => 'Sun', 'count' => 0],
        ];
        foreach ($weekAdmissionsRaw as $adm) {
            $dayOfWeek = Carbon::parse($adm->created_at)->dayOfWeekIso; // 1 (Mon) - 7 (Sun)
            $weekAdmissionsByDay[$dayOfWeek - 1]['count']++;
        }
        
        $weekAdmissionsByPackage = Student::where('students.created_at', '>=', $startOfWeek)
            ->join('packages', 'students.package_id', '=', 'packages.id')
            ->select('packages.package_name as package', DB::raw('COUNT(students.id) as count'))
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $weekFees = DB::table('fees')
            ->where('created_at', '>=', $startOfWeek)
            ->select(
                DB::raw('COALESCE(SUM(final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(pending_amount), 0) as pending')
            )->first();

        $weekRevenueByPackage = DB::table('packages')
            ->leftJoin('fees', function($join) use ($startOfWeek) {
                $join->on('packages.id', '=', 'fees.package_id')
                     ->where('fees.created_at', '>=', $startOfWeek);
            })
            ->select(
                'packages.package_name as package',
                DB::raw('COALESCE(SUM(fees.final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(fees.paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(fees.pending_amount), 0) as pending')
            )
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $weekExpenses = DB::table('expenses')->where('expense_date', '>=', $startOfWeek)->sum('amount');
        $weekIncome = DB::table('payments')->where('payment_date', '>=', $startOfWeek)->sum('amount');

        // ----------------------------------------------------
        // Today Data
        // ----------------------------------------------------
        $todayAdmissions = Student::where('created_at', '>=', $startOfDay)->count();
        $todayAdmissionsByPackage = Student::where('students.created_at', '>=', $startOfDay)
            ->join('packages', 'students.package_id', '=', 'packages.id')
            ->select('packages.package_name as package', DB::raw('COUNT(students.id) as count'))
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $todayFees = DB::table('fees')
            ->where('created_at', '>=', $startOfDay)
            ->select(
                DB::raw('COALESCE(SUM(final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(pending_amount), 0) as pending')
            )->first();

        $todayRevenueByPackage = DB::table('packages')
            ->leftJoin('fees', function($join) use ($startOfDay) {
                $join->on('packages.id', '=', 'fees.package_id')
                     ->where('fees.created_at', '>=', $startOfDay);
            })
            ->select(
                'packages.package_name as package',
                DB::raw('COALESCE(SUM(fees.final_amount), 0) as total'),
                DB::raw('COALESCE(SUM(fees.paid_amount), 0) as collected'),
                DB::raw('COALESCE(SUM(fees.pending_amount), 0) as pending')
            )
            ->groupBy('packages.id', 'packages.package_name')
            ->get();

        $todayExpenses = DB::table('expenses')->where('expense_date', '>=', $startOfDay)->sum('amount');
        $todayIncome = DB::table('payments')->where('payment_date', '>=', $startOfDay)->sum('amount');

        $todayRecentAdmissions = Student::leftJoin('packages', 'students.package_id', '=', 'packages.id')
            ->where('students.created_at', '>=', $startOfDay)
            ->select('students.first_name', 'students.last_name', 'students.enrollment_no', 'students.created_at', 'packages.package_name')
            ->orderBy('students.created_at', 'desc')
            ->get();

        // ----------------------------------------------------
        // Base Stats
        // ----------------------------------------------------
        $totalActiveStudents = Student::where('status', 'Active')->count();
        $totalAdmissions = Student::count();
        $totalActiveBatches = DB::table('batches')->where('status', 'Active')->count();
        $totalStaff = DB::table('staff')->where('status', 'Active')->count();
        
        $recentAdmissions = Student::leftJoin('packages', 'students.package_id', '=', 'packages.id')
            ->select('students.first_name', 'students.last_name', 'students.enrollment_no', 'students.created_at', 'packages.package_name')
            ->orderBy('students.created_at', 'desc')
            ->limit(5)
            ->get();

        // ----------------------------------------------------
        // Month-Wise Performance (Current Year)
        // ----------------------------------------------------
        $monthWisePerformance = [];
        for ($i = 1; $i <= 12; $i++) {
            $monthWisePerformance[$i] = [
                'month' => Carbon::create()->month($i)->shortMonthName, 
                'adm' => 0, 
                'generated' => 0, 
                'collected' => 0
            ];
        }

        // Admissions by month
        $admMonthWise = Student::where('created_at', '>=', $startOfYear)
            ->select(DB::raw('MONTH(created_at) as month'), DB::raw('COUNT(id) as count'))
            ->groupBy(DB::raw('MONTH(created_at)'))
            ->get();
        foreach ($admMonthWise as $item) {
            if(isset($monthWisePerformance[$item->month])) {
                $monthWisePerformance[$item->month]['adm'] = $item->count;
            }
        }

        // Fees by month
        $feesMonthWise = DB::table('fees')
            ->where('created_at', '>=', $startOfYear)
            ->select(
                DB::raw('MONTH(created_at) as month'),
                DB::raw('COALESCE(SUM(final_amount), 0) as generated'),
                DB::raw('COALESCE(SUM(paid_amount), 0) as collected')
            )
            ->groupBy(DB::raw('MONTH(created_at)'))
            ->get();
        foreach ($feesMonthWise as $item) {
            if(isset($monthWisePerformance[$item->month])) {
                $monthWisePerformance[$item->month]['generated'] = (float)$item->generated;
                $monthWisePerformance[$item->month]['collected'] = (float)$item->collected;
            }
        }
        $monthWisePerformance = array_values($monthWisePerformance);

        $topDefaulters = Student::join('fees', 'students.id', '=', 'fees.student_id')
            ->where('fees.pending_amount', '>', 0)
            ->select('students.first_name', 'students.last_name', 'students.mobile', 'fees.pending_amount', 'fees.final_amount')
            ->orderBy('fees.pending_amount', 'desc')
            ->limit(5)
            ->get();

        // ----------------------------------------------------
        // Executive Summary (Additive, Non-Breaking, Guarded)
        // ----------------------------------------------------
        $todayDateStr = Carbon::today()->toDateString();

        $pipelineSummary = [
            'school_leads_total' => 0,
            'school_leads_new' => 0,
            'direct_enquiries_total' => 0,
            'direct_enquiries_open' => 0,
            'follow_ups_due_today' => 0,
            'total_admitted' => (int) ($totalAdmissions ?? 0),
            'admitted_this_month' => (int) ($monthAdmissions ?? 0),
        ];

        try {
            if (Schema::hasTable('student_leads')) {
                $pipelineSummary['school_leads_total'] = (int) DB::table('student_leads')->count();
                if (Schema::hasColumn('student_leads', 'lead_status')) {
                    $pipelineSummary['school_leads_new'] = (int) DB::table('student_leads')
                        ->where('lead_status', 'New')
                        ->count();
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback on missing/incompatible lead schema
        }

        try {
            if (Schema::hasTable('direct_enquiries')) {
                $pipelineSummary['direct_enquiries_total'] = (int) DB::table('direct_enquiries')->count();
                if (Schema::hasColumn('direct_enquiries', 'lead_status')) {
                    $closedStatuses = ['Admitted', 'Lost', 'Closed', 'Dropped'];
                    $pipelineSummary['direct_enquiries_open'] = (int) DB::table('direct_enquiries')
                        ->where(function ($q) use ($closedStatuses) {
                            $q->whereNull('lead_status')
                              ->orWhereNotIn('lead_status', $closedStatuses);
                        })
                        ->count();

                    if (Schema::hasColumn('direct_enquiries', 'next_follow_up_date')) {
                        $pipelineSummary['follow_ups_due_today'] = (int) DB::table('direct_enquiries')
                            ->whereNotNull('next_follow_up_date')
                            ->where('next_follow_up_date', '<=', $todayDateStr)
                            ->where(function ($q) use ($closedStatuses) {
                                $q->whereNull('lead_status')
                                  ->orWhereNotIn('lead_status', $closedStatuses);
                            })
                            ->count();
                    }
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        $attendanceToday = [
            'students_present' => 0,
            'students_late' => 0,
            'students_absent' => 0,
            'students_total_marked' => 0,
            'staff_present' => 0,
            'staff_total' => (int) ($totalStaff ?? 0),
        ];

        try {
            if (Schema::hasTable('student_attendance') && Schema::hasColumn('student_attendance', 'attendance_date') && Schema::hasColumn('student_attendance', 'status')) {
                $stuAtt = DB::table('student_attendance')
                    ->whereDate('attendance_date', $todayDateStr)
                    ->select('status', DB::raw('COUNT(*) as total'))
                    ->groupBy('status')
                    ->pluck('total', 'status');
                $presentCount = (int) ($stuAtt['Present'] ?? 0);
                $lateCount = (int) ($stuAtt['Late'] ?? 0);
                $absentCount = (int) ($stuAtt['Absent'] ?? 0);
                $attendanceToday['students_present'] = $presentCount;
                $attendanceToday['students_late'] = $lateCount;
                $attendanceToday['students_absent'] = $absentCount;
                $attendanceToday['students_total_marked'] = (int) array_sum($stuAtt->toArray());
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        try {
            if (Schema::hasTable('staff_attendance') && Schema::hasColumn('staff_attendance', 'attendance_date') && Schema::hasColumn('staff_attendance', 'status')) {
                $attendanceToday['staff_present'] = (int) DB::table('staff_attendance')
                    ->whereDate('attendance_date', $todayDateStr)
                    ->whereIn('status', ['Present', 'Late', 'Half Day'])
                    ->count();
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        $whatsappToday = [
            'sent_today' => 0,
            'failed_today' => 0,
            'sent_this_month' => 0,
        ];

        try {
            if (Schema::hasTable('whatsapp_logs') && Schema::hasColumn('whatsapp_logs', 'status') && Schema::hasColumn('whatsapp_logs', 'created_at')) {
                $waSentStatuses = ['sent', 'delivered', 'read'];
                $whatsappToday['sent_today'] = (int) DB::table('whatsapp_logs')
                    ->where('created_at', '>=', $startOfDay)
                    ->whereIn('status', $waSentStatuses)
                    ->count();
                $whatsappToday['failed_today'] = (int) DB::table('whatsapp_logs')
                    ->where('created_at', '>=', $startOfDay)
                    ->where('status', 'failed')
                    ->count();
                $whatsappToday['sent_this_month'] = (int) DB::table('whatsapp_logs')
                    ->where('created_at', '>=', $startOfMonth)
                    ->whereIn('status', $waSentStatuses)
                    ->count();
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        $monthlyCashflow = [];
        for ($i = 1; $i <= 12; $i++) {
            $monthlyCashflow[$i] = [
                'month' => Carbon::create()->month($i)->shortMonthName,
                'collected' => 0.0,
                'expenses' => 0.0,
                'net' => 0.0,
                'admissions' => 0,
            ];
        }

        try {
            if (Schema::hasTable('payments') && Schema::hasColumn('payments', 'payment_date') && Schema::hasColumn('payments', 'amount')) {
                $paymentRows = DB::table('payments')
                    ->where('payment_date', '>=', $startOfYear)
                    ->get(['payment_date', 'amount']);
                foreach ($paymentRows as $pRow) {
                    if (!empty($pRow->payment_date)) {
                        $m = (int) Carbon::parse($pRow->payment_date)->month;
                        if (isset($monthlyCashflow[$m])) {
                            $monthlyCashflow[$m]['collected'] += (float) ($pRow->amount ?? 0);
                        }
                    }
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        try {
            if (Schema::hasTable('expenses') && Schema::hasColumn('expenses', 'expense_date') && Schema::hasColumn('expenses', 'amount')) {
                $expenseRows = DB::table('expenses')
                    ->where('expense_date', '>=', $startOfYear)
                    ->get(['expense_date', 'amount']);
                foreach ($expenseRows as $eRow) {
                    if (!empty($eRow->expense_date)) {
                        $m = (int) Carbon::parse($eRow->expense_date)->month;
                        if (isset($monthlyCashflow[$m])) {
                            $monthlyCashflow[$m]['expenses'] += (float) ($eRow->amount ?? 0);
                        }
                    }
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        try {
            if (Schema::hasTable('students') && Schema::hasColumn('students', 'created_at')) {
                $studentRows = DB::table('students')
                    ->where('created_at', '>=', $startOfYear)
                    ->get(['created_at']);
                foreach ($studentRows as $sRow) {
                    if (!empty($sRow->created_at)) {
                        $m = (int) Carbon::parse($sRow->created_at)->month;
                        if (isset($monthlyCashflow[$m])) {
                            $monthlyCashflow[$m]['admissions']++;
                        }
                    }
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        foreach ($monthlyCashflow as $idx => $row) {
            $monthlyCashflow[$idx]['collected'] = round((float) $row['collected'], 2);
            $monthlyCashflow[$idx]['expenses'] = round((float) $row['expenses'], 2);
            $monthlyCashflow[$idx]['net'] = round((float) $row['collected'] - (float) $row['expenses'], 2);
        }
        $monthlyCashflow = array_values($monthlyCashflow);

        $packageDistribution = [];
        try {
            if (Schema::hasTable('packages') && Schema::hasTable('students')) {
                $stuCountsByPkg = DB::table('students')
                    ->select('package_id', DB::raw('COUNT(*) as student_count'))
                    ->whereNotNull('package_id')
                    ->groupBy('package_id')
                    ->pluck('student_count', 'package_id');

                $revByPkg = [];
                if (Schema::hasTable('fees')) {
                    $revByPkg = DB::table('fees')
                        ->select('package_id', DB::raw('COALESCE(SUM(paid_amount), 0) as revenue'))
                        ->whereNotNull('package_id')
                        ->groupBy('package_id')
                        ->pluck('revenue', 'package_id')
                        ->toArray();
                }

                $pkgRows = DB::table('packages')->select('id', 'package_name')->get();
                $dist = [];
                foreach ($pkgRows as $pkg) {
                    $dist[] = [
                        'name' => (string) $pkg->package_name,
                        'students' => (int) ($stuCountsByPkg[$pkg->id] ?? 0),
                        'revenue' => round((float) ($revByPkg[$pkg->id] ?? 0), 2),
                    ];
                }
                usort($dist, function ($a, $b) {
                    return $b['students'] <=> $a['students'];
                });
                $packageDistribution = array_slice($dist, 0, 6);
            }
        } catch (\Throwable $e) {
            $packageDistribution = [];
        }

        $upcomingFollowups = [];
        try {
            if (Schema::hasTable('direct_enquiries')) {
                $closedStatuses = ['Admitted', 'Lost', 'Closed', 'Dropped'];
                $cols = ['id', 'enquiry_code', 'name', 'mobile', 'lead_status', 'next_follow_up_date', 'enquiry_source'];
                $availableCols = array_values(array_filter($cols, fn ($c) => Schema::hasColumn('direct_enquiries', $c)));
                if (!empty($availableCols)) {
                    $query = DB::table('direct_enquiries')->select($availableCols);
                    if (Schema::hasColumn('direct_enquiries', 'lead_status')) {
                        $query->where(function ($q) use ($closedStatuses) {
                            $q->whereNull('lead_status')
                              ->orWhereNotIn('lead_status', $closedStatuses);
                        });
                    }
                    if (Schema::hasColumn('direct_enquiries', 'next_follow_up_date')) {
                        $query->orderByRaw('CASE WHEN next_follow_up_date IS NULL THEN 1 ELSE 0 END ASC')
                              ->orderBy('next_follow_up_date', 'asc');
                    }
                    if (Schema::hasColumn('direct_enquiries', 'created_at')) {
                        $query->orderBy('created_at', 'desc');
                    }
                    $upcomingFollowups = $query->limit(6)->get()->toArray();
                }
            }
        } catch (\Throwable $e) {
            $upcomingFollowups = [];
        }

        $defaultersCount = 0;
        try {
            if (Schema::hasTable('fees') && Schema::hasColumn('fees', 'pending_amount')) {
                $defaultersCount = (int) DB::table('fees')->where('pending_amount', '>', 0)->count();
            }
        } catch (\Throwable $e) {
            $defaultersCount = 0;
        }

        // Additive POS, Course Books & Hardware Service Pulse (100% guarded)
        $posPulse = [
            'total_items' => 0,
            'total_stock_units' => 0,
            'low_stock_count' => 0,
            'out_of_stock_count' => 0,
            'urgent_low_stock_items' => [],
            'pending_book_issues_count' => 0,
            'active_services_count' => 0,
            'overdue_services_count' => 0,
            'monthly_pos_spend' => 0,
        ];

        try {
            $todayDateStr = $now->toDateString();
            $monthStartDateStr = $now->copy()->startOfMonth()->toDateString();

            if (Schema::hasTable('pos_items')) {
                $posPulse['total_items'] = (int) DB::table('pos_items')
                    ->where('status', 'Active')
                    ->count();
                $posPulse['total_stock_units'] = (int) DB::table('pos_items')
                    ->where('status', 'Active')
                    ->sum('current_stock');
                $posPulse['low_stock_count'] = (int) DB::table('pos_items')
                    ->where('status', 'Active')
                    ->whereColumn('current_stock', '<=', 'low_stock_threshold')
                    ->count();
                $posPulse['out_of_stock_count'] = (int) DB::table('pos_items')
                    ->where('status', 'Active')
                    ->where('current_stock', '<=', 0)
                    ->count();
                $posPulse['urgent_low_stock_items'] = DB::table('pos_items')
                    ->where('status', 'Active')
                    ->whereColumn('current_stock', '<=', 'low_stock_threshold')
                    ->orderBy('current_stock', 'asc')
                    ->orderBy('name', 'asc')
                    ->limit(4)
                    ->get([
                        'id',
                        'item_code',
                        'name',
                        'category',
                        'current_stock',
                        'low_stock_threshold',
                        'unit',
                        'default_unit_cost',
                        'default_supplier',
                    ])
                    ->values()
                    ->toArray();
            }

            if (Schema::hasTable('students') && Schema::hasColumn('students', 'book_status') && Schema::hasTable('fees')) {
                $posPulse['pending_book_issues_count'] = (int) Student::where(function ($q) {
                    $q->whereNull('book_status')
                      ->orWhereIn('book_status', ['Not Issued', 'Partial']);
                })
                    ->whereHas('fees', function ($fq) {
                        $fq->whereIn('payment_status', ['Paid', 'Completed'])
                           ->orWhere('pending_amount', '<=', 0);
                    })
                    ->count();
            }

            $monthlyPurchaseSpend = 0.0;
            if (Schema::hasTable('pos_purchases')) {
                $monthlyPurchaseSpend = (float) DB::table('pos_purchases')
                    ->whereDate('purchase_date', '>=', $monthStartDateStr)
                    ->sum('total_amount');
            }

            $monthlyServiceSpend = 0.0;
            if (Schema::hasTable('pos_service_records')) {
                $posPulse['active_services_count'] = (int) DB::table('pos_service_records')
                    ->whereIn('status', ['Sent Out', 'In Progress'])
                    ->count();
                $posPulse['overdue_services_count'] = (int) DB::table('pos_service_records')
                    ->whereIn('status', ['Sent Out', 'In Progress'])
                    ->whereNotNull('expected_return_date')
                    ->whereDate('expected_return_date', '<', $todayDateStr)
                    ->count();
                $monthlyServiceSpend = (float) DB::table('pos_service_records')
                    ->whereDate('sent_out_date', '>=', $monthStartDateStr)
                    ->sum('service_cost');
            }

            $posPulse['monthly_pos_spend'] = round($monthlyPurchaseSpend + $monthlyServiceSpend, 2);
        } catch (\Throwable $e) {
            // Keep safe defaults so overview dashboard never fails
        }

        return response()->json([
            'overall' => [
                'revenue' => $overallRevenueQuery,
                'revenue_by_package' => $overallRevenueByPackage
            ],
            'current_month' => [
                'total_admissions' => $monthAdmissions,
                'admissions_by_week' => $monthAdmissionsByWeek,
                'admissions_by_package' => $monthAdmissionsByPackage,
                'revenue' => $monthFees,
                'revenue_by_package' => $monthRevenueByPackage,
                'expenses' => (float)$monthExpenses,
                'income' => (float)$monthIncome,
            ],
            'current_year' => [
                'total_admissions' => $yearAdmissions,
                'admissions_by_month' => $yearAdmissionsByMonth,
                'admissions_by_package' => $yearAdmissionsByPackage,
                'revenue' => $yearFees,
                'revenue_by_package' => $yearRevenueByPackage,
                'expenses' => (float)$yearExpenses,
                'income' => (float)$yearIncome,
            ],
            'current_week' => [
                'total_admissions' => $weekAdmissions,
                'admissions_by_day' => $weekAdmissionsByDay,
                'admissions_by_package' => $weekAdmissionsByPackage,
                'revenue' => $weekFees,
                'revenue_by_package' => $weekRevenueByPackage,
                'expenses' => (float)$weekExpenses,
                'income' => (float)$weekIncome,
            ],
            'today' => [
                'total_admissions' => $todayAdmissions,
                'admissions_by_package' => $todayAdmissionsByPackage,
                'revenue' => $todayFees,
                'revenue_by_package' => $todayRevenueByPackage,
                'expenses' => (float)$todayExpenses,
                'income' => (float)$todayIncome,
                'recent_admissions' => $todayRecentAdmissions,
            ],
            'quick_stats' => [
                'total_admissions' => $totalAdmissions,
                'active_students' => $totalActiveStudents,
                'active_batches' => $totalActiveBatches,
                'active_staff' => $totalStaff,
            ],
            'recent_admissions' => $recentAdmissions,
            'top_defaulters' => $topDefaulters,
            'month_wise_performance' => $monthWisePerformance,
            'executive_summary' => [
                'pipeline' => $pipelineSummary,
                'attendance_today' => $attendanceToday,
                'whatsapp_today' => $whatsappToday,
                'monthly_cashflow' => $monthlyCashflow,
                'package_distribution' => $packageDistribution,
                'upcoming_followups' => $upcomingFollowups,
                'defaulters_count' => $defaultersCount,
            ],
            'pos_pulse' => $posPulse,
        ]);
    }

    public function todayBirthdays()
    {
        $birthdays = $this->getTodayBirthdaysList();

        return response()->json([
            'date' => Carbon::today()->toDateString(),
            'count' => count($birthdays),
            'birthdays' => $birthdays,
        ]);
    }

    public function getTodayBirthdaysList(): array
    {
        $today = Carbon::today();
        $month = (int) $today->month;
        $day = (int) $today->day;
        $year = (int) $today->year;

        $normalizeKey = function (?string $name, ?string $phone): string {
            $cleanName = strtolower(preg_replace('/\s+/', ' ', trim((string) $name)));
            $digits = preg_replace('/\D+/', '', (string) $phone);
            $last10 = strlen($digits) > 10 ? substr($digits, -10) : $digits;
            return $cleanName . '|' . $last10;
        };

        $birthdays = [];
        $studentKeys = [];

        // 1. Enrolled Students
        try {
            if (Schema::hasTable('students') && Schema::hasColumn('students', 'dob')) {
                $students = DB::table('students')
                    ->whereNotNull('dob')
                    ->whereMonth('dob', $month)
                    ->whereDay('dob', $day)
                    ->get([
                        'id',
                        'first_name',
                        'last_name',
                        'enrollment_no',
                        'student_code',
                        'mobile',
                        'father_mobile',
                        'guardian_mobile',
                        'dob',
                        'status',
                    ]);

                foreach ($students as $stu) {
                    $name = trim(($stu->first_name ?? '') . ' ' . ($stu->last_name ?? ''));
                    if ($name === '') {
                        $name = 'Student #' . $stu->id;
                    }
                    $phone = $stu->mobile ?: ($stu->father_mobile ?: $stu->guardian_mobile);
                    $code = $stu->enrollment_no ?: ($stu->student_code ?: ('STU-' . $stu->id));
                    $ageTurning = null;
                    try {
                        $ageTurning = max(0, $year - Carbon::parse($stu->dob)->year);
                    } catch (\Throwable $e) {
                        $ageTurning = null;
                    }

                    $studentKeys[$normalizeKey($name, $phone)] = true;
                    $birthdays[] = [
                        'type' => 'student',
                        'id' => (int) $stu->id,
                        'name' => $name,
                        'code' => (string) $code,
                        'phone' => $phone ? (string) $phone : null,
                        'dob' => Carbon::parse($stu->dob)->toDateString(),
                        'age_turning' => $ageTurning,
                        'status' => $stu->status ? (string) $stu->status : 'Active',
                    ];
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        // 2. School Leads
        try {
            if (Schema::hasTable('student_leads') && Schema::hasColumn('student_leads', 'dob')) {
                $leads = DB::table('student_leads')
                    ->whereNotNull('dob')
                    ->whereMonth('dob', $month)
                    ->whereDay('dob', $day)
                    ->get([
                        'id',
                        'name',
                        'admit_card_number',
                        'student_mobile_number',
                        'father_guardian_mobile',
                        'dob',
                        'lead_status',
                        'converted_student_id',
                    ]);

                foreach ($leads as $lead) {
                    $name = trim((string) ($lead->name ?? ''));
                    $phone = $lead->student_mobile_number ?: $lead->father_guardian_mobile;
                    if (!empty($lead->converted_student_id) || isset($studentKeys[$normalizeKey($name, $phone)])) {
                        continue;
                    }
                    $ageTurning = null;
                    try {
                        $ageTurning = max(0, $year - Carbon::parse($lead->dob)->year);
                    } catch (\Throwable $e) {
                        $ageTurning = null;
                    }

                    $birthdays[] = [
                        'type' => 'school_lead',
                        'id' => (int) $lead->id,
                        'name' => $name !== '' ? $name : ('Lead #' . $lead->id),
                        'code' => $lead->admit_card_number ? (string) $lead->admit_card_number : ('LEAD-' . $lead->id),
                        'phone' => $phone ? (string) $phone : null,
                        'dob' => Carbon::parse($lead->dob)->toDateString(),
                        'age_turning' => $ageTurning,
                        'status' => $lead->lead_status ? (string) $lead->lead_status : 'New',
                    ];
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        // 3. Direct Enquiries
        try {
            if (Schema::hasTable('direct_enquiries') && Schema::hasColumn('direct_enquiries', 'dob')) {
                $enquiries = DB::table('direct_enquiries')
                    ->whereNotNull('dob')
                    ->whereMonth('dob', $month)
                    ->whereDay('dob', $day)
                    ->get([
                        'id',
                        'name',
                        'enquiry_code',
                        'mobile',
                        'father_guardian_mobile',
                        'dob',
                        'lead_status',
                        'converted_student_id',
                    ]);

                foreach ($enquiries as $enq) {
                    $name = trim((string) ($enq->name ?? ''));
                    $phone = $enq->mobile ?: $enq->father_guardian_mobile;
                    if (!empty($enq->converted_student_id) || isset($studentKeys[$normalizeKey($name, $phone)])) {
                        continue;
                    }
                    $ageTurning = null;
                    try {
                        $ageTurning = max(0, $year - Carbon::parse($enq->dob)->year);
                    } catch (\Throwable $e) {
                        $ageTurning = null;
                    }

                    $birthdays[] = [
                        'type' => 'direct_enquiry',
                        'id' => (int) $enq->id,
                        'name' => $name !== '' ? $name : ('Enquiry #' . $enq->id),
                        'code' => $enq->enquiry_code ? (string) $enq->enquiry_code : ('ENQ-' . $enq->id),
                        'phone' => $phone ? (string) $phone : null,
                        'dob' => Carbon::parse($enq->dob)->toDateString(),
                        'age_turning' => $ageTurning,
                        'status' => $enq->lead_status ? (string) $enq->lead_status : 'New',
                    ];
                }
            }
        } catch (\Throwable $e) {
            // Safe fallback
        }

        // Attach today's Auto-WhatsApp birthday wish status
        $wishedMap = [];
        try {
            if (Schema::hasTable('whatsapp_logs') && Schema::hasColumn('whatsapp_logs', 'module') && Schema::hasColumn('whatsapp_logs', 'reference_id')) {
                $todayLogs = DB::table('whatsapp_logs')
                    ->where('module', 'birthday_wish')
                    ->whereDate('created_at', $today->toDateString())
                    ->whereIn('status', ['sent', 'delivered', 'read'])
                    ->get(['reference_id', 'reference_code']);

                foreach ($todayLogs as $log) {
                    $refCode = (string) ($log->reference_code ?? '');
                    $prefix = str_contains($refCode, ':') ? explode(':', $refCode, 2)[0] : '';
                    if ($prefix !== '' && $log->reference_id !== null) {
                        $wishedMap[$prefix . ':' . (int) $log->reference_id] = true;
                    } elseif ($log->reference_id !== null) {
                        $wishedMap['id:' . (int) $log->reference_id] = true;
                    }
                }
            }
        } catch (\Throwable $e) {
            $wishedMap = [];
        }

        foreach ($birthdays as $idx => $item) {
            $typedKey = $item['type'] . ':' . $item['id'];
            $fallbackKey = 'id:' . $item['id'];
            $birthdays[$idx]['wished_today'] = isset($wishedMap[$typedKey]) || isset($wishedMap[$fallbackKey]);
        }

        return $birthdays;
    }
}
