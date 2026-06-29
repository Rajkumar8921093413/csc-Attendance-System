# Attendance Management System - Complete Project Plan

This document contains the complete project specification, user roles, page flows, system modules, and database mappings.

---

## 🏠 System Navigation & Flow

### Sidebar Navigation Layout
- 🏠 **Dashboard**
  - Overview
- 👨🎓 **Students**
  - Student List
  - Add Student
  - Student Attendance
  - Student Reports
- 👨🏫 **Staff**
  - Staff List
  - Add Staff
  - Staff Attendance
  - Permissions
- 📚 **Courses**
  - Course List
  - Course Topics
- 📦 **Packages**
- 🏫 **Batches**
- 📅 **Timetable**
- 💰 **Fees**
- 📈 **Reports**
- 📢 **Notifications**
- ⚙ **Settings**
- 👤 **Profile**
- 🚪 **Logout**

---

## 👨💼 User Roles & Permissions

1. **Admin (Full Access)**
   - Create staff accounts.
   - Configure/manage staff permissions.
   - Add/edit/delete courses, topics, and packages.
   - Manage student admissions, package selections, and batch assignments.
   - Manage fee configurations, record payments, and view revenue summaries.
   - Access all reports and settings.

2. **Staff (Restricted Access)**
   - Access modules permitted by Admin (configured dynamically).
   - *Example default permissions:* Dashboard, Students, Attendance, Batch, Reports (View Only).

---

## 🔐 Modules Detail

### 1. Login Module
- Login Page (Admin & Staff)
- Forgot Password Page
- Reset Password Page

### 2. Dashboard
- **Metric Cards:**
  - Total Students & Active Students
  - Total Staff
  - Attendance: Present Students, Absent Students, Present Staff
  - Batches: Running Batches
  - Academic: Total Courses, Total Packages
  - Fees & Finance: Pending Fees, Today's Collection, Monthly Collection
- **Analytics Charts:**
  - Student growth over time
  - Attendance rate chart
  - Monthly revenue chart
  - Package-wise student distribution
  - Course-wise student distribution
- **Recent Activity:**
  - Today's attendance summary
  - Today's active classes/timetable
  - Recent admissions list
  - System notifications

### 3. Student Module
- **Pages:** Student List, Add/Edit Student, Delete, View Profile.
- **Student Profile Sections:**
  - Personal Details
  - Attendance Log & Percentage
  - Fees status & payment history
  - Uploaded Documents & Certificates
- **Add Student Data Requirements:**
  - **Personal Details:** Student ID/Code, Photo, First Name, Last Name, Gender, DOB, Blood Group, Email, Mobile
  - **Category / Education / Employment Type (Conditional Fields):**
    - *School:* School Name, Standard
    - *College:* College Name, Department, Year
    - *Employee:* Company, Designation, Manager Name
    - *Other:* General details
  - **Parent / Guardian Details:**
    - Father Name & Mobile
    - Mother Name & Mobile
    - Guardian Name, Mobile, and Occupation
  - **Addresses:** Temporary Address, Permanent Address
  - **Academic Selection:**
    - *Select Package:* Autofills Fee amount, duration months, and courses contained in the package.
    - *Select Batch:* Selects time-slot and trainer.
  - **Documents Upload:** Aadhaar Card, Photo, Resume, Certificates.
  - **Multiple Siblings (Grid/Dynamic Rows):** Sibling Name, DOB, Category (School/Company), Standard, Manager Name, Mobile.

### 4. Staff Module
- **Pages:** Staff List, Add/Edit Staff, Delete, Staff Profile, Permission Settings Page.
- **Details Required:**
  - Staff ID/Code, Photo, Name, Gender, DOB, Qualification, Experience, Department, Designation, Joining Date, Salary, Mobile, Email, Address
- **Permission Page Matrix:**
  - Toggle checkboxes for modules: Dashboard, Students, Attendance, Fees, Reports, Settings.

### 5. Course Module
- **Pages:** Course List, Add/Edit/Delete Course, View Course.
- **Details Required:**
  - Course Name, Description, Duration, Total Hours, Level (Beginner/Intermediate/Advanced), Status (Active/Inactive)
