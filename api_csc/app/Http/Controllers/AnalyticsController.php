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
            'month_wise_performance' => $monthWisePerformance
        ]);
    }
}
