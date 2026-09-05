# csc computer education AI Assistant Architecture Document

This document explains the complete internal working logic, data flow, and architecture of the AI Assistant integrated into the csc computer education Management System.

## 1. System Overview
The AI Assistant is an autonomous, tool-augmented chatbot powered by Google Gemini. It is tightly integrated into the live database. Unlike standard chatbots, this AI is aware of your entire database schema and can write its own SQL queries on-the-fly to answer complex data questions.

---

## 2. Frontend Flow (`ChatWidget.tsx`)
1. **User Interaction**: The user opens the Chat Widget (floating at the bottom right) and types a message.
2. **Payload Construction**: When "Send" is clicked, the React component collects:
   - The user's new message.
   - The previous chat history (to maintain conversational context).
   - The user's geolocation (if enabled).
3. **API Request**: It sends a `POST` request to the backend route `/api/chat`.
4. **Markdown & Tables**: When the backend responds, the widget renders the text using Markdown. If the AI returns a Table, the widget automatically attaches "Copy" and "Download Excel (CSV)" buttons to the table for easy reporting.

---

## 3. Backend Controller (`GeminiController.php`)
This is the "Brain Controller". It acts as the middleman between your application, your database, and the Gemini AI server.

1. **Context Building**: It receives the chat history and formats it into the specific JSON structure required by Google's API (`role: user/model`, `parts: text`).
2. **Tool Injection**: It fetches the list of available "Tools" (functions the AI can run) from the `AIToolsService` and attaches them to the request.
3. **The Autonomous Loop (Max 5 Steps)**:
   - It sends the request to `GeminiService`.
   - If the AI responds with a standard text message, the loop breaks and sends the message back to the frontend.
   - **If the AI decides it needs data**, it responds with a `functionCall` (e.g., "I need to run a SQL query").
   - The controller pauses, intercepts the function call, and actually executes the requested function on your server via `AIToolsService`.
   - It then takes the output (e.g., the raw database rows), appends it to the chat history as a `functionResponse`, and sends it *back* to the AI.
   - The AI reads the database rows and finally generates a human-readable text response.

---

## 4. The Core AI Engine (`GeminiService.php`)
This service handles the actual HTTP requests to Google's servers. It has several advanced features built-in:

### A. Dynamic Database Schema Injection
Every time a chat is initiated, the service scans your entire MySQL database and generates a text map of all tables and columns (skipping internal Laravel tables). This schema is injected directly into the AI's "System Instruction", so the AI inherently knows exactly what tables and columns exist.

### B. Strict System Prompting
The AI is given a very strict persona:
> *"You are the strictly scoped csc computer education Personal AI... You MUST ONLY answer questions related to csc computer education... If asked for any report, IMMEDIATELY use the execute_read_query tool... ALWAYS format your response as a Markdown Table."*

### C. Auto-Failover & Multi-Key Support
If you reach the rate limit (Quota Exceeded 429) for the free Gemini API, the system automatically loops through any other API keys you have stored in the settings database. It also falls back through different model versions (`2.5-flash`, `3.5-flash`, `1.5-pro`) to ensure the chat never goes down.

---

## 5. AI Tools (`AIToolsService.php`)
This is what makes the AI powerful. Instead of just answering text, it can execute code. Currently, it has two tools:

1. `get_absent_students`: A hardcoded function to find students who missed attendance on a specific date.
2. `execute_read_query`: **The Master Tool**. Because the AI knows your database schema, it can write a custom `SELECT` SQL query, pass it to this tool, and read the results. 
   - *Security Check*: This tool has a built-in safety mechanism that only allows `SELECT` or `SHOW` queries. If the AI hallucinates and tries to `DROP TABLE` or `UPDATE`, the system blocks it.