- **Topics (Sub-module):**
  - Add multiple topics associated with a course, ordered sequentially (e.g. *Java → Variables, Operators, Loops, OOP, Collections, JDBC, Project*).

### 6. Package Module
- **Pages:** Package List, Add/Edit/Delete Package, View Package.
- **Details Required:**
  - Package Name, Description
  - Select Multiple Courses associated with the package (e.g. HTML, CSS, React, Java)
  - **Fees:** Original Amount, Offer Amount, Final Amount
  - Duration (Months) & Daily Hours
  - Options for: Certificate provided, Placement assistance.

### 7. Offers Module
- **Pages:** Offer List, Add/Edit/Delete Offer, View Offer.
- **Details Required:**
  - Offer Name
  - From Date
  - To Date
  - Discount Percentage (%) (if flat offer)
  - Merit Based (boolean radio true/false)
  - Merit Brackets (if Merit is true): Dynamic rows of From Mark, To Mark, and % Discount.

### 8. Batch Module
- **Pages:** Batch List, Create/Edit/Delete Batch, View Details, Assign Students.
- **Details Required:**
  - Batch Name, Selected Package, Assigned Trainer (Staff), Room Name, Start Date, End Date, Start/End Time, Maximum Students capacity
- **Assign Students Page:** Filter and multiselect students to assign to the batch.

### 9. Timetable
- Weekly timetable schedule grid showing classes by day & hour (e.g. Monday: 9-12 Java, 1-3 HTML).

### 10. Attendance Module (Student & Staff)
- **Methods supported:**
  - Manual entry
  - Biometric fingerprint integration
  - AI Face Recognition
- **Attendance Screen:** Student/Staff Photo, Name, Batch details, Check-in Time, Check-out Time, Method, Status (Present/Absent/Late/Half-day).
- **History Logs:** Daily, Weekly, Monthly views.

### 11. Fees Module
- **Flow:** Admission → Generate Fee Configuration (Installments) → Collect Payment → Generate Invoice / Receipt Print.
- **Pages:** Fee List, Collect Fee Form, Payment History, Pending Fees Dashboard, Receipt Print Layout.
- **Payment Modes:** Cash, UPI, Bank Transfer, Card.

### 12. Reports Module
- Generate reports with export formats (PDF, Excel, Print):
  - Student & Staff general reports
  - Attendance reports (Student & Staff)
  - Course & Package performance reports
  - Fees collection & Pending fees summaries
  - Daily, Monthly, Yearly summaries.

### 13. Notification Module
- Send alerts via SMS, WhatsApp, Email, and Push Notifications.
- Automated triggers:
  - Birthday wishes
  - Fee payment reminders
  - Attendance alerts (absent notifications to parents)
  - Holidays & Batch timing/room change notices.

### 14. Settings Module
- Institute Profile (Logo, Address, Phone, Email, GSTIN, Working Hours)
- Biometric Settings & Face Recognition AI toggles
- Attendance Timings & Grace Periods
- Database Backup & Restore utilities
- Localization (Language, Theme dark/light mode)

### 15. Profile & Security
- Admin/Staff profile management, change password, activity logs.

---

## 📱 Future Mobile App Integration
- **Student App:** Attendance view, Fee details & payments, Timetable, Notifications, Certificates list.
- **Staff App:** My Attendance, Student Attendance entry, Batch list, basic Reports.

---

## 🔄 Complete Workflow Lifecycle
```mermaid
graph TD
    A[Admin Login] --> B[Configure Settings & Institute Profile]
    B --> C[Add Courses & Topics]
    C --> D[Create Packages with Courses & Fees]
    D --> E[Add Staff & Assign Role/Permissions]
    E --> F[Create Batches with Trainer & Timings]
    F --> G[Student Admission & Select Package]
    G --> H[Assign Student to Batch]
    H --> I[Generate & Collect Fees]
    H --> J[Log Attendance Student/Staff]
    I --> K[View Reports & Analytics Dashboard]
    J --> K
```
