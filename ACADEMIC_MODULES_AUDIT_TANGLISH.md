# CSC Attendance System — Academic Modules Audit & Testing Report

**Audit date:** 11 September 2026  
**Mode:** Read-only source audit; application code / database changes pannavillai. Indha report mattum pudhusa create pannappattadhu.

## 1. Mukkiya mudivu

Academic Modules-oda basic structure connect aagirukku: Courses → Packages → Student admission → Batches → Attendance; admission-lendhu Fees / Payments create aaguthu. Aana **ella option-um correct-aa work aagum-nu ippo certify panna mudiyadhu**. Source-la payment history deletion, incomplete authorization, attendance request authentication, multi-batch attendance, CSV import, search pagination, form reset maathiri significant issues irukku.

**First priority:** Paid student package change flow; roles / privileged staff assignment; biometric mock matching; attendance authentication. Adhukku aduthu admission validation, CSV import, batch assignment integrity, search completeness fix pannanum.

Indha report-la kudutha reproduce steps **staging / separate test database-ku**. Live student, fee, biometric records use panni destructive tests panna koodadhu. Naan live login, API mutations, imports, migrations, seeders, device pings, emails edhuvum execute pannavillai.

## 2. Scope, evidence, limitations

User sonna paths actual workspace-la `admin_csc/` and `api_csc/` nu irukku. Audit athai base pannadhu.

| Area | Enna review pannappattadhu |
|---|---|
| Frontend architecture | React 19 + TypeScript + Vite; App state/navigation, Sidebar, services, API wrapper, types, CSS layout rules |
| Academic Modules | Students Directory, Admission, Student Edit/Profile, Attendance Logs, Staff, Courses, Packages, Offers, Batches/Add/Edit/View |
| Related flows | Timetable, Fees, Payments, receipts/tax helper, Reports, dashboard analytics, Settings, Roles/Auth, Biometric/Face, notifications |
| Backend | API routes, permission middleware, academic controllers, related financial/auth/report controllers, models, migrations, biometric closing command |
| Other project areas | AI tool query access; `app_csc` mobile kiosk/enrollment integration references; test configuration and existing test inventory |
| Data relationships | Migration definitions + Eloquent relationships. **Actual live schema / rows inspect pannavillai.** |

**Evidence labels:**

- **C — Code-confirmed:** source-la direct mismatch / missing guard / destructive path theriyuthu. Live incident nadandhuchu-nu artham illa.
- **R — Runtime/config verification needed:** deployment database, collation, cron, browser/device behaviour depend aaguthu.
- **I — Improvement / product decision:** business rule decide panni implement panna vendiyadhu.

**Verification nadandhadhu:** PHP `-l` syntax checks: 93 files pass at check time. Frontend TypeScript `--noEmit --incremental false` run pannappattadhu; final check result report end-la irukku. No build output generate pannavillai. PHPUnit/database tests run pannavillai: testing config-la separate DB overrides commented out irukku; ad-hoc scripts live/configured DB touch panna vaaippu irukku.

**Limitations:** Browser-la rendered pages / mobile breakpoints / camera / printer manually verify pannavillai. UI findings source-based; visual screenshots evidence illa. Existing project specification reference `D:/Rajkumar Project/attendance management system/project_plan.md` available illa. Athanala undocumented business rules assumptions-aa mark pannirukken. Dependencies/vendor/generated assets-ai line-by-line product code-aa audit pannavillai; penetration/load test nadakkavillai.

**Snapshot note:** Audit start-laye multiple uncommitted changes irundhana. Audit nadakkumbodhum `App.tsx`, `BatchAddEditPage.tsx`, `BatchController.php` change aana evidence irundhadhu. Naan andha files edit pannavillai. Batch latest reads incorporate pannappattana; production deployed revision match aaguthaa release owner verify pannanum.

## 3. Project logic map

```mermaid
flowchart TD
  R[Roles + Permissions] --> U[Users / Staff login]
  U --> A[Sanctum token + API permission checks]
  C[Course + Topics] --> PC[Package Course mapping]
  P[Package pricing + hours] --> PC
  P --> S[Student admission]
  O[Offer / Merit bracket] --> S
  S --> SD[Documents + Siblings]
  S --> F[Fee ledger]
  F --> PAY[Payments + Receipt]
  C --> B[Batch course]
  ST[Staff trainer + shift] --> B
  S --> BS[Batch Student mapping]
  B --> BS
  BS --> AT[Student batch attendance]
  S --> BIO[Biometric center sessions]
  AT --> REP[Logs / Sheet / Reports]
  BIO --> REP
  B --> TT[Timetable]
  F --> DASH[Fees / Financial dashboard]
  PAY --> DASH
```

### 3.1 Actual admission flow

1. Active package lookup fetch aaguthu; package courses base panni batch options filter aaguthu.
2. Offers main listing first page fetch pannitu Active records UI-la filter aaguthu.
3. School / College / Employee category-ku fields show aaguthu; photo, siblings, documents optionally add pannalaam.
4. UI FormData send pannuthu. `batch_ids`, `siblings` JSON strings-aa send aaguthu.
5. Backend student code `YY + MM + Package initial + sequence` generate pannuthu. Enrollment prefix frontend-la current date + offer initial use pannuthu.
6. Student create → package final amount base panni fee create → manual + offer discount deduct → optional initial payment create.
7. Batch pivots, siblings, document records create; database transaction commit.
8. Student edit-ku separate, less strict backend path irukku. Package change existing ledger-ai delete pannuthu. Indha difference romba mukkiyam.

### 3.2 Academic setup / scheduling flow

Course create pannumbodhu topics rows insert aaguthu; update-la existing topics delete/recreate. Package course IDs pivot-la sync aaguthu. Batch-ku one course + one trainer; students many-to-many. Trainer overlap backend-la check pannuthu. Student overlap mostly frontend checkbox logic-la irukku; server-side comprehensive assignment invariant illa.

### 3.3 Attendance flow

Biometric ping timestamp + student ID receive pannuthu → student's batch time window match pannuthu → existing open batch attendance irundha checkout → otherwise open center session checkout → new eligible batch check-in → otherwise center check-in. Five-minute cooldown irukku. Already closed center session irundha same day center re-entry ignore pannuthu.

Manual mark path separate. Logs, monthly sheet, analytics, report dashboard same attendance-ai different rules-la calculate pannuthu. Indha rule duplication thaan inconsistency-ku mukkiya reason.

## 4. Database table relationships — migration-based map

`1:N` = one parent-ku many child records. `N:M` = pivot table moolama many-to-many. Cascade details migration definitions base; actual deployed FK enforcement verify pannanum.

