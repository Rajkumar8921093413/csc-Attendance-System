# Attendance Management System - Workspace Rules & Instructions

You are working on the Attendance Management System project. Please adhere to the following project-scoped constraints, workflows, and specifications:

## 1. Project Specifications Reference
Always refer to the project plan stored in [project_plan.md](file:///D:/Rajkumar%20Project/attendance%20management%20system/project_plan.md) for full module specifications, including:
- Page structures, field types, and conditional logic (e.g. School vs. College vs. Employee for students).
- User roles, dashboard cards, chart types, notifications, settings, and workflows.

## 2. Technical Stack & Conventions
- **Backend:** Laravel (API-only architecture, returning JSON responses).
  - Models are in `app/Models/`.
  - Database is SQLite (`database/database.sqlite`).
- **Database Schema Constraints:**
  - Foreign key constraints must be explicitly defined and handle cascades (e.g. `onDelete('cascade')` or `onDelete('set null')` where appropriate).
  - Do not use slashes (`/`) in column names. Map any slashes to underscores (e.g. `school_company` instead of `school/company`).
  - Table and model names must strictly match the created Eloquent configurations:
    - User table / User model (`User.php`)
    - Role table / Role model (`Role.php`)
    - Role permissions / RolePermission model (`RolePermission.php`)
    - Course / Course model (`Course.php`)
    - Course Topic / CourseTopic model (`CourseTopic.php`)
    - Package / Package model (`Package.php`)
    - Package Course / PackageCourse model (`PackageCourse.php`)
    - Student / Student model (`Student.php`)
    - Student Document / StudentDocument model (`StudentDocument.php`)
    - Student Sibling / StudentSibling model (`StudentSibling.php`)
    - Staff / Staff model (Uses custom table name `staff` inside `Staff.php`)
    - Batch / Batch model (`Batch.php`)
    - Batch Student / BatchStudent model (`BatchStudent.php`)
    - Student Attendance / StudentAttendance model (custom table `student_attendance` in `StudentAttendance.php`)
    - Staff Attendance / StaffAttendance model (custom table `staff_attendance` in `StaffAttendance.php`)
    - Fee / Fee model (`Fee.php`)
    - Payment / Payment model (`Payment.php`)
    - Notification / Notification model (`Notification.php`)
    - Setting / Setting model (`Setting.php`)
    - Activity Log / ActivityLog model (`ActivityLog.php`)

## 3. UI/UX & Formatting Guidelines
- Ensure all screens look premium, dynamic, and clean (incorporating modern color palettes, consistent cards, micro-animations, and glassmorphism elements).
- Do not use placeholder content or generic default stylings when building pages or elements.
