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

Route::get('/students', [StudentController::class, 'index']);
Route::get('/students/{id}', [StudentController::class, 'show']);
Route::put('/students/{id}', [StudentController::class, 'update']);

Route::get('/courses', [CourseController::class, 'index']);
Route::post('/courses', [CourseController::class, 'store']);
Route::put('/courses/{id}', [CourseController::class, 'update']);

Route::get('/staff', [StaffController::class, 'index']);
Route::post('/staff', [StaffController::class, 'store']);
Route::put('/staff/{id}', [StaffController::class, 'update']);
Route::get('/staff/{id}', [StaffController::class, 'show']);

Route::get('/packages', [PackageController::class, 'index']);
Route::post('/packages', [PackageController::class, 'store']);
Route::put('/packages/{id}', [PackageController::class, 'update']);
Route::get('/packages/{id}', [PackageController::class, 'show']);
Route::get('/packages/{id}/students', [PackageStudentController::class, 'index']);

Route::post('/students', [StudentController::class, 'store']);
Route::apiResource('batches', BatchController::class);
Route::apiResource('offers', OfferController::class);
Route::apiResource('fees', \App\Http\Controllers\FeeController::class)->only(['index', 'show', 'update']);
Route::apiResource('payments', \App\Http\Controllers\PaymentController::class)->only(['index', 'store']);

Route::get('/expenses/analytics', [\App\Http\Controllers\ExpenseController::class, 'analytics']);
Route::apiResource('expenses', \App\Http\Controllers\ExpenseController::class);

Route::prefix('settings')->group(function () {
    Route::get('/gemini', [\App\Http\Controllers\GeminiController::class, 'getConfig']);
    Route::post('/test-gemini', [\App\Http\Controllers\GeminiController::class, 'updateAndTest']);
});

Route::post('/chat', [\App\Http\Controllers\GeminiController::class, 'chat']);
