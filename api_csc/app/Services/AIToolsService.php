<?php

namespace App\Services;

use App\Models\StudentAttendance;
use App\Models\Student;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class AIToolsService
{
    /**
     * Get the available tools for Gemini.
     *
     * @return array
     */
    public function getToolsDeclaration()
    {
        return [
            [
                "function_declarations" => [
                    [
                        "name" => "get_absent_students",
                        "description" => "Get the list of absent students for a specific date or today if no date is provided. Returns the student names and their batches.",
                        "parameters" => [
                            "type" => "OBJECT",
                            "properties" => [
                                "date" => [
                                    "type" => "STRING",
                                    "description" => "The date in YYYY-MM-DD format to check for absentees. If not provided, defaults to today."
                                ]
                            ]
                        ]
                    ],
                    [
                        "name" => "execute_read_query",
                        "description" => "Execute a raw SQL SELECT query to retrieve data from the database.",
                        "parameters" => [
                            "type" => "OBJECT",
                            "properties" => [
                                "query" => [
                                    "type" => "STRING",
                                    "description" => "The SQL SELECT query to execute. MUST be a SELECT query."
                                ]
                            ],
                            "required" => ["query"]
                        ]
                    ]
                ]
            ]
        ];
    }

    /**
     * Execute a tool by name with given arguments.
     *
     * @param string $name
     * @param array $args
     * @return array
     */
    public function executeTool(string $name, array $args = [])
    {
        try {
            switch ($name) {
                case 'get_absent_students':
                    return $this->getAbsentStudents($args);
                case 'execute_read_query':
                    return $this->executeReadQuery($args);
                default:
                    return ["error" => "Tool '$name' not found."];
            }
        } catch (\Exception $e) {
            Log::error("Tool execution failed: " . $e->getMessage());
            return ["error" => "Failed to execute tool due to server error: " . $e->getMessage()];
        }
    }

    /**
     * Execute a raw SELECT query safely.
     */
    private function executeReadQuery(array $args)
    {
        $query = $args['query'] ?? '';
        
        if (empty($query)) {
            return ["error" => "SQL query is empty."];
        }

        // Extremely basic safety check to prevent accidental destructive queries
        $queryUpper = strtoupper(trim($query));
        if (strpos($queryUpper, 'SELECT') !== 0 && strpos($queryUpper, 'SHOW') !== 0) {
            return ["error" => "Only SELECT or SHOW queries are allowed for safety."];
        }
        
        // Prevent stacking queries
        if (strpos($query, ';') !== false && strpos($query, ';') !== strlen(trim($query)) - 1) {
            return ["error" => "Multiple queries are not allowed."];
        }

        try {
            // Limit the result size to avoid token overflow
            if (stripos($queryUpper, 'LIMIT') === false) {
                $query = trim($query);
                if (substr($query, -1) === ';') {
                    $query = substr($query, 0, -1);
                }
                $query .= ' LIMIT 50'; // Default limit
            }
            
            $results = \Illuminate\Support\Facades\DB::select($query);
            
            if (empty($results)) {
                return ["message" => "No records found."];
            }

            return ["data" => $results];
        } catch (\Exception $e) {
            return ["error" => "SQL Error: " . $e->getMessage()];
        }
    }

    /**
     * Get absent students for a given date.
     *
     * @param array $args
     * @return array
     */
    private function getAbsentStudents(array $args)
    {
        $dateStr = $args['date'] ?? null;
        if ($dateStr) {
            try {
                $date = Carbon::parse($dateStr)->format('Y-m-d');
            } catch (\Exception $e) {
                $date = Carbon::today()->format('Y-m-d');
            }
        } else {
            $date = Carbon::today()->format('Y-m-d');
        }

        // Logic to get absentees.
        $absences = StudentAttendance::with(['student', 'batch'])
            ->whereDate('attendance_date', $date)
            ->where('status', 'Absent')
            ->get();

        if ($absences->isEmpty()) {
            return ["message" => "No students marked as absent on $date."];
        }

        $result = [];
        foreach ($absences as $record) {
            $result[] = [
                "student_name" => $record->student ? $record->student->first_name . ' ' . $record->student->last_name : 'Unknown',
                "batch_name" => $record->batch ? $record->batch->name : 'No Batch',
                "date" => $date
            ];
        }

        return ["absent_students" => $result];
    }
}
