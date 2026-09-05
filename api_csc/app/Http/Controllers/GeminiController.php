<?php

namespace App\Http\Controllers;

use App\Services\GeminiService;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class GeminiController extends Controller
{
    protected $geminiService;

    public function __construct(GeminiService $geminiService)
    {
        $this->geminiService = $geminiService;
    }

    /**
     * Get Gemini settings.
     *
     * @return \Illuminate\Http\JsonResponse
     */
    public function getConfig()
    {
        $settings = Setting::first();
        if (!$settings) {
            return response()->json(['gemini_api_keys' => []]);
        }

        // Try decoding as JSON array
        $keys = json_decode($settings->gemini_api_key, true);
        
        if (!is_array($keys)) {
            // If it's a single string (legacy), convert to array
            $keys = !empty($settings->gemini_api_key) ? [$settings->gemini_api_key] : [];
        }

        return response()->json(['gemini_api_keys' => $keys]);
    }

    /**
     * Update Gemini settings and test the connection.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function updateAndTest(Request $request)
    {
        try {
            // Update the settings first
            $settings = Setting::first();
            if (!$settings) {
                $settings = new Setting();
                $settings->institute_name = 'csc computer education'; // Default value to prevent NOT NULL constraint error
            }

            if ($request->has('gemini_api_keys') && is_array($request->gemini_api_keys)) {
                $settings->gemini_api_key = json_encode($request->gemini_api_keys);
            }
            if ($request->has('gemini_model')) {
                $settings->gemini_model = $request->gemini_model;
            }
            if ($request->has('gemini_max_tokens')) {
                $settings->gemini_max_tokens = $request->gemini_max_tokens;
            }
            if ($request->has('gemini_temperature')) {
                $settings->gemini_temperature = $request->gemini_temperature;
            }
            
            $settings->save();

            // Test connection using a simple prompt
            $contents = [
                [
                    "role" => "user",
                    "parts" => [["text" => "Hello, this is a test ping. Respond with 'Connection Successful! AI is Online.' and nothing else."]]
                ]
            ];
            
            // Pass the API keys to GeminiService for the test request (it will pick the first one)
            $keys = $request->has('gemini_api_keys') ? $request->gemini_api_keys : [];
            $apiKeyToTest = count($keys) > 0 ? $keys[0] : null;

            if (empty($apiKeyToTest)) {
                return response()->json(['success' => false, 'message' => 'No API key provided.'], 400);
            }

            // We must mock the api key parameter to pass it to the service if needed,
            // but the service loads from the database Settings::first(). Since we just saved it, it will load it correctly.
            $result = $this->geminiService->generateContent($contents);

            if ($result['success']) {
                $data = json_decode($result['data'], true);
                $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? 'Success';
                return response()->json([
                    'status' => 'success',
                    'message' => 'Connection successful!',
                    'ai_response' => $text
                ], 200);
            }

            return response()->json([
                'status' => 'error',
                'message' => $result['message']
            ], 400);

        } catch (\Exception $e) {
            Log::error('Gemini Test Error: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Internal server error while connecting to AI.'
            ], 500);
        }
    }

    /**
     * Handle chat messages from the floating widget.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function chat(Request $request)
    {
        // Increase maximum execution time to 150 seconds (2.5 minutes)
        // This is necessary because Gemini API multi-turn function calls can take a long time,
        // and we don't want PHP (or artisan serve) to drop the connection prematurely.
        set_time_limit(150);

        try {
            $history = $request->input('history', []);
            $message = $request->input('message');
            $location = $request->input('location');

            if (empty($message)) {
                return response()->json(['status' => 'error', 'message' => 'Message is required.'], 400);
            }

            // If location exists, prepend it as context to the current message
            if (!empty($location)) {
                $message = "[System Note: The user's current live location is '{$location}'. Use this context if their query implies a location-based answer.]\n\n" . $message;
            }

            // Build the contents array for Gemini
            $contents = [];
            foreach ($history as $msg) {
                // Gemini roles are 'user' and 'model'
                $role = $msg['role'] === 'user' ? 'user' : 'model';
                $contents[] = [
                    "role" => $role,
                    "parts" => [["text" => $msg['content']]]
                ];
            }

            // Add the current user message
            $contents[] = [
                "role" => "user",
                "parts" => [["text" => $message]]
            ];

            $aiToolsService = app(\App\Services\AIToolsService::class);
            $tools = $aiToolsService->getToolsDeclaration();

            // Initial API call
            $result = $this->geminiService->generateContent($contents, $tools);

            if (!$result['success']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $result['message']
                ], 400);
            }

            // Allow up to 5 function calls in a single turn to prevent infinite loops
            $maxLoops = 5;
            $loopCount = 0;

            while ($loopCount < $maxLoops) {
                $loopCount++;
                
                $data = json_decode($result['data'], true);
                $part = $data['candidates'][0]['content']['parts'][0] ?? null;

                // If it's a function call, execute it and loop again
                if (isset($part['functionCall'])) {
                    $functionCall = $part['functionCall'];
                    $functionName = $functionCall['name'];
                    $functionArgs = $functionCall['args'] ?? [];

                    // Execute the backend tool
                    $toolResponseData = $aiToolsService->executeTool($functionName, $functionArgs);

                    // Append the AI's EXACT request to context (preserves thought_signature, etc.)
                    $modelParts = $data['candidates'][0]['content']['parts'];
                    
                    // We must ensure args is an object for each functionCall in the parts array
                    foreach ($modelParts as &$mPart) {
                        if (isset($mPart['functionCall']) && empty($mPart['functionCall']['args'])) {
                            $mPart['functionCall']['args'] = new \stdClass();
                        }
                    }
                    
                    $contents[] = [
                        "role" => "model",
                        "parts" => $modelParts
                    ];

                    // Append the Tool's response back to context
                    $contents[] = [
                        "role" => "function",
                        "parts" => [
                            [
                                "functionResponse" => [
                                    "name" => $functionName,
                                    "response" => [
                                        "name" => $functionName,
                                        "content" => $toolResponseData
                                    ]
                                ]
                            ]
                        ]
                    ];

                    // Call Gemini again
                    $result = $this->geminiService->generateContent($contents, $tools);
                    
                    if (!$result['success']) {
                        return response()->json(['status' => 'error', 'message' => 'Error generating response: ' . ($result['message'] ?? 'Unknown error')], 400);
                    }
                    
                    continue; // Go to next loop iteration to check if it's ANOTHER function call or final text
                }

                // If no function call, it's a standard text response. Break and return.
                $textResponse = $part['text'] ?? 'Sorry, I could not understand that.';
                return response()->json([
                    'status' => 'success',
                    'response' => $textResponse
                ], 200);
            }

            return response()->json(['status' => 'error', 'message' => 'AI reached maximum thinking steps.'], 400);

        } catch (\Exception $e) {
            Log::error('Gemini Chat Error: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to process chat message.'
            ], 500);
        }
    }
}