| Table | Relationship / important fields | Delete behaviour / concern |
|---|---|---|
| roles | roles 1:N users; roles 1:N role_permissions | Users role null; permission rows cascade |
| role_permissions | role_id → roles; module_name; can_view/add/edit/delete | `(role_id,module_name)` unique constraint kaanom |
| users | role_id; auth identity; staff link reverse | Email unique; role status / token lifecycle separate |
| personal_access_tokens | polymorphic tokenable ID/type → authenticated model | Token string unique; ordinary FK to users illa |
| courses | 1:N course_topics; N:M packages; 1:N batches | Course delete cascade package pivot + batches; application course delete route illa |
| course_topics | course_id → courses; topic_order | Course update recreates IDs; stable topic progress mapping future-la problem |
| packages | N:M courses; 1:N students; 1:N fees | Student package set null; fees cascade on package delete |
| package_courses | package_id → packages; course_id → courses | Both cascade; pair unique constraint kaanom |
| students | package_id → packages; offer_id → offers | One current package only; offer deletion sets offer_id null |
| student_documents | student_id → students; file_path | Row cascade; physical public file cleanup automatic FK moolama nadakkadhu |
| student_siblings | student_id → students | Own details store pannuthu; actual enrolled sibling student-ku FK illa |
| staff | user_id → users; trainer identity + shift times | User deletion sets user_id null; staff deletion cascades its batches |
| batches | course_id → courses; trainer_id → staff | Old package_id removed; course_id nullable in migration; end_date originally NOT NULL |
| batch_students | batch_id → batches; student_id → students | Both cascade; pair unique constraint kaanom |
| student_attendance | student_id → students; batch_id → batches | Both cascade; `(student_id,batch_id,attendance_date)` unique kaanom |
| staff_attendance | staff_id → staff | Cascade; table/model exist, normal API marking flow kaanom |
| biometric_sessions | student_id → students; date/check-in/out/status | Cascade; no unique event identity / open-session constraint |
| fees | student_id → students; package_id → packages | Both cascade; fee history can disappear through parent deletion |
| payments | fee_id → fees; date/amount/payment_mode/reference_no | **Fee delete → payments cascade delete** |
| offers | dates, percentage or merit_brackets JSON, status | Student reference nullable; fee-la applied offer snapshot illa |
| expenses | category, amount, date, method, status | Independent; creator/approver FK kaanom |
| notifications | title, message, send_to | Recipient/delivery relationship tables illa |
| settings | Institute + biometric/AI configuration | Independent; singleton enforcement kaanom |
| activity_logs | user_id → users; module/action/IP | User delete sets null; reviewed controller flows-la log writes kaanom |
| password_reset_tokens | Email keyed reset token storage | Implemented real frontend reset flow kaanom |
| sessions | Laravel session metadata; optional user_id index | User link conventional, migration-la FK constraint illa |
| cache / cache_locks | Framework key-value/cache locking | Business table relationships illa |
| jobs / job_batches / failed_jobs | Framework queues/batching/failures | Academic batch table-oda relation illa |
| migrations | Applied migration bookkeeping | Migration history only |

**Broken / ambiguous mappings:**

- `Student::packages()` references `package_students`; provided migrations-la andha table create aagavillai. Normal current package flow `students.package_id` thaan. Unused relation-na remove; multiple enrollments needed-na dedicated enrollment schema design pannanum.
- `StaffController::show()` batch relationship-kulla `with('package')` use pannuthu. Current `Batch` model-la `course()` thaan irukku, `package()` illa.
- Batches package-to-course migration old package relationship-ai remove pannuthu; existing batch course data backfill logic kaanom. Old deployment migration history verify pannanum.
- `duration_months` → `duration_hours` migration column rename mattum; existing values unit conversion pannavillai. Old 6 months record 6 hours-aa reinterpret aagirukkalaam. Business-data audit venum.
- Pivots, attendance, fee uniqueness constraints add panna munnaadi duplicate rows identify/reconcile pannanum; blind migration deploy panna koodadhu.

## 5. Highest-priority findings

### F01 — Paid student package change payment history-ai delete pannum — Critical, C

**Evidence:** `api_csc/app/Http/Controllers/StudentController.php:330`, especially old/new package branch near 349–356; `2026_06_26_000017_create_payments_table.php` fee FK cascade.

**Trigger:** Student Package A-la fee + payment irukku. Edit-la Package B select panni save.

**Actual code:** A fee ledger delete aaguthu. Defined FK enforce aana associated payments-um delete aagum. Enforcement off-na orphan records risk. Receipts/revenue/pending history affect aagum.

**Expected / fix:** Old enrollment and ledger immutable history-aa preserve. New enrollment/ledger create; transfer amount credit/reversal records moolama explicitly reconcile. Existing payment irundha simple profile edit-la destructive package reset allow panna koodadhu. Migration/data recovery plan backups and reconciliation base pannanum.

**Retest:** Paid / partial / unpaid A→B, A→none, none→B, A→B→A; old receipts and payment sums unchanged; new fee exactly once; failed update rollback.

### F02 — View permission moolama writes; role/staff privilege escalation — Critical, C

**Evidence:** `api_csc/routes/api.php` batches/offers/expenses/roles `apiResource` routes all `...,view`; fees update also view. `RoleController::update/store`; `StaffController::store/update` accepts any existing `role_id`.

**Trigger:** View-only batch/offer user direct POST/PUT/DELETE call. Settings-view user role update. Staff-add/edit user privileged role ID send.

**Impact:** UI button hide pannalum API mutation possible. Role update own effective permissions increase panna mudiyum; Super Admin role rename/update restriction illa. Staff UI Super Admin-ai hide pannalum server role assignment restrict pannavillai.

**Fix:** Separate view/add/edit/delete middleware/policies per action. Role administration separate privileged capability; Super Admin invariants and last-admin protection; assignable roles server allowlist. Actor cannot grant beyond permitted authority. Test IDs staging-la mattum use pannanum.

**Retest:** Every resource × no access/view/add/edit/delete/Super Admin. Forbidden request → 403 and zero DB changes; allowed request success. Profile/payment shortcuts same checks follow pannanum.

### F03 — Face matching endpoint actual image verify pannavillai — Critical, C

**Evidence:** `BiometricController::matchFace()` explicitly mock; provided student_id or first Active student choose pannitu `ping()` call pannuthu.

**Impact:** Valid authenticated caller arbitrary image string use panni identity verified maathiri attendance create panna mudiyum. Browser face matching irundhaalum direct endpoint request-ku proof illa.

