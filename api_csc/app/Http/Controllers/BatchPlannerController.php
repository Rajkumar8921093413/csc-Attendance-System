<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Batch;
use App\Models\Course;
use App\Models\Package;
use App\Models\Staff;
use App\Models\Student;
use App\Models\StudentCourseProgress;
use App\Services\WhatsAppService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class BatchPlannerController extends Controller
{
    /**
     * Return all courses, packages, eligible staff, active/upcoming batches,
     * optional completed batches, and active students with course progress.
     */
    public function bootstrap(Request $request)
    {
        $includeCompleted = $request->boolean('include_completed', false);

        $courses = Course::select('id', 'course_name', 'duration', 'total_hours', 'level', 'status')
            ->orderBy('course_name', 'asc')
            ->get();

        $packages = Package::select('id', 'package_name', 'status')
            ->with('courses:id,course_name')
            ->orderBy('package_name', 'asc')
            ->get();

        $staff = Staff::select('id', 'name', 'staff_code', 'designation', 'department', 'mobile', 'status', 'shift_time_from', 'shift_time_to')
            ->whereRaw("LOWER(COALESCE(status, 'active')) = 'active'")
            ->with([
                'courses:id,course_name',
                'batches' => function ($q) {
                    $q->whereIn('status', ['Active', 'Upcoming', 'active', 'upcoming'])
                        ->with('course:id,course_name')
                        ->orderBy('start_time', 'asc');
                },
            ])
            ->orderBy('name', 'asc')
            ->get();

        $batchStatuses = $includeCompleted
            ? ['Active', 'Upcoming', 'Completed', 'active', 'upcoming', 'completed']
            : ['Active', 'Upcoming', 'active', 'upcoming'];

        $batches = Batch::with([
                'course:id,course_name',
                'trainer:id,name,staff_code,designation',
                'students:id,first_name,last_name,student_code,enrollment_no,common_ent_no,mobile,package_id,status',
            ])
            ->whereIn('status', $batchStatuses)
            ->orderBy('start_time', 'asc')
            ->orderBy('id', 'desc')
            ->get();

        $progressRows = Schema::hasTable('student_course_progress')
            ? StudentCourseProgress::all()->groupBy(fn ($row) => $row->student_id . ':' . $row->course_id)
            : collect();

        $batches->each(function (Batch $batch) use ($progressRows) {
            $batch->students->each(function (Student $stu) use ($batch, $progressRows) {
                $key = $stu->id . ':' . $batch->course_id;
                $prog = $progressRows->get($key)?->first();
                $stu->setAttribute('course_progress_status', $prog?->status ?? 'in_progress');
                $stu->setAttribute('course_completed_at', $prog?->completed_at?->toISOString());
            });
        });

        $pendingStudents = Student::select(
                'id',
                'first_name',
                'last_name',
                'student_code',
                'enrollment_no',
                'common_ent_no',
                'mobile',
                'package_id',
                'status',
                'category'
            )
            ->whereRaw("LOWER(COALESCE(status, 'Active')) = 'active'")
            ->with([
                'package:id,package_name',
                'package.courses:id,course_name',
                'batches' => function ($q) {
                    $q->select('batches.id', 'batch_name', 'course_id', 'trainer_id', 'start_date', 'end_date', 'start_time', 'end_time', 'status')
                        ->with(['trainer:id,name', 'course:id,course_name'])
                        ->whereIn('status', ['Active', 'Upcoming', 'active', 'upcoming']);
                },
                'courseProgress',
            ])
            ->orderBy('first_name', 'asc')
            ->get();

        return response()->json([
            'courses' => $courses,
            'packages' => $packages,
            'staff' => $staff,
            'batches' => $batches,
            'pending_students' => $pendingStudents,
        ]);
    }

    /**
     * Save/update multiple staged batches atomically inside a transaction
     * and notify newly added students via WhatsApp after commit.
     */
    public function publish(Request $request, WhatsAppService $whatsApp)
    {
        $validated = $request->validate([
            'send_whatsapp' => 'nullable|boolean',
            'batches' => 'required|array|min:1',
            'batches.*.id' => 'nullable|integer|exists:batches,id',
            'batches.*.batch_name' => 'required|string|max:255',
            'batches.*.course_id' => 'required|integer|exists:courses,id',
            'batches.*.trainer_id' => 'required|integer|exists:staff,id',
            'batches.*.room_name' => 'nullable|string|max:100',
            'batches.*.start_date' => 'required|date',
            'batches.*.end_date' => 'nullable|date|after_or_equal:batches.*.start_date',
            'batches.*.start_time' => 'required|string',
            'batches.*.end_time' => 'required|string',
            'batches.*.max_students' => 'required|integer|min:1',
            'batches.*.status' => 'nullable|string|in:Active,Completed,Upcoming,Cancelled',
            'batches.*.student_ids' => 'nullable|array',
            'batches.*.student_ids.*' => 'integer|exists:students,id',
        ]);

        $sendWhatsapp = $request->boolean('send_whatsapp', true);
        $incomingBatches = $validated['batches'];

        // Collect existing IDs being edited so DB overlap check ignores batches updated in this same publish call
        $updatingIds = array_values(array_filter(array_map(
            fn ($item) => !empty($item['id']) ? (int) $item['id'] : null,
            $incomingBatches
        )));

        // Validate intra-payload time sanity & trainer double-booking before writing
        $activeIncomingSlots = [];
        foreach ($incomingBatches as $idx => $item) {
            $startNorm = $this->normalizeTime($item['start_time']);
            $endNorm = $this->normalizeTime($item['end_time']);
            if ($startNorm >= $endNorm) {
                return response()->json([
                    'message' => "Batch \"{$item['batch_name']}\" has end time earlier than or equal to start time.",
                ], 422);
            }

            $status = $item['status'] ?? 'Active';
            if (in_array($status, ['Completed', 'Cancelled'], true)) {
                continue;
            }

            $startDate = Carbon::parse($item['start_date'])->toDateString();
            $endDate = !empty($item['end_date'])
                ? Carbon::parse($item['end_date'])->toDateString()
                : Carbon::parse($startDate)->addDays(30)->toDateString();
            $trainerId = (int) $item['trainer_id'];

            // Check against other staged slots for same trainer in this request
            foreach ($activeIncomingSlots as $other) {
                if ($other['trainer_id'] !== $trainerId) {
                    continue;
                }
                if ($this->rangesOverlap($startDate, $endDate, $other['start_date'], $other['end_date'])
                    && $this->timesOverlap($startNorm, $endNorm, $other['start_time'], $other['end_time'])
                ) {
                    $trainerName = Staff::where('id', $trainerId)->value('name') ?: "Staff #{$trainerId}";
                    return response()->json([
                        'message' => "Trainer overlap for {$trainerName}: \"{$item['batch_name']}\" ({$startNorm}-{$endNorm}) overlaps with \"{$other['batch_name']}\" ({$other['start_time']}-{$other['end_time']}).",
                    ], 422);
                }
            }

            // Check against existing DB active/upcoming batches not in this publish batch
            $dbConflict = Batch::where('trainer_id', $trainerId)
                ->whereIn('status', ['Active', 'Upcoming', 'active', 'upcoming'])
                ->when(!empty($updatingIds), fn ($q) => $q->whereNotIn('id', $updatingIds))
                ->where('start_date', '<=', $endDate)
                ->where(function ($sub) use ($startDate) {
                    $sub->where('end_date', '>=', $startDate)->orWhereNull('end_date');
                })
                ->where('start_time', '<', $endNorm)
                ->where('end_time', '>', $startNorm)
                ->first();

            if ($dbConflict) {
                $trainerName = Staff::where('id', $trainerId)->value('name') ?: "Staff #{$trainerId}";
                return response()->json([
                    'message' => "Trainer {$trainerName} is already booked in \"{$dbConflict->batch_name}\" ({$dbConflict->start_time}-{$dbConflict->end_time}) during this date/time.",
                ], 422);
            }

            $activeIncomingSlots[] = [
                'idx' => $idx,
                'trainer_id' => $trainerId,
                'batch_name' => $item['batch_name'],
                'start_date' => $startDate,
                'end_date' => $endDate,
                'start_time' => $startNorm,
                'end_time' => $endNorm,
            ];
        }

        $txResult = DB::transaction(function () use ($incomingBatches, $request) {
            $savedBatches = [];
            $newAssignments = [];

            foreach ($incomingBatches as $item) {
                $startDate = Carbon::parse($item['start_date'])->toDateString();
                $endDate = !empty($item['end_date'])
                    ? Carbon::parse($item['end_date'])->toDateString()
                    : Carbon::parse($startDate)->addDays(30)->toDateString();

                $payload = [
                    'batch_name' => trim($item['batch_name']),
                    'course_id' => (int) $item['course_id'],
                    'trainer_id' => (int) $item['trainer_id'],
                    'room_name' => !empty($item['room_name']) ? trim($item['room_name']) : null,
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'start_time' => $this->normalizeTime($item['start_time']),
                    'end_time' => $this->normalizeTime($item['end_time']),
                    'max_students' => (int) $item['max_students'],
                    'status' => $item['status'] ?? 'Active',
                ];

                if (!empty($item['id'])) {
                    $batch = Batch::lockForUpdate()->findOrFail($item['id']);
                    $existingStudentIds = $batch->students()->pluck('students.id')->map(fn ($id) => (int) $id)->all();
                    $batch->update($payload);
                } else {
                    $existingStudentIds = [];
                    $batch = Batch::create($payload);
                }

                $studentIds = array_values(array_unique(array_filter(array_map('intval', $item['student_ids'] ?? []))));
                $batch->students()->sync($studentIds);

                $newlyAddedIds = array_values(array_diff($studentIds, $existingStudentIds));
                foreach ($newlyAddedIds as $stuId) {
                    $newAssignments[] = ['batch_id' => $batch->id, 'student_id' => $stuId];
                }

                // Track per-student course progress cleanly without reverting already-completed students
                foreach ($studentIds as $stuId) {
                    $progress = StudentCourseProgress::firstOrNew([
                        'student_id' => $stuId,
                        'course_id' => $batch->course_id,
                    ]);
                    if ($progress->status !== 'completed') {
                        $progress->batch_id = $batch->id;
                        $progress->status = 'in_progress';
                        $progress->save();
                    }
                }

                $savedBatches[] = $batch->fresh(['course:id,course_name', 'trainer:id,name', 'students:id,first_name,last_name,enrollment_no,mobile']);
            }

            if (Schema::hasTable('activity_logs')) {
                ActivityLog::create([
                    'user_id' => $request->user()?->id,
                    'module_name' => 'batches',
                    'action' => 'Published ' . count($savedBatches) . ' batch(es) via Batch Planner Studio (' . count($newAssignments) . ' new student assignments)',
                    'ip_address' => $request->ip(),
                ]);
            }

            return [$savedBatches, $newAssignments];
        });

        [$savedBatches, $newAssignments] = $txResult;

        $whatsappSummary = [
            'enabled' => $sendWhatsapp,
            'total_targets' => count($newAssignments),
            'sent' => 0,
            'skipped' => 0,
            'failed' => 0,
        ];

        if ($sendWhatsapp && !empty($newAssignments)) {
            $batchMap = collect($savedBatches)->keyBy('id');
            $studentMap = Student::whereIn('id', collect($newAssignments)->pluck('student_id')->unique()->all())->get()->keyBy('id');

            foreach ($newAssignments as $pair) {
                $b = $batchMap->get($pair['batch_id']);
                $s = $studentMap->get($pair['student_id']);
                if (!$b || !$s) {
                    continue;
                }
                $waRes = $whatsApp->sendBatchAssignmentNotice($s, $b, $request->user()?->id);
                if (($waRes['status'] ?? '') === 'sent') {
                    $whatsappSummary['sent']++;
                } elseif (($waRes['status'] ?? '') === 'skipped') {
                    $whatsappSummary['skipped']++;
                } else {
                    $whatsappSummary['failed']++;
                }
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Batches published successfully.',
            'batches' => $savedBatches,
            'newly_assigned_count' => count($newAssignments),
            'whatsapp_summary' => $whatsappSummary,
        ]);
    }

    /**
     * Toggle completion for one or many students in a batch and auto-close batch once 100% completed.
     */
    public function toggleCompletion(Request $request)
    {
        $validated = $request->validate([
            'batch_id' => 'required|integer|exists:batches,id',
            'student_ids' => 'required|array|min:1',
            'student_ids.*' => 'integer|exists:students,id',
            'completed' => 'required|boolean',
            'staff_id' => 'nullable|integer|exists:staff,id',
        ]);

        $result = DB::transaction(function () use ($validated, $request) {
            $batch = Batch::with('students:id')->lockForUpdate()->findOrFail($validated['batch_id']);
            $completed = (bool) $validated['completed'];
            $staffId = $validated['staff_id'] ?? $batch->trainer_id;

            foreach (array_unique($validated['student_ids']) as $stuId) {
                StudentCourseProgress::updateOrCreate(
                    [
                        'student_id' => (int) $stuId,
                        'course_id' => (int) $batch->course_id,
                    ],
                    [
                        'batch_id' => $batch->id,
                        'status' => $completed ? 'completed' : 'in_progress',
                        'completed_by_staff_id' => $completed ? $staffId : null,
                        'completed_at' => $completed ? now() : null,
                    ]
                );
            }

            $enrolledIds = $batch->students->pluck('id')->map(fn ($id) => (int) $id)->all();
            $totalStudents = count($enrolledIds);
            $completedCount = 0;

            if ($totalStudents > 0) {
                $completedCount = StudentCourseProgress::where('course_id', $batch->course_id)
                    ->whereIn('student_id', $enrolledIds)
                    ->where('status', 'completed')
                    ->count();
            }

            $batchAutoClosed = false;
            if ($totalStudents > 0 && $completedCount >= $totalStudents) {
                if (strtolower((string) $batch->status) !== 'completed') {
                    $batch->status = 'Completed';
                    $batch->save();
                    $batchAutoClosed = true;
                }
            } elseif (!$completed && strtolower((string) $batch->status) === 'completed') {
                $batch->status = 'Active';
                $batch->save();
            }

            if (Schema::hasTable('activity_logs') && $batchAutoClosed) {
                ActivityLog::create([
                    'user_id' => $request->user()?->id,
                    'module_name' => 'batches',
                    'action' => "Auto-closed batch {$batch->batch_name} (ID #{$batch->id}) after {$completedCount}/{$totalStudents} completions",
                    'ip_address' => $request->ip(),
                ]);
            }

            return [
                'batch_id' => $batch->id,
                'batch_status' => $batch->status,
                'batch_auto_closed' => $batchAutoClosed,
                'completed_count' => $completedCount,
                'total_students' => $totalStudents,
            ];
        });

        return response()->json([
            'success' => true,
            ...$result,
        ]);
    }

    /**
     * Manually trigger/resend WhatsApp batch schedule notices for a batch.
     */
    public function sendWhatsapp(Request $request, WhatsAppService $whatsApp)
    {
        $validated = $request->validate([
            'batch_id' => 'required|integer|exists:batches,id',
            'student_ids' => 'nullable|array',
            'student_ids.*' => 'integer|exists:students,id',
        ]);

        $batch = Batch::with(['course', 'trainer', 'students'])->findOrFail($validated['batch_id']);
        $targetStudents = !empty($validated['student_ids'])
            ? $batch->students->whereIn('id', array_map('intval', $validated['student_ids']))
            : $batch->students;

        $summary = ['total' => $targetStudents->count(), 'sent' => 0, 'skipped' => 0, 'failed' => 0];
        $results = [];

        foreach ($targetStudents as $stu) {
            $res = $whatsApp->sendBatchAssignmentNotice($stu, $batch, $request->user()?->id);
            $status = $res['status'] ?? 'failed';
            if ($status === 'sent') $summary['sent']++;
            elseif ($status === 'skipped') $summary['skipped']++;
            else $summary['failed']++;

            $results[] = [
                'student_id' => $stu->id,
                'name' => trim($stu->first_name . ' ' . $stu->last_name),
                'status' => $status,
                'error' => $res['error'] ?? null,
            ];
        }

        return response()->json([
            'success' => true,
            'summary' => $summary,
            'results' => $results,
        ]);
    }

    /**
     * Return package course checklist merged with completion progress and active batch info for one student.
     */
    public function studentCourseProgress(int|string $id)
    {
        $student = Student::with([
            'package:id,package_name',
            'package.courses:id,course_name,duration,total_hours',
            'batches' => function ($q) {
                $q->with('trainer:id,name')->orderByDesc('id');
            },
            'courseProgress.completedByStaff:id,name',
            'courseProgress.course:id,course_name',
        ])->findOrFail($id);

        $progressByCourse = $student->courseProgress->keyBy('course_id');
        $batchByCourse = $student->batches->keyBy('course_id');

        $packageCourses = $student->package?->courses ?? collect();
        $seenCourseIds = [];
        $items = [];

        foreach ($packageCourses as $course) {
            $seenCourseIds[(int) $course->id] = true;
            $prog = $progressByCourse->get($course->id);
            $batch = $batchByCourse->get($course->id);
            $status = $prog?->status ?: ($batch ? 'in_progress' : 'pending');

            $items[] = [
                'course_id' => (int) $course->id,
                'course_name' => $course->course_name,
                'duration' => $course->duration,
                'total_hours' => $course->total_hours,
                'status' => $status,
                'completed_at' => $prog?->completed_at?->toISOString(),
                'completed_by_staff_name' => $prog?->completedByStaff?->name,
                'batch_id' => $batch?->id ?? $prog?->batch_id,
                'batch_name' => $batch?->batch_name,
                'start_time' => $batch?->start_time,
                'end_time' => $batch?->end_time,
                'trainer_name' => $batch?->trainer?->name,
            ];
        }

        // Also include any extra tracked courses not in current package
        foreach ($progressByCourse as $courseId => $prog) {
            if (isset($seenCourseIds[(int) $courseId]) || !$prog->course) {
                continue;
            }
            $batch = $batchByCourse->get($courseId);
            $items[] = [
                'course_id' => (int) $courseId,
                'course_name' => $prog->course->course_name,
                'duration' => null,
                'total_hours' => null,
                'status' => $prog->status,
                'completed_at' => $prog->completed_at?->toISOString(),
                'completed_by_staff_name' => $prog->completedByStaff?->name,
                'batch_id' => $batch?->id ?? $prog->batch_id,
                'batch_name' => $batch?->batch_name,
                'start_time' => $batch?->start_time,
                'end_time' => $batch?->end_time,
                'trainer_name' => $batch?->trainer?->name,
            ];
        }

        return response()->json([
            'student_id' => (int) $student->id,
            'package_name' => $student->package?->package_name,
            'courses' => $items,
        ]);
    }

    private function normalizeTime(string $time): string
    {
        $trimmed = trim($time);
        if (preg_match('/^\d{2}:\d{2}$/', $trimmed)) {
            return $trimmed . ':00';
        }
        return strlen($trimmed) >= 8 ? substr($trimmed, 0, 8) : $trimmed;
    }

    private function rangesOverlap(string $aStart, string $aEnd, string $bStart, string $bEnd): bool
    {
        return $aStart <= $bEnd && $aEnd >= $bStart;
    }

    private function timesOverlap(string $aStart, string $aEnd, string $bStart, string $bEnd): bool
    {
        return $aStart < $bEnd && $aEnd > $bStart;
    }
}
