<?php

use App\Http\Controllers\BatchController;
use App\Http\Controllers\BatchPlannerController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\StaffAttendanceController;
use App\Http\Controllers\PackageController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\PackageStudentController;
use App\Http\Controllers\OfferController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\RoleController;
use Illuminate\Support\Facades\Route;

// Public Auth, Branding & Webhooks
Route::post('/login', [AuthController::class, 'login']);
Route::get('/public/branding', [\App\Http\Controllers\SettingController::class, 'getProfile']);
Route::get('/whatsapp/webhook', [\App\Http\Controllers\WhatsAppController::class, 'verifyWebhook']);
Route::post('/whatsapp/webhook', [\App\Http\Controllers\WhatsAppController::class, 'receiveWebhook']);

// Authenticated API
Route::middleware('auth:sanctum')->group(function () {
    
    // Auth Check
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me/credentials', [AuthController::class, 'updateCredentials']);

    // Analytics Dashboard & Birthdays
    Route::get('/analytics', [AnalyticsController::class, 'index'])->middleware('check.permission:analytics,view');
    Route::get('/overview-dashboard', [AnalyticsController::class, 'overviewDashboard'])->middleware('check.permission:dashboard,view');
    Route::get('/birthdays/today', [AnalyticsController::class, 'todayBirthdays']);
    Route::post('/birthdays/send-whatsapp', [\App\Http\Controllers\WhatsAppController::class, 'sendBirthdayWish']);
    Route::post('/birthdays/send-all-whatsapp', [\App\Http\Controllers\WhatsAppController::class, 'sendAllBirthdays']);

    // Attendance
    Route::prefix('attendance')->middleware('check.permission:attendance,view')->group(function() {
        Route::get('/', [\App\Http\Controllers\AttendanceController::class, 'index']);
        Route::get('/analytics', [\App\Http\Controllers\AttendanceController::class, 'analytics']);
        Route::get('/sheet', [\App\Http\Controllers\AttendanceController::class, 'sheet']);
        Route::get('/logs', [\App\Http\Controllers\AttendanceController::class, 'logs']);
        Route::post('/mark', [\App\Http\Controllers\AttendanceController::class, 'mark'])->middleware('check.permission:attendance,add');
    });

    // Biometric Kiosk
    Route::prefix('biometric')->middleware('check.permission:kiosk,view')->group(function() {
        Route::post('/ping', [\App\Http\Controllers\BiometricController::class, 'ping']);
        Route::post('/enroll', [\App\Http\Controllers\BiometricController::class, 'enroll'])->middleware('check.permission:kiosk,add');
        Route::post('/match-face', [\App\Http\Controllers\BiometricController::class, 'matchFace']);
        Route::get('/faces', [\App\Http\Controllers\BiometricController::class, 'getEnrolledFaces']);
        Route::get('/sessions', [\App\Http\Controllers\BiometricController::class, 'sessions']);
        Route::post('/upload-attlog', [\App\Http\Controllers\BiometricController::class, 'uploadAttlog'])->middleware('check.permission:kiosk,add');
    });

    // Reports
    Route::get('/reports/dashboard', [\App\Http\Controllers\ReportController::class, 'dashboard'])->middleware('check.permission:reports,view');

    // Students
    Route::prefix('students')->group(function() {
        Route::get('/', [StudentController::class, 'index'])->middleware('check.permission:students,view');
        Route::post('/', [StudentController::class, 'store'])->middleware('check.permission:students,add');
        Route::post('/import-csv', [StudentController::class, 'importCsv'])->middleware('check.permission:students,add');
        Route::post('/{id}/send-whatsapp', [StudentController::class, 'sendWhatsApp'])->middleware('check.permission:students,edit');
        Route::post('/{id}/photo', [StudentController::class, 'updatePhoto'])->middleware('check.permission:students,edit');
        Route::post('/{id}/documents', [StudentController::class, 'uploadDocument'])->middleware('check.permission:students,edit');
        Route::delete('/{id}/documents/{docId}', [StudentController::class, 'deleteDocument'])->middleware('check.permission:students,edit');
        Route::get('/{id}/course-progress', [BatchPlannerController::class, 'studentCourseProgress'])->middleware('check.permission:students,view');
        Route::get('/{id}', [StudentController::class, 'show'])->middleware('check.permission:students,view');
        Route::put('/{id}', [StudentController::class, 'update'])->middleware('check.permission:students,edit');
        Route::delete('/{id}', [StudentController::class, 'destroy'])->middleware('check.permission:students,delete');
    });

    // Student Leads (Pre-admission & School Database)
    Route::prefix('student-leads')->group(function() {
        Route::get('/schools', [\App\Http\Controllers\StudentLeadController::class, 'schools'])->middleware('check.permission:students,view');
        Route::post('/import-csv', [\App\Http\Controllers\StudentLeadController::class, 'importCsv'])->middleware('check.permission:students,add');
        Route::get('/', [\App\Http\Controllers\StudentLeadController::class, 'index'])->middleware('check.permission:students,view');
        Route::post('/', [\App\Http\Controllers\StudentLeadController::class, 'store'])->middleware('check.permission:students,add');
        Route::get('/{id}', [\App\Http\Controllers\StudentLeadController::class, 'show'])->middleware('check.permission:students,view');
        Route::put('/{id}', [\App\Http\Controllers\StudentLeadController::class, 'update'])->middleware('check.permission:students,edit');
        Route::delete('/{id}', [\App\Http\Controllers\StudentLeadController::class, 'destroy'])->middleware('check.permission:students,delete');
    });

    // Direct Enquiry Leads (Walk-in / Phone / WhatsApp / Referral)
    Route::prefix('direct-enquiries')->group(function() {
        Route::get('/meta', [\App\Http\Controllers\DirectEnquiryController::class, 'meta'])->middleware('check.permission:students,view');
        Route::post('/import-bulk', [\App\Http\Controllers\DirectEnquiryController::class, 'importBulk'])->middleware('check.permission:students,add');
        Route::get('/', [\App\Http\Controllers\DirectEnquiryController::class, 'index'])->middleware('check.permission:students,view');
        Route::post('/', [\App\Http\Controllers\DirectEnquiryController::class, 'store'])->middleware('check.permission:students,add');
        Route::post('/{id}/send-whatsapp', [\App\Http\Controllers\DirectEnquiryController::class, 'sendWhatsApp'])->middleware('check.permission:students,edit');
        Route::get('/{id}', [\App\Http\Controllers\DirectEnquiryController::class, 'show'])->middleware('check.permission:students,view');
        Route::put('/{id}', [\App\Http\Controllers\DirectEnquiryController::class, 'update'])->middleware('check.permission:students,edit');
        Route::delete('/{id}', [\App\Http\Controllers\DirectEnquiryController::class, 'destroy'])->middleware('check.permission:students,delete');
    });

    // Courses
    Route::prefix('courses')->group(function() {
        Route::get('/list', [CourseController::class, 'list']); // General lookup might be needed anywhere
        Route::get('/', [CourseController::class, 'index'])->middleware('check.permission:courses,view');
        Route::post('/', [CourseController::class, 'store'])->middleware('check.permission:courses,add');
        Route::put('/{id}', [CourseController::class, 'update'])->middleware('check.permission:courses,edit');
        Route::get('/{id}/students', [BatchController::class, 'getStudentsByCourse'])->middleware('check.permission:courses,view');
    });

    // Staff
    Route::prefix('staff')->group(function() {
        Route::get('/list', [StaffController::class, 'list']);
        Route::get('/', [StaffController::class, 'index'])->middleware('check.permission:staff,view');
        Route::post('/', [StaffController::class, 'store'])->middleware('check.permission:staff,add');
        Route::put('/{id}', [StaffController::class, 'update'])->middleware('check.permission:staff,edit');
        Route::put('/{id}/credentials', [StaffController::class, 'updateStaffCredentials'])->middleware('check.permission:staff,edit');
        Route::get('/{id}', [StaffController::class, 'show'])->middleware('check.permission:staff,view');
        Route::delete('/{id}', [StaffController::class, 'destroy'])->middleware('check.permission:staff,delete');
    });

    // Staff Attendance
    Route::prefix('staff-attendance')->middleware('check.permission:attendance,view')->group(function() {
        Route::get('/sheet', [StaffAttendanceController::class, 'sheet']);
        Route::post('/mark', [StaffAttendanceController::class, 'mark'])->middleware('check.permission:attendance,add');
        Route::post('/toggle-lock', [StaffAttendanceController::class, 'unlockDate'])->middleware('check.permission:attendance,add');
    });

    // Packages
    Route::prefix('packages')->group(function() {
        Route::get('/list', [PackageController::class, 'list']);
        Route::get('/', [PackageController::class, 'index'])->middleware('check.permission:packages,view');
        Route::post('/', [PackageController::class, 'store'])->middleware('check.permission:packages,add');
        Route::put('/{id}', [PackageController::class, 'update'])->middleware('check.permission:packages,edit');
        Route::get('/{id}', [PackageController::class, 'show'])->middleware('check.permission:packages,view');
        Route::get('/{id}/students', [PackageStudentController::class, 'index'])->middleware('check.permission:packages,view');
    });

    // Batches
    Route::get('/batches/list', [BatchController::class, 'list']);
    Route::get('/batches', [BatchController::class, 'index'])->middleware('check.permission:batches,view');
    Route::get('/batches/{batch}', [BatchController::class, 'show'])->middleware('check.permission:batches,view');
    Route::post('/batches', [BatchController::class, 'store'])->middleware('check.permission:batches,add');
    Route::put('/batches/{batch}', [BatchController::class, 'update'])->middleware('check.permission:batches,edit');
    Route::patch('/batches/{batch}', [BatchController::class, 'update'])->middleware('check.permission:batches,edit');
    Route::delete('/batches/{batch}', [BatchController::class, 'destroy'])->middleware('check.permission:batches,delete');

    // Batch Planner Studio & Staff Batches Checklist
    Route::prefix('batch-planner')->group(function () {
        Route::get('/bootstrap', [BatchPlannerController::class, 'bootstrap'])->middleware('check.permission:batches,view');
        Route::post('/publish', [BatchPlannerController::class, 'publish'])->middleware('check.permission:batches,add');
        Route::post('/toggle-completion', [BatchPlannerController::class, 'toggleCompletion'])->middleware('check.permission:batches,edit');
        Route::post('/send-whatsapp', [BatchPlannerController::class, 'sendWhatsapp'])->middleware('check.permission:batches,edit');
    });

    // Offers
    Route::prefix('offers')->group(function () {
        Route::get('/', [OfferController::class, 'index'])->middleware('check.permission:offers,view');
        Route::post('/', [OfferController::class, 'store'])->middleware('check.permission:offers,add');
        Route::put('/{offer}', [OfferController::class, 'update'])->middleware('check.permission:offers,edit');
        Route::patch('/{offer}', [OfferController::class, 'update'])->middleware('check.permission:offers,edit');
        Route::delete('/{offer}', [OfferController::class, 'destroy'])->middleware('check.permission:offers,delete');
    });

    // Fees & Payments
    Route::prefix('fees')->group(function () {
        Route::get('/', [\App\Http\Controllers\FeeController::class, 'index'])->middleware('check.permission:fees,view');
        Route::get('/{fee}', [\App\Http\Controllers\FeeController::class, 'show'])->middleware('check.permission:fees,view');
        Route::put('/{fee}', [\App\Http\Controllers\FeeController::class, 'update'])->middleware('check.permission:fees,edit');
        Route::patch('/{fee}', [\App\Http\Controllers\FeeController::class, 'update'])->middleware('check.permission:fees,edit');
    });
    Route::prefix('payments')->group(function () {
        Route::get('/', [\App\Http\Controllers\PaymentController::class, 'index'])->middleware('check.permission:fees,view');
        Route::post('/', [\App\Http\Controllers\PaymentController::class, 'store'])->middleware('check.permission:fees,add');
        Route::put('/{payment}', [\App\Http\Controllers\PaymentController::class, 'update'])->middleware('check.permission:fees,edit');
        Route::patch('/{payment}', [\App\Http\Controllers\PaymentController::class, 'update'])->middleware('check.permission:fees,edit');
        Route::delete('/{payment}', [\App\Http\Controllers\PaymentController::class, 'destroy'])->middleware('check.permission:fees,delete');
    });

    // Expenses
    Route::prefix('expenses')->group(function() {
        Route::get('/analytics', [\App\Http\Controllers\ExpenseController::class, 'analytics'])->middleware('check.permission:expenses,view');
        Route::get('/', [\App\Http\Controllers\ExpenseController::class, 'index'])->middleware('check.permission:expenses,view');
        Route::post('/', [\App\Http\Controllers\ExpenseController::class, 'store'])->middleware('check.permission:expenses,add');
        Route::get('/{expense}', [\App\Http\Controllers\ExpenseController::class, 'show'])->middleware('check.permission:expenses,view');
        Route::put('/{expense}', [\App\Http\Controllers\ExpenseController::class, 'update'])->middleware('check.permission:expenses,edit');
        Route::delete('/{expense}', [\App\Http\Controllers\ExpenseController::class, 'destroy'])->middleware('check.permission:expenses,delete');
    });

    // Settings & Roles
    Route::prefix('settings')->middleware('check.permission:settings,view')->group(function () {
        Route::get('/profile', [\App\Http\Controllers\SettingController::class, 'getProfile']);
        Route::post('/profile', [\App\Http\Controllers\SettingController::class, 'updateProfile'])->middleware('check.permission:settings,edit');
        Route::get('/gemini', [\App\Http\Controllers\GeminiController::class, 'getConfig']);
        Route::post('/test-gemini', [\App\Http\Controllers\GeminiController::class, 'updateAndTest'])->middleware('check.permission:settings,edit');
        Route::get('/whatsapp', [\App\Http\Controllers\WhatsAppController::class, 'getConfig']);
        Route::post('/whatsapp', [\App\Http\Controllers\WhatsAppController::class, 'updateConfig'])->middleware('check.permission:settings,edit');
        Route::post('/test-whatsapp', [\App\Http\Controllers\WhatsAppController::class, 'testMessage'])->middleware('check.permission:settings,edit');
        Route::get('/whatsapp-logs', [\App\Http\Controllers\WhatsAppController::class, 'logs']);
    });

    // Lightweight WhatsApp defaults for counselors/staff (authenticated, no admin Settings permission needed)
    Route::get('/whatsapp/defaults', [\App\Http\Controllers\WhatsAppController::class, 'getDefaults']);

    // Roles Management
    Route::prefix('roles')->group(function () {
        Route::get('/', [RoleController::class, 'index'])->middleware('check.permission:roles,view');
        Route::get('/{role}', [RoleController::class, 'show'])->middleware('check.permission:roles,view');
        Route::post('/', [RoleController::class, 'store'])->middleware('check.permission:roles,add');
        Route::put('/{role}', [RoleController::class, 'update'])->middleware('check.permission:roles,edit');
        Route::patch('/{role}', [RoleController::class, 'update'])->middleware('check.permission:roles,edit');
        Route::delete('/{role}', [RoleController::class, 'destroy'])->middleware('check.permission:roles,delete');
    });

    // Chat
    Route::post('/chat', [\App\Http\Controllers\GeminiController::class, 'chat']);

    // POS, Inventory, Book Issues & Hardware Service Maintenance
    Route::prefix('pos')->group(function () {
        Route::get('/low-stock', [\App\Http\Controllers\PosController::class, 'lowStock']);
        Route::get('/summary', [\App\Http\Controllers\PosController::class, 'summary'])->middleware('check.permission:pos,view');

        // Inventory Items
        Route::get('/items', [\App\Http\Controllers\PosController::class, 'items'])->middleware('check.permission:pos,view');
        Route::post('/items', [\App\Http\Controllers\PosController::class, 'storeItem'])->middleware('check.permission:pos,add');
        Route::put('/items/{id}', [\App\Http\Controllers\PosController::class, 'updateItem'])->middleware('check.permission:pos,edit');
        Route::delete('/items/{id}', [\App\Http\Controllers\PosController::class, 'destroyItem'])->middleware('check.permission:pos,delete');
        Route::post('/items/{id}/adjust', [\App\Http\Controllers\PosController::class, 'adjustItem'])->middleware('check.permission:pos,edit');

        // Bulk / Single Purchases
        Route::get('/purchases', [\App\Http\Controllers\PosController::class, 'purchases'])->middleware('check.permission:pos,view');
        Route::get('/purchases/{id}', [\App\Http\Controllers\PosController::class, 'showPurchase'])->middleware('check.permission:pos,view');
        Route::post('/purchases', [\App\Http\Controllers\PosController::class, 'storePurchase'])->middleware('check.permission:pos,add');

        // Stock Audit Ledger
        Route::get('/movements', [\App\Http\Controllers\PosController::class, 'movements'])->middleware('check.permission:pos,view');

        // Student Book Issues (Full-Fees-Paid Enrolled Students Only)
        Route::get('/students/{studentId}/books', [\App\Http\Controllers\PosController::class, 'studentBooks']);
        Route::get('/book-issues', [\App\Http\Controllers\PosController::class, 'bookIssues'])->middleware('check.permission:pos,view');
        Route::get('/book-issues/eligible-students', [\App\Http\Controllers\PosController::class, 'eligibleStudents'])->middleware('check.permission:pos,view');
        Route::post('/book-issues', [\App\Http\Controllers\PosController::class, 'issueBook'])->middleware('check.permission:pos,add');
        Route::post('/book-issues/{id}/return', [\App\Http\Controllers\PosController::class, 'returnBookIssue'])->middleware('check.permission:pos,edit');

        // Hardware / Computer Service Maintenance
        Route::get('/services', [\App\Http\Controllers\PosController::class, 'services'])->middleware('check.permission:pos,view');
        Route::post('/services', [\App\Http\Controllers\PosController::class, 'storeService'])->middleware('check.permission:pos,add');
        Route::put('/services/{id}', [\App\Http\Controllers\PosController::class, 'updateService'])->middleware('check.permission:pos,edit');
        Route::delete('/services/{id}', [\App\Http\Controllers\PosController::class, 'destroyService'])->middleware('check.permission:pos,delete');
        Route::post('/services/{id}/status', [\App\Http\Controllers\PosController::class, 'updateServiceStatus'])->middleware('check.permission:pos,edit');
    });
});