**Fix:** Mock route production-la disable/remove; real trusted matching pipeline or authenticated device event flow. Claimed student ID-ai verification proof-aa accept panna koodadhu. Device identity, replay prevention, audited match outcome design pannanum.

**Retest:** Non-face image, other person's image, changed student_id, replayed request must not mark attendance; genuine recognized identity + authorized device mattum mark.

### F04 — AI query tool module permissions bypass pannum — Critical, C

**Evidence:** `/chat` auth-only route; `AIToolsService::executeReadQuery()` accepts SELECT/SHOW and uses normal DB connection. Table/column allowlist or caller module permissions check illa.

**Impact:** Restricted user chat moolama allowed UI modules-ai vida broader data query panna path irukku. Sensitive columns reachable; actual external model response exploit test pannavillai.

**Fix:** Raw SQL tool replace with typed, permission-scoped reporting tools; safe projected columns, bounded rows, read-only DB account where applicable. Secrets/biometric/auth tables accessible aaga koodadhu. Model prompt instruction mattum access-control illa.

### F05 — Attendance / biometric frontend requests token send pannavillai — High, C

**Evidence:** `src/services/attendanceService.ts` all methods plain fetch; `AttendanceTab.tsx` batch lookup/upload; `StudentProfilePage.tsx:45` sessions fetch; `FaceEnrollmentModal.tsx` axios; `FaceKiosk.tsx` axios. `src/main.tsx` / source search-la global axios auth interceptor illa. Login sessionStorage bearer token use pannuthu; backend Sanctum protect pannuthu.

**Impact:** Current bearer flow-la attendance list/sheet/analytics/mark, ZK import, face list/enrollment/match requests authenticated aagaadhu; typically 401, error/empty UI. Public session-cookie auth independently configured irundha deployment behaviour verify pannanum; shown app flow adhai establish pannavillai.

**Fix:** Shared authenticated client use; 401 handling login reset; action-level permission UI. Authentication fix pannumbodhu F03 mock route accidentally enable aagaama first close pannanum.

### F06 — Student create-la entered fields silently drop aaguthu — High, C

**Evidence:** `StudentAddEditPage.tsx` sends religion/community/aadhar_card_no/status_reason/transfer_to; `StudentController::store()` validated array-la ivai illa; create uses validated data.

**Trigger:** New admission-la values fill → save → profile/reload.

**Actual:** Model fillable irundhaalum request validated set-la illaadhadhaal save aagaadhu. User input loss.

**Fix:** Explicit store/update request validation and mapping synchronize; status-based conditional required rules; field roundtrip test.

### F07 — Student update validation missing; partial update fields clear aagalaam — High, C

**Evidence:** `StudentController::update()` `$request->except(...)` → `$student->update(...)`; validation block illa. Missing/empty offer_id/package_id null-aa set pannuthu.

**Impact:** Invalid statuses/dates/IDs, sensitive fillable fields change, arbitrary file uploads accepted path. Contact-only PUT package/offer-ai null panna mudiyum. Missing package lookup null access path-um irukku. Create validation exceptions catch-all-la 500 + raw exception output aaguthu.

**Fix:** Shared FormRequest; allowed field list; partial update-la `has()` semantics; real 422/404; financial and biometric fields dedicated permissions. Photos/documents MIME/type/size validation; authorized download controller; public raw personal documents avoid pannanum.

### F08 — Fees server bounds and calculation integrity missing — High, C

**Evidence:** Student store/update reads manual_discount, merit_mark, initial_payment_amount without full validation. `PackageController` trusts final_amount. `PaymentController::store` min amount only. `FeeController::update` discount min only.

**Impact:** Excess discount → negative fee; excess payment → negative pending; UI clamps zero but backend may negative. Two clicks/network retry duplicate collection create panna vaaippu. Package final amount client tamper possible.

**Fix:** Server calculate money with fixed precision; discount ≤ permitted base; payment ≤ payable unless explicit advance-credit workflow; idempotency key; locked fee recalculation; payment mode/date allowlists. Preserve original applied price/tax/offer snapshots.

**Retest:** 0, 0.50, exact pending, pending+0.01, negative, very large, decimal amounts; same payment retry; two cashiers last balance pay; sum(payments) = paid_amount.

### F09 — CSV import schema mismatches — High, C

**Evidence:** `StudentController::importCsv()` creates `last_name => null`; students migration requires last_name. Payment create uses `payment_method`, but Payment fillable/schema require `payment_mode`. Optional DOJ header index used without false guard. Imported fee status uses `Completed` instead of `Paid`.

**Impact:** Fresh schema-la student insert fail; last_name local schema relax pannirundhaalum paid import payment insert fail aagalaam. All rows transaction rollback. Missing DOJ wrong column read; skipped rows explain pannadhu illa. Fuzzy package LIKE first match incorrect package assign pannalaam. Dummy DOB 2000-01-01 actual DOB maathiri save aaguthu. created_at/updated_at values normal model fillable-la illa; legacy joining date preservation unreliable.

**Fix:** Dry-run preview, row-specific errors, explicit package mapping, date/amount/schema validation, nullable unknown DOB strategy, standardized statuses, correct payment_mode, preserved admission_date field. Same CSV retry duplicate-safe. Shared family mobile-ai sole duplicate identity-aa use panna koodadhu.

### F10 — Same-day multi-batch attendance overwriting / wrong filtering — High, C

**Evidence:** `AttendanceController::mark():52` identity student_id + attendance_date only, batch_id illa. `logs():185` attendance keyBy(student_id), batch filter only students query-ku. `sheet()` student/date grouping.

**Trigger:** Student S Batch A morning, Batch B evening. Same day rendu attendance mark; Batch B filter open.

**Actual:** Manual B mark A record-ai overwrite pannalaam. Biometric multiple rows irundha logs arbitrary one row retain pannum. Batch filter selected B irundhaalum A attendance display aagalaam. All-batch monthly sheet multiple batch statuses collapse aagum.

**Fix:** Define batch-day attendance key `(student_id,batch_id,date)` + DB unique. Logs actual record batch scope; daily institute rollup separate documented aggregation. Never overwrite independent batch records.

### F11 — Attendance statuses / denominator consistent illa — High, C

**Evidence:** `AttendanceController::analytics/sheet/logs`, `ReportController::dashboard`, `StudentProfilePage` center session mapping.

