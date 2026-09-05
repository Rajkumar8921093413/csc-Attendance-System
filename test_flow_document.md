# Comprehensive System Test Flow Document

This document outlines the definitive step-by-step Quality Assurance (QA) testing flow for the Attendance Management System. It is designed to cover the complete customer lifecycle: from creating a course, bundling it into a package, applying offers, enrolling a student, assigning them to a batch, and verifying the timetable.

---

## 1. Authentication & RBAC Verification
**Objective:** Verify that users can log in and that their Role-Based Access Control (RBAC) permissions correctly dictate UI visibility.

1. Navigate to the **Login Page**.
2. Enter credentials:
   - **Username:** `admin` or `superadmin`
   - **Password:** `password`
3. Click **Login**.
4. **Expected Result:** The user should be redirected to the Dashboard. The sidebar and action buttons (Add/Edit/Delete) on all pages should render dynamically based on the permissions tied to their `role_id` in the database.

---

## 2. Course Catalog Management
**Objective:** Validate that foundational courses and their topics can be created and modified.

1. Navigate to **Course Catalog** from the sidebar.
2. Click the **Add New Course** button.
3. Fill in the required fields:
   - `Course Name` (e.g., "Full Stack Web Development")
   - `Category / Level`
   - `Duration` (e.g., "6 Months")
   - `Total Hours`
   - `Topics` (Add at least two topics like "HTML/CSS", "React.js").
4. Submit the form.
5. **Expected Result:** The new course appears in the catalog grid.
6. Click the **Edit (pencil icon)** on the newly created course. Change the duration and add a new topic.
7. **Expected Result:** The changes are successfully persisted to the database and reflected in the UI without generating new duplicate topics.

---

## 3. Packages Management
**Objective:** Ensure courses can be bundled into purchasable packages with correct GST and pricing logic.

1. Navigate to **Packages Management**.
2. Click **Create Package**.
3. Fill in the required fields:
   - `Package Name` (e.g., "Master Web Developer Bootcamp")
   - Select the course created in Step 2 from the dropdown.
   - `Duration & Hours`
   - `Original Pricing`, `Discount`, and `GST Percentage` (e.g., 18%).
4. Note the automatically calculated `Final Amount`.
5. Submit the form.
6. **Expected Result:** The package is created and displays the correct final price including GST.
7. Click **Edit** and modify the Discount amount.
8. **Expected Result:** The Final Amount dynamically recalculates and saves correctly.

---

## 4. Special Offers Management
**Objective:** Test the creation of both Flat-Discount and Merit-Based seasonal offers.

1. Navigate to **Special Offers**.
2. **Test 1: Flat Discount Offer**
   - Click **Create Offer**.
   - Name: "Diwali Special"
   - Select Dates.
   - Toggle "Is Merit Based" to **OFF**.
   - Set Discount Percentage (e.g., 20%).
   - Submit and verify it appears in the active list.
3. **Test 2: Merit-Based Offer**
   - Click **Create Offer**.
   - Name: "Top Scorer Scholarship"
   - Toggle "Is Merit Based" to **ON**.
   - Define Brackets:
     - 80% to 90% = 10% Discount
     - 91% to 100% = 25% Discount
   - Submit.
4. **Expected Result:** Both offers display correctly. Merit offers should display an `Award` icon instead of a flat percentage.
5. Click **Edit** on the Flat Discount offer and change its status to Inactive.
6. **Expected Result:** The offer grays out and is marked as Inactive.

---

## 5. Students Directory & Enrollment
**Objective:** Verify that a student can be enrolled, assigned a package, have complex pricing logic applied to their ledger, and attach required KYC documents and sibling discounts.

1. Navigate to **Students Directory**.
2. Click **New Admission**.
3. Fill out Personal Details (Name, DOB, Gender, Mobile, Address).
4. **Documents & Siblings Section (Missing Logic Coverage):**
   - Upload a profile photo.
   - Upload KYC documents (e.g., Aadhar Card PDF).
   - If applicable, link a previously enrolled sibling to test sibling mapping logic.
5. Fill out Academic Details.
6. **Package & Offer Section:**
   - Select the package created in Step 3.
   - Select the "Top Scorer Scholarship" offer.
   - Enter a `Merit Mark` of 95%.
7. **Payment Section:**
   - Verify that the system automatically applies a 25% discount to the package's final amount based on the merit brackets.
   - Enter an `Initial Payment Amount` (e.g., ₹5,000).
8. Submit the enrollment.
9. **Expected Result:** The student is created, documents are successfully uploaded to storage, and sibling links are established.
10. Click on the student to view their **Profile Page**. Navigate to the **Fees & Payments** tab.
11. **Expected Result:** The ledger accurately reflects the Package Cost, Applied Discount, Total Payable, and the Initial Payment made during admission.

---

## 6. Operational Batches Management
**Objective:** Confirm that trainers can be assigned to batches and students can be enrolled without schedule conflicts.

1. Navigate to **Operational Batches**.
2. Click **New Batch**.
3. Fill out details:
   - `Batch Name` (e.g., "Web Dev Morning Batch")
   - Link to the created Course and Package.
   - Select a `Trainer` from the staff list.
   - Set Start Date, End Date, Start Time (e.g., 10:00 AM), and End Time (e.g., 12:00 PM).
   - Set Capacity (e.g., 10).
4. Assign the student created in Step 5 to this batch.
5. Submit the form.
6. **Expected Result:** Batch is created and status shows as "Upcoming" or "Active".
7. **Conflict Testing:** Attempt to create another batch on the exact same date and time with the same Trainer.
8. **Expected Result:** The backend should reject the creation and display an error: `"The selected trainer is already assigned to another batch during this date and time."`

---

## 7. Weekly Timetable Verification
**Objective:** Ensure that created batches automatically propagate to the scheduling matrix.

1. Navigate to the **Weekly Timetable**.
2. View the calendar/matrix.
3. **Expected Result:** The "Web Dev Morning Batch" should visibly span the 10:00 AM to 12:00 PM slots on the designated days, mapped to the correct Trainer and Room.

---

## 8. Subsequent Fee Collection (Missing Logic Coverage)
**Objective:** Verify that remaining balances can be collected in installments and generate valid payment receipts.

1. Navigate to **Fees & Payments** or the **Student's Profile -> Fees** tab.
2. Locate the student created in Step 5 who has a pending balance.
3. Click **Add Payment**.
4. Enter the amount to pay (e.g., a partial installment like ₹2,000).
5. Select a Payment Mode (e.g., UPI, Bank Transfer) and enter a Reference Number.
6. Submit the payment.
7. **Expected Result:** The `pending_amount` decreases, the `paid_amount` increases, and a new payment ledger entry is recorded. If the balance reaches 0, the overall fee status updates from 'Partial' or 'Pending' to 'Paid'.

---



> [!TIP]
> **To the Tester / Agent:**
> If you encounter any UI elements (like buttons) that are missing, ensure you are logged in as a user with the appropriate `can_add`, `can_edit`, and `can_delete` permissions for that specific module, or log in as a `Super Admin` to bypass restrictions.
