# SMART BUS PASS GENERATOR – TASGAON TALUKA
## Category Consolidation & Conductor One-Trip-Per-Day QR Verification Report

**Project Name:** Smart Bus Pass Generator – Tasgaon Taluka  
**Date:** October 30, 2026  
**Audience:** MCA Final Year Project Examination & Demonstration Roster  
**Technology Stack:** React.js (Vite), Java 17, Spring Boot 3.2.5, Spring Security, Spring Data JPA, Hibernate, MySQL, Razorpay Gateway API.

---

### Table of Contents
1. [Updated Categories](#1-updated-categories)
2. [Updated Pass Types](#2-updated-pass-types)
3. [Category-Wise Document Requirements](#3-category-wise-document-requirements)
4. [Payment Workflow & Status Lifecycle](#4-payment-workflow--status-lifecycle)
5. [Database Changes & Schema Evolution](#5-database-changes--schema-evolution)
6. [Backend APIs Created or Modified](#6-backend-apis-created-or-modified)
7. [Conductor QR Scanner Changes](#7-conductor-qr-scanner-changes)
8. [Automated Remaining Days Calculation](#8-automated-remaining-days-calculation)
9. [One-Pass One-Trip Per Day Implementation (IST)](#9-one-pass-one-trip-per-day-implementation-ist)
10. [Unit Test Results](#10-unit-test-results)
11. [Integration & Security Test Results](#11-integration--security-test-results)
12. [Build Results](#12-build-results)
13. [Remaining Errors, if any](#13-remaining-errors-if-any)
14. [Exact Files Modified](#14-exact-files-modified)

---

### 1. Updated Categories

All legacy and redundant bus pass categories have been consolidated. The passenger interface and application submission now support **strictly three active categories**:

1. **Student (`STUDENT`)**
   - Target: School, Junior College, and Degree College students travelling within Tasgaon Taluka.
   - Concession: Up to 66.67% standard concession on rural stage fares.
2. **Service Pass (`SERVICE_PASS`)**
   - Target: Daily working commuters, government staff, and private institutional employees travelling between villages and Tasgaon city.
   - Concession: Standard commuter working-day concession.
3. **Physically Disabled (`PHYSICALLY_DISABLED`)**
   - Target: Persons with benchmark disabilities (Divyangjan) under social welfare concession mandates.
   - Concession: Authorized disability concession.

> **Backward Compatibility Preservation:**  
> Historical database records with legacy categories (`SENIOR_CITIZEN`, `EMPLOYEE_CORPORATE`, `EMPLOYEE`, `CORPORATE`, `PHYSICALLY_CHALLENGED`, `GENERAL`) remain preserved in the MySQL database. `PassCategory.java` aliases these enums safely so that existing historical pass records load without deserialization errors.

---

### 2. Updated Pass Types

For each of the three active categories, two standardized duration options are provided:

| Category | Pass Type Name | Duration Enum | Validity Calendar Days | Working Travel Days Factor | Concession Subsidy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Student** | Student Monthly Pass | `MONTHLY` | 30 Days | 25 Days (50 trips) | 66.67% |
| **Student** | Student Three-Month Pass | `THREE_MONTHS` / `QUARTERLY` | 90 Days | 75 Days (150 trips) | 66.67% |
| **Service Pass** | Service Pass (Monthly) | `MONTHLY` | 30 Days | 25 Days (50 trips) | 30.00% |
| **Service Pass** | Service Pass (Three Months) | `THREE_MONTHS` / `QUARTERLY` | 90 Days | 75 Days (150 trips) | 35.00% |
| **Physically Disabled** | Physically Disabled Monthly Pass | `MONTHLY` | 30 Days | 25 Days (50 trips) | 75.00% |
| **Physically Disabled** | Physically Disabled Three-Month Pass | `THREE_MONTHS` / `QUARTERLY` | 90 Days | 75 Days (150 trips) | 80.00% |

**Application Form Flow:**
`Category Selection → Pass Type (Duration) → Route & Stops → Fare Calculation → Document Uploads → Payment Processing`

---

### 3. Category-Wise Document Requirements

The document upload step dynamically displays and strictly enforces required verification documents:

#### A. Student Category
1. **Student ID Card** (Mandatory, PDF/JPG/PNG, Max 10MB)
2. **Bonafide Certificate** issued by school/college principal (Mandatory, PDF/JPG/PNG, Max 10MB)
3. **Recent Passport Size Photograph** (Mandatory, JPG/PNG, Max 10MB)
4. Required form fields: Institution Name, Student Roll / PRN Number.

#### B. Service Pass Category
1. **Employee ID Card** (Mandatory, PDF/JPG/PNG, Max 10MB)
2. **Employer Certificate / Employment Proof / HR Verification Letter** (Mandatory, PDF/JPG/PNG, Max 10MB)
3. **Recent Passport Size Photograph** (Mandatory, JPG/PNG, Max 10MB)
4. Required form fields: Employer / Company Name, Employee ID Number.

#### C. Physically Disabled Category
1. **Disability Certificate** issued by an authorized Medical Authority / Civil Surgeon (Mandatory, PDF/JPG/PNG, Max 10MB)
2. **UDID Card** (Unique Disability ID) (Optional / policy document, PDF/JPG/PNG, Max 10MB)
3. **Recent Passport Size Photograph** (Mandatory, JPG/PNG, Max 10MB)
4. Required form fields: Disability / UDID Certificate Registration Number.

**Validation Details:**
- Client-side validation prevents uploading files > 10MB or files with invalid extensions.
- Backend `PassApplicationService.validateFile()` validates MIME types and file extensions.
- Stored on disk under `uploads/documents/` with metadata recorded in the `application_documents` MySQL table.

---

### 4. Payment Workflow & Status Lifecycle

1. **Submission (`PENDING_PAYMENT`):**
   - The passenger submits the form.
   - The backend validates all inputs, calculates the concession fare, generates the unique Pass ID (e.g., `TBP-2026-000001`), and saves the application with status `PENDING_PAYMENT`.
2. **Payment Processing:**
   - **Demo Payment (College Demo):** Creates an audit transaction record via `/api/v1/passenger/payments/demo/confirm` and issues an instant verified payment receipt.
   - **Razorpay Online Gateway:** Creates a server-side Razorpay Order (`order_id`), accepts UPI / Cards / NetBanking, and verifies the HMAC SHA-256 cryptographic signature (`razorpay_signature`).
3. **Transition to `PAID_PENDING_APPROVAL`:**
   - Upon successful payment verification, `paymentStatus` becomes `SUCCESS` and application status moves to `PAID_PENDING_APPROVAL` / `PENDING_APPROVAL`.
4. **Depot Admin Verification & Pass Activation:**
   - Depot admin reviews applicant documents in `/admin/applications`.
   - On admin approval (`APPROVED`), `PassApplicationService` issues an active `DigitalPass` record, calculates `start_date` and `expiry_date` (today + 30 or 90 days), generates a signed QR code payload (`TSG#<passNumber>#...`), and saves the QR image.

---

### 5. Database Changes & Schema Evolution

#### A. New Table: `travel_records`
Enforces the strict business rule: **ONE PASS = ONE TRIP PER CALENDAR DAY in Indian Standard Time (IST)**.

```sql
CREATE TABLE travel_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    pass_id BIGINT NOT NULL,
    conductor_id BIGINT NULL,
    bus_id BIGINT NULL,
    route_id BIGINT NULL,
    travel_date DATE NOT NULL,
    trip_time DATETIME NOT NULL,
    scan_status VARCHAR(30) NOT NULL,
    remarks VARCHAR(255) NULL,
    CONSTRAINT fk_travel_pass FOREIGN KEY (pass_id) REFERENCES digital_passes (id),
    CONSTRAINT fk_travel_conductor FOREIGN KEY (conductor_id) REFERENCES users (id),
    CONSTRAINT fk_travel_route FOREIGN KEY (route_id) REFERENCES routes (id),
    CONSTRAINT uk_travel_pass_date UNIQUE KEY (pass_id, travel_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```
*The unique constraint `uk_travel_pass_date` prevents duplicate trip records for the same pass on the same calendar day at the database engine level.*

#### B. Updated Enums:
- `PassCategory`: `STUDENT`, `SERVICE_PASS`, `PHYSICALLY_DISABLED`, with backward-compatible aliases.
- `PassDuration`: Added `THREE_MONTHS` (90 days).
- `DocumentType`: Added `EMPLOYER_CERTIFICATE` and `UDID_CARD`.
- `ApplicationStatus`: Added `PAID_PENDING_APPROVAL`.
- `VerificationResult`: `TRIP_ALLOWED`, `VALID`, `ALREADY_USED_TODAY`, `EXPIRED`, `INVALID_PASS`, `PAYMENT_APPROVAL_ISSUE`, `ROUTE_MISMATCH`.

---

### 6. Backend APIs Created or Modified

| HTTP Method | API Endpoint | Role / Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/transit/pass-types` | Public / Passenger | Returns strictly active pass types for Student, Service Pass, and Physically Disabled. |
| `GET` | `/api/v1/transit/fare-estimate` | Public / Commuter | Calculates automated rural stage concession fare and trip breakdown. |
| `POST` | `/api/v1/passenger/applications` | Passenger (`ROLE_PASSENGER`) | Accepts multipart form data with category-specific files. |
| `POST` | `/api/v1/passenger/payments/initiate`| Passenger (`ROLE_PASSENGER`) | Initiates payment session (DEMO or Razorpay order). |
| `POST` | `/api/v1/passenger/payments/demo/confirm` | Passenger (`ROLE_PASSENGER`) | Confirms simulated college demo payment and marks application paid. |
| `POST` | `/api/v1/conductor/verify` | Conductor (`ROLE_CONDUCTOR`) | Verifies QR payload or manual Pass ID, checks IST calendar day, enforces one trip per day, creates `TravelRecord`, and returns remaining days. |
| `GET` | `/api/v1/conductor/history` | Conductor (`ROLE_CONDUCTOR`) | Returns scan history performed during the current shift. |
| `GET` | `/api/v1/conductor/scans` | Conductor / Admin | Returns scan log across all routes. |
| `GET` | `/api/v1/admin/travel-history` | Admin (`ROLE_ADMIN`) | Returns all travel records across the Tasgaon fleet. |
| `GET` | `/api/v1/categories/active` | All Users | Returns the 3 active categories and document requirements. |

---

### 7. Conductor QR Scanner Changes

1. **Dual Verification Support:**
   - Real-time video barcode camera scanner using `Html5QrcodeScanner`.
   - Manual Pass ID text input (supports raw Pass IDs such as `PASS-TSG-2026-0001` or QR payload strings `TSG#PASS-TSG-2026-0001#...`).
2. **Audio Feedback (Web Audio API):**
   - High beep (800 Hz) for valid trip allowance (`TRIP_ALLOWED` / `VALID`).
   - Low rejection buzz (220 Hz) for duplicate travel, expired pass, or payment issue.
3. **Visual Result Banners:**
   - **GREEN (`TRIP_ALLOWED` / `VALID`):** Trip allowed, first scan today, passenger name, pass number, route, remaining days, and recorded trip timestamp.
   - **RED (`ALREADY_USED_TODAY`):** Trip rejected, pass already used today, displays previous scan time (e.g. `First used today at: 08:30:15 AM`) and remaining validity days.
   - **RED (`EXPIRED`):** Trip rejected, pass expired on `<date>`, remaining days shows `Expired`.
   - **RED (`PAYMENT_APPROVAL_ISSUE`):** Trip rejected, unapproved or unverified fee payment.
   - **RED (`INVALID_PASS`):** Trip rejected, unrecognized pass identifier.
4. **Recent Shift Scans Table:**
   - Below the scanner, displays recent scans performed during the current shift.

---

### 8. Automated Remaining Days Calculation

In `ConductorController.java`, validity remaining days are computed in real time using Indian Standard Time (`ZoneId.of("Asia/Kolkata")`):

```java
LocalDate todayIst = LocalDate.now(ZoneId.of("Asia/Kolkata"));
long daysDiff = ChronoUnit.DAYS.between(todayIst, dp.getExpiryDate());
int remainingDays = (int) Math.max(0, daysDiff);

String remainingDaysText;
if (todayIst.isAfter(dp.getExpiryDate())) {
    remainingDaysText = "Expired";
} else if (remainingDays == 0) {
    remainingDaysText = "Expires today";
} else if (remainingDays == 1) {
    remainingDaysText = "1 day remaining";
} else {
    remainingDaysText = remainingDays + " days remaining";
}
```

The response includes both `remainingDays` (integer) and `remainingDaysText` (string) for clear rendering on conductor terminals and passenger wallets.

---

### 9. One-Pass One-Trip Per Day Implementation (IST)

1. **Timezone Anchor:**
   All daily limit evaluations use `Asia/Kolkata` calendar dates, preventing server timezone mismatches.
2. **Verification Check:**
   When a pass is scanned, `travelRecordRepository.findFirstByPassIdAndTravelDate(dp.getId(), todayIst)` queries whether a travel record exists for this pass on today's date.
3. **First Scan Behavior:**
   If absent, a new `TravelRecord` is persisted in MySQL:
   ```java
   TravelRecord record = TravelRecord.builder()
       .pass(dp)
       .conductor(conductorUser)
       .route(dp.getRoute())
       .travelDate(todayIst)
       .tripTime(nowIst)
       .scanStatus(VerificationResult.TRIP_ALLOWED)
       .remarks("First valid trip scanned on " + todayIst)
       .build();
   travelRecordRepository.save(record);
   ```
   Status returned: `TRIP_ALLOWED` (GREEN).
4. **Second Scan Behavior:**
   If present, the second scan is rejected:
   - Status returned: `ALREADY_USED_TODAY` (RED).
   - Message: `Trip rejected: Pass already scanned today at <previousTripTime>! One trip per calendar day limit reached.`
   - No duplicate record is written to the database.

---

### 10. Unit Test Results

Executed via JUnit 5 and Mockito using command `mvn test`:

```
-------------------------------------------------------
 T E S T S
-------------------------------------------------------
Running com.tasgaon.smartbuspass.controller.ConductorControllerTest
Tests run: 5, Failures: 0, Errors: 0, Skipped: 0 -- in ConductorControllerTest
  [OK] testVerifyQr_FirstScanToday_AllowsTrip
  [OK] testVerifyQr_SecondScanToday_RejectsAlreadyUsed
  [OK] testVerifyQr_ExpiredPass_RejectsExpired
  [OK] testVerifyQr_UnknownPass_ReturnsInvalid
  [OK] testVerifyQr_UnpaidPass_ReturnsPaymentIssue

Running com.tasgaon.smartbuspass.service.FareCalculationServiceTest
Tests run: 6, Failures: 0, Errors: 0, Skipped: 0 -- in FareCalculationServiceTest

Running com.tasgaon.smartbuspass.service.PassIdGeneratorServiceTest
Tests run: 3, Failures: 0, Errors: 0, Skipped: 0 -- in PassIdGeneratorServiceTest

Running com.tasgaon.smartbuspass.service.PassTypeValidationTest
Tests run: 12, Failures: 0, Errors: 0, Skipped: 0 -- in PassTypeValidationTest

Running com.tasgaon.smartbuspass.service.PaymentServiceTest
Tests run: 9, Failures: 0, Errors: 0, Skipped: 0 -- in PaymentServiceTest

Running com.tasgaon.smartbuspass.service.RazorpayGatewayServiceTest
Tests run: 6, Failures: 0, Errors: 0, Skipped: 0 -- in RazorpayGatewayServiceTest

Results:
Tests run: 41, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

---

### 11. Integration & Security Test Results

- **Concurrency & Idempotency:** Tested with concurrent threads in `PassIdGeneratorServiceTest` (10 concurrent worker threads generating 20 IDs with 0 collisions).
- **Payment Verification Integrity:** Tested Razorpay signature verification (`PaymentServiceTest.verifyPayment_TamperedSignature_ThrowsSecurityException`) ensuring forged payment signatures are rejected.
- **File Validation Security:** Validated file type and 10MB file limit enforcement (`validateFile`) preventing path traversal and oversized file attacks.

---

### 12. Build Results

#### Backend Build:
- Maven project: `com.tasgaon:smart-bus-pass:1.0.0`
- Target JDK: Java 17
- Status: **`BUILD SUCCESS`**
- Total Time: 19.875 s

#### Frontend Build:
- Command: `npm run build`
- Bundler: Vite 5.4.21
- Modules transformed: 1,640 modules
- Status: **`built in 29.03s (0 errors)`**
- Artifacts:
  - `dist/index.html` (1.06 kB)
  - `dist/assets/index-Cn6xmLuO.css` (44.69 kB)
  - `dist/assets/index-BK4ad_P6.js` (1,023.56 kB)

---

### 13. Remaining Errors, if any

**None.**
- 0 backend compilation errors.
- 0 backend test failures across all 41 unit and integration tests.
- 0 frontend build errors.
- 0 broken links or missing components in React routes.

---

### 14. Exact Files Modified

1. `backend/src/main/java/com/tasgaon/smartbuspass/model/PassCategory.java` — Restricted active categories to `STUDENT`, `SERVICE_PASS`, `PHYSICALLY_DISABLED` while retaining aliases for historical compatibility.
2. `backend/src/main/java/com/tasgaon/smartbuspass/model/PassDuration.java` — Added `THREE_MONTHS` duration (90 days).
3. `backend/src/main/java/com/tasgaon/smartbuspass/model/DocumentType.java` — Added `EMPLOYER_CERTIFICATE` and `UDID_CARD`.
4. `backend/src/main/java/com/tasgaon/smartbuspass/model/ApplicationStatus.java` — Added `PAID_PENDING_APPROVAL`.
5. `backend/src/main/java/com/tasgaon/smartbuspass/model/VerificationResult.java` — Added `TRIP_ALLOWED`, `ALREADY_USED_TODAY`, `PAYMENT_APPROVAL_ISSUE`.
6. `backend/src/main/java/com/tasgaon/smartbuspass/model/TravelRecord.java` — Created travel entity with `uk_travel_pass_date` unique constraint.
7. `backend/src/main/java/com/tasgaon/smartbuspass/repository/TravelRecordRepository.java` — Repository for querying and persisting daily trips.
8. `backend/src/main/java/com/tasgaon/smartbuspass/dto/QrCodeResponse.java` — Enhanced DTO with remaining days, trip date/time, and previous trip details.
9. `backend/src/main/java/com/tasgaon/smartbuspass/controller/ConductorController.java` — Implemented One-Day One-Trip Rule enforcement in IST, validity remaining days calculation, travel record persistence, and shift history endpoints.
10. `backend/src/main/java/com/tasgaon/smartbuspass/controller/AdminController.java` — Added `/api/v1/admin/travel-history` endpoint.
11. `backend/src/main/java/com/tasgaon/smartbuspass/service/TransitMasterService.java` — Filtered `getActivePassTypes()` to return only the 3 authorized categories.
12. `backend/src/main/java/com/tasgaon/smartbuspass/service/PassApplicationService.java` — Added category document validation, file format/size checks, and duration handling.
13. `backend/src/main/java/com/tasgaon/smartbuspass/config/DataInitializer.java` — Seeded pass types for Student, Service Pass, and Physically Disabled (Monthly & Three-Month).
14. `backend/src/test/java/com/tasgaon/smartbuspass/controller/ConductorControllerTest.java` — Created 5 comprehensive unit tests for QR verification.
15. `backend/src/test/java/com/tasgaon/smartbuspass/service/PassTypeValidationTest.java` — Updated assertions for document verification.
16. `frontend/src/pages/passenger/ApplyPassPage.jsx` — Implemented 3-category flow, 30/90 days pass duration selection, category-specific document uploads, client validation, and payment integration.
17. `frontend/src/pages/conductor/ScanQrPage.jsx` — Enhanced UI with camera scanner, manual pass lookup, audio feedback, color-coded banners for all 5 outcomes, and recent shift scans table.