**Actual:** Logs check-in irundha Present/Late show; sheet/analytics missing checkout-ai Absent count. Profile center mapping Open/Closed/Absent ellathukkum Present. Reports status inspect pannaama both times irukkura rows count; multiple batches one student-ai multiple count panni >100% / negative absent produce pannalaam. Active students count current value; old completed students history sheet/logs-la disappear. Unmarked students analytics absent count-la fully cover aagavillai.

**Fix:** Shared attendance calculation service; Scheduled/Not marked/In progress/Present/Late/Absent/Half-day rules; class completed apram finalization; historical enrollment/status snapshot; denominator scheduled eligible students or sessions endru clear-aa define.

### F12 — Biometric batch/date/state guards incomplete — High, C/R

**Evidence:** `BiometricController::ping/uploadAttlog`, `CloseBiometricSessions.php`, `routes/console.php`.

**Actual:** Batch time-of-day match mattum; batch status/start_date/end_date and student Active status validate pannavillai. Old/future/cancelled batch attend aagalaam. Out-of-order pings checkout-before-checkin create panna vaaippu. No event idempotency/transaction uniqueness; parallel pings duplicate open sessions risk. `.dat` import arrival order process pannuthu; verify/in-out fields use pannavillai; ignored pings-um success count. Closing command center sessions mattum process; open batch rows close pannaadhu; all linked batches-ai Absent update panni existing valid attendance override panna path irukku. Scheduler registration source-la kaanom; external hosting cron unknown.

**Fix:** Raw device event ledger + dedupe event key; chronological processing; timezone normalization; eligible class dates/status; atomic session transitions; consistent daily finalization with existing completed attendance protection. Repeat import/replay safe-aaganum.

### F13 — Staff profile batch relation broken — High, C

**Evidence:** `StaffController::show():101` loads batches.package; `Batch` model exposes course only.

**Trigger:** Batch assigned trainer profile open.

**Impact:** Relation-not-found server error varalaam; frontend catches console-la mattum and shows empty details.

**Fix:** batches.course eager load + frontend mapping update; test trainer with zero / one / multiple batches.

### F14 — New staff default password and auth lifecycle — High, C/R

**Evidence:** `StaffController::store` and legacy-user update hardcoded shared initial password; `AuthController`; `CheckPermission`; `apiFetch`.

**Impact:** New staff accounts predictable initial credentials use pannuthu. User disable login-la check aaguthu, existing bearer request-la status check illa. Password reset/update existing tokens revoke pannaadhu. App `/me` restore validation and central 401 recovery kaanom; stale permissions UI-la retain aagum.

**Fix:** One-time invitation/reset flow, enforced first-password setup; disable/password reset-ku sessions revoke policy; authenticated middleware active-user check; `/me` refresh and 401 logout. Rate limiting login route/app/server level verify pannanum; explicit login-specific limit source-la kaanom.

## 6. Academic UI / workflow findings

| ID / priority | Code evidence & trigger | Expected fix / retest |
|---|---|---|
| F15 High C | `App.tsx:541/550`: course buttons permission-based, handlers role exactly `Admin` mattum accept. Super Admin or custom course-editor click rejected. | Same centralized action permission use. Admin, Super Admin, custom add/edit roles test. |
| F16 High C | `BatchAddEditPage` initialization effect dependencies `[editingBatch,courses,staff]`; lookup search response courses/staff update aana whole form reset. | Form init only record identity/open lifecycle. Type name/time then search trainer/course; values preserve. |
| F17 High C | `App::handleCreateOrUpdateBatch` finally `setEditingBatch(null)` even failed save. Course/Staff/Package handlers error catch apram modal close. | Save fail aana draft and edit target retain. Retry must PUT same record; POST duplicate create aaga koodadhu. |
| F18 High C | Batch student_ids existence only; capacity/course eligibility/student conflict/room conflict/trainer shift constraints backend-la illa. Student admission batch JSON attach path-layum same gap. | Shared enrollment validation service + transaction. Max 1 batch-ku 2 students; different-package student; same room overlap; same student overlap; shift-outside time reject. |
| F19 Medium C | Batch selectedStudentIds course change-la clear/reconcile pannaadhu. Already-selected conflict checkbox enabled; schedule change after selection can bypass frontend conflict. | Recompute eligibility on course/time changes and submit; explain invalid selected students; server final check. |
| F20 High C/R | Batch API end_date nullable; migration end_date NOT NULL. Time strings format/end-after-start validation illa. | Decide ongoing batch support and align migration/API/UI; valid HH:mm; overnight explicit policy. Fresh schema blank end date test. |
| F21 Medium C | Trainer overlap all statuses include; Cancelled/Completed batch can block new batch. | Scheduling statuses explicitly filter; completed historical spans and upcoming reservations correct semantics. |
| F22 High C | Student edit `getEnrollmentPrefix()` current year/month/offer uses every save; existing suffix `slice(5)`. Unrelated edit in another month changes enrollment ID. | Preserve enrollment_no by default; explicit audited correction only. Legacy short/long formats roundtrip unchanged. |
| F23 Medium C | Student edit sends siblings only if length >0. Remove final sibling → field omitted → server keeps old sibling. | Send `siblings: []` explicitly; 2→1→0 save/reopen. |
| F24 Medium C | Student edit form omits permanent address/remarks inputs present on admission; existing inactive package fallback block incomplete; lookup only active batches. | Expose intended editable fields; preserve selected historical objects from studentData; inactive selection label visible without reopening for new enrollment. |
| F25 High C | Admission/Edit offer fetch only first 15 via getOffers(); Active filter only; offer validity dates not checked server admission. Promise.all offers+batches failure loses both sets. | Dedicated eligible-offers lookup; date/status checks at save; independent fetch errors; students-add-only role test. |
| F26 Medium C | Offers UI badge tests to_date only, ignores future from_date. Brackets no from≤to / overlap / 0–100 bounds. Edit uses truthy numeric conversion, 0 values blank aagalaam. | Scheduled/Active/Expired/Inactive states; disjoint ranges; inclusive boundary policy; nullish handling for zero. |
| F27 Medium C/R | Course create stores `Active`, list/stats queries `active`; Batch writes title-case but list lowercase. SQLite default case-sensitive equality-la missing lookup rows; MySQL collation may hide mismatch. | Canonical status values across writes/queries; migrate existing values carefully. DB type/collation confirm. |
| F28 Medium C | Course hours UI “Daily Hours”, DB `total_hours`; inactive KPI irukku but modal status fixed Active and update accepts no status. Category always General. | Total syllabus hours vs daily teaching hours separate; archive action or misleading inactive card remove; category preserve. |
| F29 Medium C/R | Batch/Package create + pivot sync transaction illa. Concurrent trainer overlap check atomic illa. | Transaction + DB invariants; failure injection/parallel submissions staging-la test; no orphan partial setup. |
| F30 Medium C | StudentProfile no action permission prop/check: Edit, collection, biometric UI visible; dependency APIs separate module permissions. Staff role dropdown requires settings-view API; StaffModal mount-la login-ku munnaadi fetch. | Minimal lookup permissions; fetch on open+auth; buttons correct capability; restricted users correct error/disabled reason. |
| F31 Medium C | `SearchableSelect` disabled mouse click stops; keyboard handler disabled guard illa. Portal always opens below, ARIA combobox/listbox semantics absent. | Keyboard disabled guard, focus return, ARIA and viewport collision placement; Tab/Enter/Escape/scroll test. |
| F32 Medium R | StudentEditModal hooks before unconditional component lifecycle not guaranteed: early return before hooks and always-mounted parent usage. | Hooks always call or conditionally mount modal; open/close/reopen/browser-console regression. Runtime crash claim verify pannama panna mudiyadhu. |
| F33 Medium C | Latest Batch “Edit Batch” shortcut uses student's related batch object; that object lacks full batch.students. Initialization selected IDs stale-aaga vaaippu. | Navigate by batch ID then fetch full batch details before edit; selected assignment IDs correct-aa load; don't sync previous batch students. |

