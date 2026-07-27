<?php

use App\Http\Controllers\BatchController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\PackageController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\PackageStudentController;
use App\Http\Controllers\OfferController;
use App\Http\Controllers\AnalyticsController;
use Illuminate\Support\Facades\Route;

Route::get('/analytics', [AnalyticsController::class, 'index']);

Route::get('/attendance/analytics', [\App\Http\Controllers\AttendanceController::class, 'analytics']);
Route::post('/attendance/mark', [\App\Http\Controllers\AttendanceController::class, 'mark']);
Route::get('/attendance', [\App\Http\Controllers\AttendanceController::class, 'index']);
Route::get('/attendance/sheet', [\App\Http\Controllers\AttendanceController::class, 'sheet']);
Route::get('/attendance/logs', [\App\Http\Controllers\AttendanceController::class, 'logs']);

// Biometric Routes
Route::post('/biometric/ping', [\App\Http\Controllers\BiometricController::class, 'ping']);
Route::post('/biometric/enroll', [\App\Http\Controllers\BiometricController::class, 'enroll']);
Route::post('/biometric/match-face', [\App\Http\Controllers\BiometricController::class, 'matchFace']);
Route::get('/biometric/faces', [\App\Http\Controllers\BiometricController::class, 'getEnrolledFaces']);
Route::get('/biometric/sessions', [\App\Http\Controllers\BiometricController::class, 'sessions']);
// Reports Routes
Route::get('/reports/dashboard', [\App\Http\Controllers\ReportController::class, 'dashboard']);

Route::get('/students', [StudentController::class, 'index']);
Route::get('/students/{id}', [StudentController::class, 'show']);
Route::put('/students/{id}', [StudentController::class, 'update']);

Route::get('/courses/list', [CourseController::class, 'list']);
Route::get('/courses', [CourseController::class, 'index']);
Route::get('/courses/{id}/students', [BatchController::class, 'getStudentsByCourse']);
Route::post('/courses', [CourseController::class, 'store']);
Route::put('/courses/{id}', [CourseController::class, 'update']);

Route::get('/staff/list', [StaffController::class, 'list']);
Route::get('/staff', [StaffController::class, 'index']);
Route::post('/staff', [StaffController::class, 'store']);
Route::put('/staff/{id}', [StaffController::class, 'update']);
Route::get('/staff/{id}', [StaffController::class, 'show']);

Route::get('/packages/list', [PackageController::class, 'list']);
Route::get('/packages', [PackageController::class, 'index']);
Route::post('/packages', [PackageController::class, 'store']);
Route::put('/packages/{id}', [PackageController::class, 'update']);
Route::get('/packages/{id}', [PackageController::class, 'show']);
Route::get('/packages/{id}/students', [PackageStudentController::class, 'index']);

Route::post('/students', [StudentController::class, 'store']);
Route::get('/batches/list', [BatchController::class, 'list']);
Route::apiResource('batches', BatchController::class);
Route::apiResource('offers', OfferController::class);
Route::apiResource('fees', \App\Http\Controllers\FeeController::class)->only(['index', 'show', 'update']);
Route::apiResource('payments', \App\Http\Controllers\PaymentController::class)->only(['index', 'store']);

Route::get('/expenses/analytics', [\App\Http\Controllers\ExpenseController::class, 'analytics']);
Route::apiResource('expenses', \App\Http\Controllers\ExpenseController::class);

Route::prefix('settings')->group(function () {
    Route::get('/profile', [\App\Http\Controllers\SettingController::class, 'getProfile']);
    Route::post('/profile', [\App\Http\Controllers\SettingController::class, 'updateProfile']);
    Route::get('/gemini', [\App\Http\Controllers\GeminiController::class, 'getConfig']);
    Route::post('/test-gemini', [\App\Http\Controllers\GeminiController::class, 'updateAndTest']);
});

Route::post('/chat', [\App\Http\Controllers\GeminiController::class, 'chat']);
