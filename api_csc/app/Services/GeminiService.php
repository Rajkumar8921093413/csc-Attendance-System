<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use App\Models\Setting;
use Exception;

class GeminiService
{
    /**
     * Connect to Gemini API and generate content based on the chat history.
     *
     * @param array $contents
     * @param array|null $tools
     * @return array
     */
    public function generateContent(array $contents, array $tools = null)
    {
        try {
            // Get the settings from the database
            $settings = Setting::first();
            
            $apiKeysToTry = json_decode($settings->gemini_api_key, true);
            if (!is_array($apiKeysToTry)) {
                $apiKeysToTry = !empty($settings->gemini_api_key) ? [$settings->gemini_api_key] : [];
            }

            if (empty($apiKeysToTry)) {
                return ['success' => false, 'message' => 'Gemini API Key is missing in settings.'];
            }

            // Force gemini-2.5-flash which is the free-tier supported fast model, ignoring pro which hits quota limits
            $modelsToTry = [
                'gemini-2.5-flash',
                'gemini-3.5-flash',
                'gemini-2.5-pro',
                'gemini-1.5-flash-latest',
                'gemini-1.5-pro-latest'
            ];

            $maxTokens = 2048;
            $temperature = 0.7;

            // Get full database schema and cache it for 1 hour to avoid repeated DB calls
            $dbSchema = \Illuminate\Support\Facades\Cache::remember('full_db_schema', 3600, function () {
                $schemaStr = "DATABASE SCHEMA:\n";
                $tablesData = \Illuminate\Support\Facades\Schema::getTables();
                foreach ($tablesData as $t) {
                    $tableName = $t['name'];
                    // Skip internal Laravel tables to save tokens
                    if (in_array($tableName, ['migrations', 'failed_jobs', 'personal_access_tokens', 'password_reset_tokens', 'sessions', 'cache', 'cache_locks', 'jobs', 'job_batches'])) continue;
                    $columns = \Illuminate\Support\Facades\Schema::getColumnListing($tableName);
                    $schemaStr .= "- Table: {$tableName} (Columns: " . implode(', ', $columns) . ")\n";
                }
                return $schemaStr;
            });

            // Prepare the payload
            $currentDateTime = now()->format('Y-m-d h:i A');
            $payload = [
                "systemInstruction" => [
                    "role" => "system",
                    "parts" => [
                        ["text" => "You are the strictly scoped csc computer education Personal AI Assistant for the attendance and management system. The current date and time is {$currentDateTime}. You have access to the full database schema. \n\n{$dbSchema}\n\nCRITICAL RULES:\n1. You MUST ONLY answer questions related to csc computer education, its students, staff, attendance, batches, courses, packages, fees, or reports based on the database schema.\n2. If the user asks general knowledge questions, coding questions, or anything outside the scope of managing this academy, you MUST politely refuse and say 'I am the csc computer education Personal AI. I can only assist you with managing this institute.'\n3. When asked for any report or data, IMMEDIATELY use the `execute_read_query` tool to run a SQL SELECT query to get live data. Do not make up data. Keep answers concise and professional.\n4. **CRITICAL UI RULE**: When outputting any structured data, lists, or reports (like staff lists, student records, fee details), you MUST ALWAYS format your response as a Markdown Table. DO NOT use bullet points for lists of entities. Always use table format."]
                    ]
                ],
                "contents" => $contents,
                "generationConfig" => [
                    "temperature" => $temperature,
                    "maxOutputTokens" => $maxTokens,
                ]
            ];
            
            if (!empty($tools)) {
                $payload['tools'] = $tools;
            }

            $response = null;
            $primaryErrorData = null;
            $primaryStatus = null;

            foreach ($modelsToTry as $modelIndex => $modelName) {
                $modelSuccess = false;
                
                foreach ($apiKeysToTry as $keyIndex => $apiKey) {
                    $url = "https://generativelanguage.googleapis.com/v1beta/models/{$modelName}:generateContent?key={$apiKey}";
                    
                    $response = Http::timeout(120)->withHeaders([
                        'Content-Type' => 'application/json',
                    ])->post($url, $payload);

                    if ($modelIndex === 0 && $keyIndex === 0 && !$response->successful()) {
                        $primaryErrorData = $response->json();
                        $primaryStatus = $response->status();
                    }

                    if ($response->successful()) {
                        $modelSuccess = true;
                        break; 
                    }

                    // If Quota Exceeded (429), try the NEXT API KEY
                    if ($response->status() === 429) {
                        continue; 
                    }

                    // If Model Not Found (404) or Server Busy (503), stop trying keys for this model and try the NEXT MODEL
                    if (in_array($response->status(), [503, 404])) {
                        break; 
                    }
                    
                    // Other errors (e.g. 400 Bad Request), just break and return
                    break;
                }

                if ($modelSuccess) {
                    break;
                }
            }

            if ($response && $response->successful()) {
                $data = $response->json();
                
                // Return the raw JSON so the controller can handle text or functionCall
                return ['success' => true, 'data' => json_encode($data)];
            }

            // Handle API errors
            $errorData = $primaryErrorData ?? ($response ? $response->json() : []);
            $errorMessage = $errorData['error']['message'] ?? 'Failed to connect to Gemini API. Quota exceeded or models unavailable.';
            $status = $primaryStatus ?? ($response ? $response->status() : 500);

            return ['success' => false, 'message' => $errorMessage, 'status' => $status];

        } catch (Exception $e) {
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }
}