## 7. Search, filters, sort, pagination — full matrix

**Universal search test data:** minimum 36 records per paginated module; first, middle, last page-la distinct values. Example `QA-Alpha`, `QA-Beta`, `QA-Zulu`; description-only word `needle-description`; full name `Arun Kumar`; mobile leading zero; mixed case; apostrophe; Tamil text. Search result API `total`-oda compare pannanum.

| Screen / option | Current logic & issue | Mandatory test / fix |
|---|---|---|
| Header global search | Shared App search state; all modules-ku universal server search illa; same state load-more services use pannuthu. | Student search pannitu other modules switch → contamination varakoodadhu. Scoped header label or explicit unified global-search results. |
| Students main search | API first_name, last_name, combined name, enrollment, common entry, code, mobile. Email search included illa. CONCAT DB compatibility verify. | Full name, code, mobile, spaces, case, no-results + category combination; debounce A→B result order; API DB compatibility. |
| Students category tabs | API category LIKE; All clears category. | School/College/Employee + name combine; page reset; loading more same filters. |
| Students no-results | Empty search result “No Students Enrolled” shows. | Existing DB with impossible search must show “No matching students”, clear-filter action. |
| Courses search | UI promises name OR description; backend course_name only. | Description-only match fails source contract. Add server description OR or correct label. |
| Courses load more | Initial onSearch uses local query; App loadMoreCourses uses header/global query. | 20 matching courses + unrelated rows; page 2 must same query and no unrelated records. |
| Courses sort | Name/hours sort only loaded rows; backend ID desc pagination. | Old record should sort first globally; move sort API-side or label loaded-only. |
| Packages search | UI local name/description filter + backend name-only search. | Description-only record must stay visible after debounce. Align one server filter. |
| Packages load more/sort | Same query-state mismatch as courses; sort loaded subset only. | ≥31 matching packages; filter totals + global price/name ordering across pages. |
| Staff search | Local name/designation/code/mobile on already loaded staff. Load more hidden when searchQuery nonempty. | Record on page 2 never appears under direct search. Server search from page 1; expose supported fields consistently. |
| Batches search | Local batch/course/trainer search on loaded rows; backend search supports batch name only. | Last-page trainer/course result; use server relationships search + page reset. |
| Offers search | fetch effect initial mount only; search filters loaded rows. Later fetch/load more uses query with old page number. | New search must fetch page 1; clear must restore unfiltered pagination; no skipped matching records. |
| Admission offers dropdown | No remote search/all-page fetch; first 15 only. | 16th eligible offer must be selectable; expired/future/inactive excluded appropriately. |
| Course/Trainer/Package searchable dropdowns | Server lookups limit 1000, debounce no active request cancellation. Selected object may disappear from search results. | Fast type/delete, selected option retention, late responses, empty/error state; dataset >1000 use cursor search. |
| Batch student assignment | Checklist no student search in reviewed latest component. | Large course enrollment difficult; add name/code/enrollment search + selected-only view. |
| Attendance batch filter | Unauthenticated fetch `/batches` first 15, instead of complete lookup. | Token fix + 16th/Upcoming/historical batch options policy; date+batch+search compound result. |
| Attendance name search | first/last individually, combined full-name expression illa. Student code/mobile not in logs search. | `Arun Kumar` when split fields; clarify label and match semantics. |
| Attendance batch result | Filters student membership, attendance rows not batch-scoped. | Same student two batches/date must display selected batch's attendance only. |
| Fees filters | Local on loaded first 15 + more; KPIs also sum loaded rows only. | Last-page pending student/date search; report total must not change merely by scrolling. Server filters + aggregate endpoint. |
| Fees backend search | Queries non-existent `enrollment_number`; schema `enrollment_no`. | Any nonempty search can SQL fail. Correct field; route integration test. Current FeesTab doesn't send search, so latent service/API bug. |
| Full Reports filters | Uses students endpoint and supported fields, rather than dedicated reports permission. | Reports-view-only user currently needs students-view; explicit policy. Every visible filter must map to backend allowlist. |
| Reports export | CSV built from current reportRows only. | 100 filtered rows, 20 loaded: export must either fetch all 100 or explicitly say 20 loaded rows. |
| Timetable trainer/room/week | Active-only batch list backend; UI expects Active + Upcoming. | Upcoming disappears before UI filtering. API return intended statuses and exact dates. |

**All searches-ku same regression sequence:** Open → search first-page record → last-page record → partial/full text → combine filter → next page → fast change query → clear → empty query → whitespace-only → no-match → API error → retry → tab switch/back. Unrelated/stale rows mix aaga koodadhu; duplicate rows, jumping page count, premature end-of-list varakoodadhu.

## 8. Related module risks / misleading features

