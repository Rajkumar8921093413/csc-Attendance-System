# Role-Based Access Control (RBAC) Architecture

This document outlines the complete Role-Based Access Control (RBAC) implementation across the frontend (React/TypeScript) and backend (Laravel) of the CSC Attendance System.

---

## 1. Database Schema

The RBAC system relies on three primary tables to manage users, roles, and granular permissions per module.

1.  **`users` table:**
    *   Contains a `role_id` foreign key that references the `roles` table.
2.  **`roles` table (`Role` model):**
    *   `id` (Primary Key)
    *   `role_name` (e.g., 'Super Admin', 'Admin', 'Staff')
3.  **`role_permissions` table (`RolePermission` model):**
    *   `id` (Primary Key)
    *   `role_id` (Foreign Key -> `roles.id`)
    *   `module_name` (String: maps to frontend modules like 'students', 'courses', 'attendance')
    *   `can_view` (Boolean)
    *   `can_add` (Boolean)
    *   `can_edit` (Boolean)
    *   `can_delete` (Boolean)

---

## 2. Backend Implementation (Laravel)

The backend enforces security by verifying authentication and ensuring the user's role possesses the correct permissions for the requested route and action.

### 2.1 The `CheckPermission` Middleware
The core of the backend RBAC is the `CheckPermission.php` middleware.
*   **Location:** `api_csc/app/Http/Middleware/CheckPermission.php`
*   **Logic:**
    1.  Verifies the user is authenticated.
    2.  Eager loads the user's role and all associated permissions (`$user->loadMissing('role.permissions')`).
    3.  **Super Admin Bypass:** Immediately allows the request if `$user->role->role_name === 'Super Admin'`.
    4.  Loops through the user's permissions to find a match for the requested `module_name`.
    5.  Checks the specific action (`view`, `add`, `edit`, `delete`) against the module's boolean flags.
    6.  Returns a `403 Forbidden` JSON response if the permission is missing.

### 2.2 Route Protection
API routes are protected by appending the middleware with specific parameters.
*   **Location:** `api_csc/routes/api.php`
*   **Example Usage:**
    ```php
    // Requires 'view' permission for 'students' module
    Route::get('/', [StudentController::class, 'index'])->middleware('check.permission:students,view');
    
    // Requires 'add' permission for 'students' module
    Route::post('/', [StudentController::class, 'store'])->middleware('check.permission:students,add');
    ```

### 2.3 Roles Management
The `RoleController.php` handles CRUD operations for roles and permissions.
*   Uses `DB::beginTransaction()` to ensure `Role` and `RolePermission` entries are saved/updated atomically.
*   Prevents deletion of the 'Super Admin' role and any roles that are currently assigned to users.

---

## 3. Frontend Implementation (React)

The frontend consumes the RBAC system to conditionally render UI components, hide navigation links, and restrict specific actions.

### 3.1 State Management
*   When a user logs in, the backend returns the `user` object (which includes their nested `role` and `permissions` array).
*   This user object is saved to `sessionStorage` (`csc_current_user`) and loaded into the `currentUser` React state in `App.tsx`.

### 3.2 Dynamic Sidebar Navigation
The sidebar strictly follows the dynamic permissions to render menu items.
*   **Location:** `admin_csc/src/components/Sidebar.tsx`
*   **Logic:** Uses a `hasPermission(moduleName)` helper function.
    ```typescript
    const hasPermission = (moduleName: string) => {
      if (currentUser?.role === 'Super Admin') return true;
      if (!currentUser?.permissions) return false;
      const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
      return perm?.can_view === 1 || perm?.can_view === true;
    };
    ```
*   Only renders sidebar items (e.g., "Students Directory", "Courses Catalog") if `hasPermission('students')` or `hasPermission('courses')` evaluates to true.

### 3.3 Roles Manager UI
A dedicated UI for Super Admins to create and manage roles.
*   **Location:** `admin_csc/src/components/RolesManager.tsx`
*   **Features:** Provides a matrix of checkboxes to assign View, Add, Edit, and Delete permissions across all available static modules (`dashboard`, `kiosk`, `students`, `attendance`, `staff`, etc.).
*   **Protections:** Prevents UI modifications or deletion of the 'Super Admin' role.

### 3.4 Hardcoded Fallbacks & Specific Role Checks
While the system is designed around dynamic permissions, there are instances of hardcoded role checks in the frontend for specific, critical restrictions:
*   **App.tsx routing fallback:** An effect actively redirects users with the role of exactly `'Staff'` to the dashboard if they attempt to manipulate their `activeTab` to restricted areas like `['staff', 'fees', 'settings']`.
*   **Specific Button Restrictions:** Some action buttons have hardcoded restrictions. For example, adding or editing a course in `App.tsx` explicitly checks:
    ```typescript
    if (currentUser?.role !== 'Admin') {
      triggerToast('Only administrators can add new courses.', 'info');
      return;
    }
    ```
    *(Note: This might be slightly conflicting with the dynamic 'Super Admin' bypass and should be reviewed to ensure consistency).*