| ID | Finding | Fix / change proposal |
|---|---|---|
| F34 High C | Reports CSV directly quotes values without escaping embedded quotes / spreadsheet formula-leading content; export loaded rows only. | Proper CSV escaping + formula-safe export; preserve phone/enrollment text; full filtered export server-side. CSV-ai Excel file-nu label pannaama file type explicit. |
| F35 High C/R | `calculateCustomGST` always 18% reverse split, whole-rupee round + even base adjustment. Package tax configurable 0–100. Tiny input 1 gives base 2, tax -1. | Tax rule server snapshot-la store; integer minor units / correct decimal rounding; configurable percentage use. Idhu software consistency finding; tax-law correctness audit illa. |
| F36 Medium C | Settings getProfile returns hardcoded GSTIN, configured real value DB field illa. Placeholder institute data can appear on prints. | Validated persistent institute details and historical receipt snapshot. Print test with actual configured staging profile. |
| F37 Medium C | NotificationsTab success toast + static delivery history only; backend send routes illa. ForgotPasswordModal mock success only. | Production-la unavailable label/hide until real send/reset flow; actual delivery/audit integration without false success. |
| F38 Medium C/R | Staff attendance table/model exist but API staff mark/list workflow source-la illa; mobile AdminEnroll API comment placeholder. | Product scope explicitly label unsupported paths; implement only needed verified device flow. |
| F39 High C | Student list/show + batches.students return broad raw model data including biometric fields; models hidden sensitive fields illa. | API resources with least-data projections; biometric templates dedicated authorized endpoints; documents authenticated access. |
| F40 Medium C | `GeminiController::getConfig` returns stored full API keys to settings-view. | Mask values; never return full existing secret; write-only update, dedicated privilege. |
| F41 Medium R | Analytics uses MySQL DATE_FORMAT; workspace spec/default config SQLite. CONCAT availability depends SQLite runtime. | Confirm actual deployed DB driver/version first; portable queries / driver abstraction. Do not blindly call all searches broken on every database. |
| F42 Medium C | Expense sums include Pending/Cancelled; dashboard income vs expense may mix cash and commitments. Current period queries often only lower bound. | Decide cash/accrual semantics; paid expense filter for cash view; explicit date bounds including future records. |
| F43 Medium C | ActivityLog model/table exists but audited mutations logging kaanom; offer merit mark/applied rule snapshot absent. | Actor/time/before-after logs for fees, role, package transfer, attendance corrections; sensitive values redact. |
| F44 Medium C | Settings GET getProfile creates default DB row when none exists. | Reads side-effect-free; setup explicit. Idhanala audit live GET route kooda execute pannavillai. |
| F45 Medium C/R | Unbounded per_page/sortField inputs several controllers; SQL column errors/heavy responses possible. | Server whitelist sortable fields/order; bounded page size; stable ID secondary sort; performance profiling with representative data. |
| F46 Medium C | Roles/Offers/Expenses apiResource registers show actions but corresponding controllers show method illa. | Only implemented routes expose; implement GET detail if required; route-by-route contract tests. |
| F47 Medium C/R | Files deleted inside DB transaction before commit; rollback restores DB rows but deleted photo/document bytes restore aagaadhu. | New files staged, old files delete after commit; rollback cleanup; replacement failure regression. |

### Thevai illadha / simplify panna koodiya features

Usage analytics/user requirement illaama real business feature “thevai illa” nu remove panna solla mudiyadhu. Aana these are concrete candidates:

- **Production mock face matcher, simulated biometric controls, fake broadcast history/reset success:** remove from production navigation or clearly development-only gate.
- **Duplicate search bars:** Header universal search maathiri show aaguradhai context-specific search-aa simplify.
- **Duplicate reports source:** `ReportsTab_original.tsx` backup and unused report components live bundle/import reachability verify panni archive outside application source. Actual reports feature remove panna thevai illa.
- **Unused `Student::packages()` relation:** single package model continue-na remove misleading relation. Multiple enrollment business need irundha proper enrollment table introduce.
- **Fixed General category / permanently Active course control:** proper editable field implement or redundant display eliminate.
- **Multiple independently coded attendance/tax calculations:** one canonical service/helper + API contract use; repeated rule copies remove.
- **Biometric face/fingerprint/mobile alternative flows:** device actually used ethu-nu inventory panni supported methods clearly show; unavailable methods clickable success simulate panna koodadhu.

## 9. UI / UX verification and changes

Rendered visual test pannavillai; below source evidence + browser test recommendations.

1. **Small screen layout:** Students table 10 columns, wrapper overflow hidden; batch form fixed 2fr/1fr; staff profile fixed 320px/1fr; cards min widths 320/350px; filters no wrap in places. 360px/390px/768px-la horizontal clipping risk. Responsive breakpoints, table overflow-x auto, stacked labels/actions implement after visual test.
2. **Loading states:** Packages/Batches whole view spinner on load-more/search; user input disappears/focus lose aagalaam. Keep search and existing rows visible; inline loading indicator.
3. **Empty vs error:** API denied/network error empty data maathiri show aaga koodadhu. Separate “No results”, “No data yet”, “Unable to load”, “Permission needed”.
4. **Save failure:** Course/Staff/Package draft modal remain open; field-level 422 errors; success toast only successful persisted response after. Course submit duplicate-click disable needed.
5. **Unsaved changes:** Admission/edit/back/modal outside click/refresh/tab switch confirmation; new batch shortcut existing confirmation useful, but full record load and consistent dirty-state logic venum.
6. **Sidebar counts:** students.length/staff.length loaded rows thaan; total users counts illa. API total use; don't let search change institute total badge.
7. **Refresh/back navigation:** Batch view/edit activeTab sessionStorage-la persist; viewingBatch/editingBatch memory-only. Reload blank/wrong create mode risk. URL/ID-based navigation and fetch-by-ID.
8. **Accessibility:** Sidebar divs and student tr click-only; keyboard activation/focus indicators/accessible names needed. Icon-only edit/delete/close buttons label; modal dialog semantics/focus trap/Escape; SearchableSelect disabled keyboard fix.
9. **Date/time:** `new Date().toISOString().split('T')[0]` local India early morning previous UTC date default produce pannum. Local business date helper use. Offset-bearing ISO + manually appended Z formatter test.
10. **Dark/light consistency:** Inline dark backgrounds/white placeholder colors mixed with CSS variables. Contrast/browser check both themes, zoom 200%, long Tamil/English names.
11. **Print:** A4 multi-page long fee history; page breaks; receipt fields; tax totals; logo; correct student/current payment; browser headers; stale setTimeout print state test.
12. **Sensitive data:** Aadhaar/document/biometric view only where needed; list screen masked/minimized fields. Idhu actual fields and API exposure related improvement.

## 10. Test setup — exact order

### 10.1 Separate staging dataset

Production DB config copy pannitu test commands run panna koodadhu. Separate DB + separate uploads + device integration disabled/stubbed + synthetic users. Existing source tests not automatically isolated: `phpunit.xml` DB overrides commented.

Create these fixtures **staging-la mattum**:

| Fixture | Values |
|---|---|
| Courses | C1 Java; C2 Python; C3 Tally; C4 inactive; 36+ courses for pagination |
| Packages | P1=C1+C2, P2=C3, P3 inactive, P4 free, P5 configurable tax; 36+ lookup/list rows |
| Staff | T1 09:00–18:00, T2 10:00–19:00, inactive trainer, no-batch trainer, multi-batch trainer |
| Offers | Active 10%, expired, future, inactive, merit 0–49/50–79/80–100; boundary overlap case; >15 offers |
| Batches | B1 C1/T1 09:00–10:00; B2 C2/T2 11:00–12:00; conflicting trainer/room/student variants; Upcoming/Cancelled/Completed |
| Students | School, College, Employee; same full name; split full name; same household mobile; no package; 2 batches; inactive/completed/transfer/dropout; >36 rows |
| Fees | unpaid, partial, fully paid, zero fee, legacy import; decimals; 36+ records |
| Roles | Super Admin; course-only custom editor; students-add-only; attendance-view-only; kiosk-add-only; reports-only; settings-view-only; no-access |

### 10.2 End-to-end happy path

1. Privileged staging login; actual allowed modules/buttons inspect.
2. Create C1/C2 with topics; reload verify name/description/hours/order.
3. Create P1 selecting C1+C2; original/discount/tax final amount independently calculate.
4. Create trainer T1 and assign allowed role; verify credential onboarding.
5. Create applicable offer; date/merit boundary validate.
6. Admit School student S1 → package P1 → offer/manual discount → initial payment → photo/documents/siblings.
7. Reload S1 and compare every entered field. Fee total/discount/paid/pending/payments assert.
8. Create B1 for C1 with S1; trainer/date/time/capacity confirm. Then B2 for C2 nonoverlap.
9. Timetable week/trainer/room filters show right schedules.
10. Approved staging biometric/manual attendance exercise check-in/check-out both batches.
11. Daily logs, student profile, monthly sheet, dashboard show same documented statuses/totals.
12. Collect remaining fee once; paid=payment sum, pending zero, receipt fields correct.
13. Report filters and export entire expected dataset; reload/login again data remains.
14. Completed/certificate status transition; historical attendance and receipts preserved.

### 10.3 Negative / boundary cases by module

| Test IDs | Actions | Expected |
|---|---|---|
| C01–C08 | Blank/whitespace course name; missing description; empty topics; comma inside topic; 0/negative/fraction hours; duplicate name; edit category; custom role create | Validated errors or documented allowed behaviour; no duplicates on retry; topic text preserved |
| P01–P10 | Zero price; discount > original; fractional hours; daily_hours 0.49/0.5; empty course IDs; duplicate IDs; inactive course; change bundled course used by active batch; concurrent save | API/UI same totals/rules; mapped curriculum history policy; pivot atomic |
| O01–O10 | Future/expired/inactive selection; same-day offer; from>to; 0/100/101% discount; merit -1/0/49/50/79/80/100/101; overlap/reversed brackets; delete applied offer | Date/range validation; one deterministic bracket; existing fee snapshot unaffected |
| S01–S12 | School→College→Employee; hidden stale fields; future DOB; invalid email/mobile; duplicate enrollment/common number; empty last name; all demographic fields | Correct 422 field errors; valid category fields roundtrip; no silent discarded values |
| S13–S22 | Edit mobile only; new month edit; remove offer; remove package; package transfer paid/unpaid; 2→0 siblings; photo replace/delete; document delete; failed upload/save | Unrelated fields/history preserved; no broken file paths; old paid ledger retained |
| S23–S28 | Change package after selecting batches; inactive selected package; status Transfer without target; Dropout without reason; certificate Issued while active/unpaid; same device_user_id two students | Agreed business policy enforced server-side; unique device mapping if one device ID per student |
| I01–I12 | CSV valid/paid/partial; missing header; missing DOJ; malformed date; Unicode/BOM; quoted comma; unknown/ambiguous package; duplicate file; duplicate household mobile; bad row among good; 5k rows | Preview counts; row error explanation; no silent loss/false success; deterministic import/retry |
| T01–T10 | Staff duplicate email; zero salary edit; out-of-order shifts; profile with batches; roles absent; forbidden role; disable account with active token; password change | Consistent validation; complete profile; no escalation; revoked/disabled access fails |
| B01–B12 | Capacity 1 with 2 students; same trainer overlap; touching boundaries 10:00 end/10:00 start; same room different trainer overlap; same student overlap; wrong course eligibility | Touching nonoverlap allowed; forbidden overlaps/eligibility rejected by API too |
| B13–B22 | Cancelled old schedule; blank end date; end<start; time end<start; inactive trainer/course/student; select students then change schedule/course; search lookup mid-edit; failed PUT retry | Draft stable; correct edit ID; no stale student IDs; consistent date/status rules |
| B23–B25 | Open related batch Edit shortcut; refresh batch view/edit; navigate back with unsaved changes | Full target batch.students loaded; URL/ID restore; assignment not silently replaced |

### 10.4 Attendance timing matrix

Use B1 09:00–10:00 and same-date independent B2 11:00–12:00. Exact lateness policy product owner confirm; existing code uses more than 15 minutes threshold.

| Case | Input sequence | Expected assertion |
|---|---|---|
| A01 | 08:29 / 08:30 / 09:00 separate fresh scenarios | 30-minute window boundary follows policy; center vs batch labels clear |
| A02 | 09:14 / 09:15 / 09:16 | Late cutoff deterministic; same across profile/log/report |
| A03 | 09:00 then 09:04 then 09:05 | Cooldown ignored event not counted as new attendance/payment-like success |
| A04 | Check-in only, before class end | In-progress status, not premature final absence |
| A05 | Check-in only, after close job | Final state per agreed rule; job is scheduled and idempotent |
| A06 | B1 completed then B2 completed | Two attendance records; both preserved and filtered correctly |
| A07 | Manual B1 Present then B2 Absent | B1 stays unchanged; summary aggregate documented |
| A08 | Same ping in two parallel requests | Exactly one transition; no duplicate open attendance/session |
| A09 | Reimport same `.dat` twice | No new attendance or extra checkout; duplicates counted separately |
| A10 | Out-of-order times 10:00 then 09:00 | Sort/reconcile or reject; never negative duration |
| A11 | Batch outside date range / Cancelled / Completed | Not chosen as active lesson merely by time match |
| A12 | Student Dropout / inactive / future admission | Attendance eligibility policy enforced |
| A13 | Device user ID collision / unknown ID | Explicit mapping error, no arbitrary first student |
| A14 | Center session closed then re-entry | Documented re-entry rule; ignored vs successful message correct |
| A15 | Center unclosed after valid batch completed | Closing job must not overwrite completed batch attendance |
| A16 | Yesterday open session + today ping | Day boundary policy correct; no wrong-day checkout |
| A17 | India 00:01 / UTC offset / midnight crossing | Stored business date and displayed local time correct |
| A18 | Half-day with/without times; explicit Absent with times | Shared aggregation respects final status; reports not times-only |
| A19 | Month with leap day / future dates / historical completed student | Correct number of days; no historical disappearance |
| A20 | User attendance-view only attempts mark/import | Read succeeds; writes forbidden; UI capability matches API |

### 10.5 Permission matrix

For each module action, UI and direct API separate verify pannanum. Button hidden irukkurathu security pass illa.

| Role fixture | Must succeed | Must fail |
|---|---|---|
| No token | Login request only | All protected data and writes |
| No permissions | Own explicitly allowed profile/session operations | Academic lists/writes/AI restricted data |
| View-only | That module list/detail | POST/PUT/DELETE, hidden shortcuts, role changes |
| Add-only + required lookup access | Create allowed entity with minimal lookups | Edit/delete existing entity; privileged role assign |
| Edit-only | Edit allowed record | Create/delete; unauthorized fee/biometric field changes |
| Reports-only | Authorized report projection/export | Unrelated full student biometric/documents exposure |
| Super Admin | All intended admin actions | Invalid data and destructive historical loss still rejected |
| Disabled user with old token | Nothing protected | API rejects even if login happened earlier |

### 10.6 Cross-module “mathi mathi” test sequences

1. Course edit → Package view → Batch view → Timetable. Course name refresh ellathulayum consistent-aa?
2. Package course remove → existing batch student eligibility → student's Academic tab. Historical syllabus protect aagutha?
3. Package price change → old student fee → new admission fee → receipts. Old fee unchanged; new fee latest price.
4. Offer edit/expire/delete → old fee history → new admission. Old discount snapshot stable; new admission current eligibility.
5. Paid student package change → Fees Ledger → payment history → report sums → old receipt print. Data loss zero.
6. Student selected for batch → schedule conflict introduced → save. Previously checked checkbox bypass illa.
7. Student Active→Completed/Transfer/Dropout → old month attendance → report filters. Historical data retain.
8. Trainer reassignment → old trainer profile → new trainer profile → timetable availability. Correct relation/no stale state.
9. Search Students → switch Courses → load more → switch Packages → clear search. Header state contamination illa.
10. Slow network query A → query B → A response arrives last. B results remain.
11. Save failure → modify one field → retry → refresh. Exactly one intended write, same edit ID.
12. Login privileged user → logout → restricted user login same browser. Previous data/selected profile/cache exposure illa; permission refreshed.
13. CSV legacy paid student → later payment → report → receipt. Same payment_mode/status/date semantics.
14. Concurrent admin edits same batch or student. Lost-update warning/version check policy.
15. Attendance center session + multiple batch sessions + daily close. One agreed result across all screens.

## 11. Regression acceptance criteria

- Zero Critical authorization / identity / financial-history findings open before release of related changes.
- Every allowed CRUD action reload-la persist; forbidden actions 403 with no writes.
- All entered supported admission/edit fields roundtrip; no automatic enrollment ID changes.
- Fee final/paid/pending reconcile; old payments remain; retries don't duplicate.
- Attendance key includes batch; API/log/sheet/profile agree under documented aggregation.
- Search last-page records find aagum; pagination same filter/sort preserve; totals full filtered set.
- No 401 due missing frontend token; no 500 for ordinary validation errors.
- Responsive 360/390/768/1280/1920px; keyboard-only; dark/light; print checks pass.
- PHP syntax and TS checks pass on **frozen release revision**; meaningful isolated integration tests pass.
- Production monitoring after approved release: 401/403/422/500 rates, import failures, duplicate attendance, payment reconciliation.

## 12. Fix implementation order — report proposal only

| Phase | Work | Exit proof |
|---|---|---|
| 1 — Protect data/access | F01 ledger preservation; F02 role/action authorization; F03 mock matcher; F04 AI scope; F14 credential policy | Staging denial tests + old receipts retained + verified biometric identity |
| 2 — Restore academic operations | F05 authenticated requests; F06/F07 field validation; F09 import; F13 staff relation | Admission/edit/import/profile/attendance happy path pass |
| 3 — Correct invariants | F08 money; F10–F12 attendance; batch capacity/conflicts/date/status; schema parity | Parallel/retry/boundary tests; reconciliation |
| 4 — Complete search/UI | Search matrix, pagination, empty/error states, draft retention, navigation, accessibility | Page 2+ search and browser matrix pass |
| 5 — Simplify/maintain | Remove production mocks/dead paths; audit logs; snapshots; query indexes; shared logic | Maintainable tests + documented product policies |

**Data migration approach:** First read-only inventory on staging copy → duplicate/orphan/negative-fee/missing-batch-course report → business-reviewed reconciliation → additive migrations → backfill → uniqueness constraints. Existing FK cascade changes / old ledger recovery cannot be assumed safe without backup verification. Deployment execution indha audit scope-la pannavillai.

**Suggested read-only reconciliation checks (DB owner execute on separate copy):** fee paid vs SUM(payments); duplicate attendance triple; duplicate pivot pairs; invalid device mappings; package/course-ineligible memberships; fee-less package students; orphan documents/files; null course batches; status capitalization distribution; negative pending/final; old duration units; missing admission dates. Count-only results first; personal data unnecessarily export panna vendam.

## 13. Final verification record

- Source application changes by this audit: **0**. Report file only created.
- Live DB/API/browser/device tests: **not executed**.
- PHP syntax: **93 files passed** at initial verification; concurrently updated `BatchController.php` final targeted recheck-um **passed**.
- Frontend TypeScript final recheck: **PASS, exit code 0**, `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`. Initial check-la two errors App/Batch component props concurrent update time-la vandhana; latest source-la resolved. Adhai open defect count-la include pannavillai. Production bundle build / browser execution indha check prove pannaadhu.
- Rendered UI, database migration parity, production cron, actual DB engine/collation, deployed revision: **pending runtime verification**.

Indha report source-la irukkura concrete problems-ai fix panna roadmap-um, every Academic Module-ai correct flow-la test panna executable manual checklist-um kudukkuthu. “Ella feature work aaguthu” endra sign-off staging acceptance criteria pass aana apram thaan kudukkanum.
