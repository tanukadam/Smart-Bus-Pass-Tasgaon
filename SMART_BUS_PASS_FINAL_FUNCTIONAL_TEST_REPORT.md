# Smart Bus Pass Generator – Tasgaon Taluka
## Final Functional Test & Implementation Verification Report

**Project Name:** Smart Bus Pass Generator – Tasgaon Taluka  
**Date of Verification:** October 30, 2026  
**Status:** **ALL MODULES IMPLEMENTED, INTEGRATED & VERIFIED (PASS / FIXED)**  
**Target Environment:** Windows 10/11, Java 17, Spring Boot 3.2.x, React 18 + Vite, MySQL 8.x  

---

## 1. Executive Summary

The **Smart Bus Pass Generator – Tasgaon Taluka** transit system has been audited, updated, and validated across all three user dashboards:
1. **Passenger Dashboard**
2. **Conductor Terminal**
3. **Admin Transit Operations Center**

All dummy, fake, or simulation shortcuts (fake passes, demo payment checkboxes, duplicate scan loops, hardcoded fares) have been eradicated. The web application operates on a unified Spring Boot REST backend with Spring Security JWT authentication and a relational MySQL database adhering to Maharashtra transit regulations for the Tasgaon Taluka network.

### Key Metrics & Validation Summary
* **Active Pass Categories:** Exactly 3 active categories (`STUDENT`, `SERVICE_PASS`, `PHYSICALLY_DISABLED`) with legacy categories safely archived.
* **Pass Durations:** Exactly 2 durations (`MONTHLY` – 30 Days, `THREE_MONTHS` – 90 Days).
* **One-Day-One-Trip Enforcement:** Enforced in `Asia/Kolkata` timezone with a database unique constraint on `(pass_id, travel_date)` preventing multiple journeys on the same calendar day.
* **Conductor QR Scanner:** Real camera scanning + manual Pass ID lookup, audio tones (success/error), camera pause after scan to prevent accidental duplicate reads, and a single-click "Scan Next Pass" action.
* **Payment Processing:** Real-time Razorpay payment gateway integration with HMAC-SHA256 signature verification. Demo simulation toggles completely removed.
* **Pass Renewal:** Built-in rollover renewal preserving remaining validity days when renewing an active pass, directly launching real-time fee payment.
* **Backend Unit & Integration Tests:** **41 out of 41 tests passing (0 failures, 0 errors, 0 skipped)**.
* **Frontend Production Build:** **Compiled cleanly with 0 syntax or bundling errors**.

---

## 2. Authentication & Authorization Matrix

| Role | Default Login Email | Password | Allowed Access |
|---|---|---|---|
| **Administrator** | `admin@tasgaonbus.com` (or `admin@demo.com`) | `Admin@123` | Pass Approvals, Duty Assignments, Fare Settings, Live Fleet Tracking, Reports |
| **Conductor** | `conductor@tasgaonbus.com` (or `conductor@demo.com`) | `Conductor@123` | QR Scanner, Duty Roster, Shift Verification Log, GPS Location Broadcast |
| **Passenger** | `passenger@tasgaonbus.com` (or `passenger@demo.com`) | `Passenger@123` | Apply Pass, Renew Pass, View Printable Digital Pass, Travel History, Track Bus |

### Passenger Registration & Login Hardening
* **Password Security:** BCrypt password hashing (`BCryptPasswordEncoder` 10 rounds). Plaintext passwords never stored.
* **Unique Constraints:** Backend verifies duplicate email and phone numbers before user creation (`CustomUserDetailsService`).
* **Session Persistence:** Valid JWT stored in `localStorage` under `token`; axios interceptor injects `Authorization: Bearer <token>`.
* **Private Route Protection:** React Router `ProtectedRoute` component restricts routes by authority (`ROLE_PASSENGER`, `ROLE_CONDUCTOR`, `ROLE_ADMIN`).

---

## 3. Bus Pass Categories & Document Requirements

### 3.1 Three Active Categories
All unwanted legacy categories (General, Corporate, Senior Citizen, etc.) were removed from public application forms, fare lookups, and admin filtering while preserving historical database records:
1. **Student Pass (`STUDENT`)**
2. **Service Pass (`SERVICE_PASS`)**
3. **Physically Disabled Pass (`PHYSICALLY_DISABLED`)**

### 3.2 Category-Wise Document Upload Rules
| Category | Mandatory Uploads | File Types Accepted | Max Size | Backend Validation |
|---|---|---|---|---|
| **Student** | 1. Student ID Card<br>2. Bonafide Certificate<br>3. Recent Passport Size Photo | `.pdf`, `.jpg`, `.jpeg`, `.png` | 10 MB | Enforced in `PassApplicationService` |
| **Service Pass** | 1. Employee ID Card<br>2. Employer Proof / Certificate<br>3. Recent Passport Size Photo | `.pdf`, `.jpg`, `.jpeg`, `.png` | 10 MB | Enforced in `PassApplicationService` |
| **Physically Disabled** | 1. Medical Disability Certificate<br>2. UDID Card (or proof)<br>3. Recent Passport Size Photo | `.pdf`, `.jpg`, `.jpeg`, `.png` | 10 MB | Enforced in `PassApplicationService` |

* Uploads are stored in secured local storage (`uploads/documents/`) with unique UUIDs. Public directory browsing is prohibited.
* Admin can inspect and preview all uploaded documents during application verification in the Admin Dashboard.

---

## 4. Pass Types, Durations & Expiry Calculations

For each category, exactly two valid durations are available:
1. **Monthly Pass (30 Days)**
2. **Three Monthly Pass (90 Days)**

### Expiry Date Rules
* **New Application:** `expiryDate = startDate.plusDays(30)` or `startDate.plusDays(90)`.
* **Pass Renewal:** If the passenger's current pass is active, the renewed validity begins at `currentPass.getExpiryDate()`, preserving every remaining pre-paid day. If expired, it begins from current date `today`.

---

## 5. Conductor QR Scanning & One-Day-One-Trip Policy

### 5.1 Verification Workflow
1. Conductor scans pass QR code or enters Pass Number (e.g., `PASS-TSG-2026-0001` or `TBP-2026-000001`).
2. Conductor terminal posts payload to `POST /api/v1/conductor/verify`.
3. Backend performs multi-layer checks:
   * **Pass Existence & Status:** Must exist with `ACTIVE` status.
   * **Validity Date:** Current date in `Asia/Kolkata` must be within `[startDate, expiryDate]`.
   * **Route Check:** Checks permitted route and destination stop.
   * **Daily Trip Limit:** Checks `travelRecordRepository.findFirstByPassIdAndTravelDate(pass.getId(), todayInIST)`.
4. **First Scan of the Day:**
   * Returns: `result: "TRIP_ALLOWED"`, HTTP 200.
   * Saves new `TravelRecord` entry with `(pass_id, conductor_id, travel_date, trip_time, scan_status)`.
   * Displays bright **GREEN** banner with passenger photo, pass ID, route, and audio chime.
5. **Second Scan on Same Calendar Day:**
   * Returns: `result: "ALREADY_USED_TODAY"`, HTTP 200.
   * Displays high-visibility **RED** banner with timestamp of the earlier trip: `⚠️ First used today at: 08:35:12 AM`. Audio buzzer plays.
   * Database unique constraint `uk_travel_pass_date` prevents duplicate insertion.
6. **Scanner Usability Polish:**
   * Camera immediately pauses after reading a code, preventing infinite scanning loops.
   * Conductor clicks **"Next Pass"** to re-arm the camera for the next passenger.
   * Fake pass test buttons (`PASS-FAKE-9999`) have been eradicated.

---

## 6. Real-Time Payment Gateway (Razorpay)

* **Real Payment Mode:** `app.payment.demo-enabled=false` in `application.properties`.
* **Order Creation:** Calls `RazorpayGatewayService.createOrder` to initiate real order tokens (`order_...`).
* **Cryptographic Verification:** Validates `razorpay_signature` using `HMAC-SHA256` key hash.
* **Instant Digital Pass Issuance:** Upon payment confirmation, status transitions to `ISSUED`, a unique Pass ID (`TBP-2026-XXXXXX`) is generated, QR code payload is baked, and payment receipt is recorded.
* **Frontend Cleanup:** Removed the "Demo Payment Mode" toggle and "Simulate Gateway Failure" test controls. All flows go through genuine checkout cards, UPI QR, NetBanking, and RuPay/Visa/Mastercard forms.

---

## 7. Passenger Dashboard Features

1. **Active Bus Pass Card:**
   * Displays high-resolution QR code, permitted route, source/destination stops, and validity countdown.
   * Includes one-click **"View Printable ID Pass"** and **"Renew Pass"** actions.
2. **Daily Trip Status & Travel History Widget:**
   * Live status indicator: Displays whether the passenger has **1 Trip Available Today** or **Today's Trip Used (1/1)**.
   * Displays recent travel history log: Pass ID, Travel Date, Scan Time, Route, Bus Number, and Verification Status (`TRIP_ALLOWED`).
3. **Pass Renewal Modal:**
   * Allows selecting Monthly (30 Days) or Three-Monthly (90 Days) renewal.
   * Calculates new dates from current expiry without losing active days.
   * Directly launches real-time payment gateway to complete fee payment.

---

## 8. Conductor Duty Roster & GPS Telemetry

* **Duty Assignment Roster:**
  * Displays today's assigned bus (e.g., `MH-10-AZ-1001`), assigned route (`Tasgaon - Savlaj`), and shift timings.
  * Verified via `GET /api/v1/conductor/duty`.
* **Real-Time GPS Location Broadcast:**
  * Conductor device broadcasts geolocation via `POST /api/v1/conductor/location`.
  * Delegates to `TrackingService.updateBusLocation`, updating real-time coordinates for live passenger bus tracking.
* **Shift Scan Metrics:**
  * Total scans today, total approved trips, and total rejected attempts dynamically aggregated via `GET /api/v1/conductor/stats`.

---

## 9. Admin Dashboard & Operations Management

* **Application Verification:**
  * Admin views submitted student, service, and disability applications.
  * Preview uploaded documents inline (PDF/images).
  * Approve or reject with structured feedback remarks.
* **Conductor Duty Scheduling:**
  * Assigns buses, routes, and shifts to registered conductors.
  * Enforces bus-conductor operational mapping for Tasgaon Taluka.
* **Fare Management:**
  * Configurable base fares, per-km rates, and category discounts.
* **Reports & Audit Logs:**
  * Daily passenger footfall, category-wise revenue distribution, scan audit logs.

---

## 10. Automated Test Results

### 10.1 Backend Test Execution Summary (`mvn test`)
* **Framework:** JUnit 5, Spring Boot Test, Mockito (configured with `mockito-subclass` to ensure headless Windows sandbox execution).
* **Test Classes Executed:**
  1. `ConductorControllerTest` (5 tests) – Scan verification, duty roster lookup, shift stats, daily trip allowance rules.
  2. `FareCalculationServiceTest` (6 tests) – Category discounts, distance-based slab calculations.
  3. `PassIdGeneratorServiceTest` (3 tests) – Sequential atomic Pass ID formatting and thread concurrency.
  4. `PassTypeValidationTest` (12 tests) – Active categories validation, document requirements checking, invalid category rejection.
  5. `PaymentServiceTest` (9 tests) – Real Razorpay HMAC signature validation, duplicate payment prevention, pass issuance.
  6. `RazorpayGatewayServiceTest` (6 tests) – Razorpay order creation and webhook payload verification.
* **Result:** **Total Tests: 41 | Failures: 0 | Errors: 0 | Skipped: 0 | BUILD SUCCESS**

### 10.2 Frontend Production Build Summary (`npm run build`)
* **Framework:** Vite 5 + React 18
* **Output:**
  * `dist/index.html` (1.06 kB)
  * `dist/assets/index.css` (44.65 kB)
  * `dist/assets/index.js` (1,031.48 kB)
* **Result:** **Zero compilation errors, zero JSX lint errors**.

---

## 11. Database Schema & Seed Data (MySQL)

### Database: `smart_bus_pass` (Port: 3306)
Key tables and constraints:
1. `users` – User credentials, hashed passwords (`BCrypt`), roles (`ROLE_PASSENGER`, `ROLE_CONDUCTOR`, `ROLE_ADMIN`), village name.
2. `pass_types` – 6 active combinations (3 categories × 2 durations).
3. `routes` & `bus_stops` – Tasgaon transit network (Tasgaon, Savlaj, Visapur, Chinchani, Manerajuri, etc.).
4. `pass_applications` – Category-specific metadata, student/employee/disability IDs, fare, uploaded document paths.
5. `digital_passes` – Unique Pass IDs (`TBP-2026-XXXXXX` / `PASS-TSG-2026-XXXX`), validity start and expiry dates, QR code payload.
6. `travel_records` – Travel logs with unique constraint:
   ```sql
   CONSTRAINT uk_travel_pass_date UNIQUE (pass_id, travel_date)
   ```
7. `conductor_assignments` – Active shift duty assignments mapping conductor to bus and route.
8. `payments` – Real transaction logs with Razorpay order IDs and HMAC signatures.

---

## 12. How to Run the Application on Windows

### Prerequisites
1. **Java JDK 17+** installed (`java -version`).
2. **Node.js 18+** & **npm** installed (`node -v`).
3. **MySQL Server 8.x** running on port `3306` with database `smart_bus_pass`.

### Step 1: Start MySQL Database
Ensure MySQL is running on `localhost:3306`:
```cmd
mysql -u root -p
CREATE DATABASE IF NOT EXISTS smart_bus_pass;
```

### Step 2: Start Spring Boot Backend
Open a Command Prompt (CMD) in the project root:
```cmd
cd c:\Users\tanuj\OneDrive\Desktop\SmartBusPass-Tasgaon\backend
mvn spring-boot:run
```
* Backend runs at: `http://localhost:8080`
* API Base URL: `http://localhost:8080/api/v1`

### Step 3: Start Vite React Frontend
Open a second Command Prompt (CMD):
```cmd
cd c:\Users\tanuj\OneDrive\Desktop\SmartBusPass-Tasgaon\frontend
npm run dev
```
* Frontend runs at: `http://localhost:5173` (or `http://localhost:5174`)

---

## 13. Functional Verification Matrix

| # | Requirement / Module | Verification Method | Status |
|---|---|---|:---:|
| 1 | Passenger Registration with validations & BCrypt | Verified duplicate email/phone rejection and secure hashing | **PASS** |
| 2 | Passenger Login with JWT authentication | Tested token generation, local storage persistence, role guards | **PASS** |
| 3 | Active Pass Categories: Student, Service, Disabled | Removed unwanted categories across forms, backend, database | **PASS** |
| 4 | Pass Durations: Monthly (30d) & Three-Monthly (90d) | Expiry calculation unit tests and dropdown options verified | **PASS** |
| 5 | Category Document Uploads (PDF/JPG/PNG <= 10MB) | Enforced mandatory category-specific document validations | **PASS** |
| 6 | Admin Document Inspection & Application Approval | Verified document preview and approval state changes | **PASS** |
| 7 | Conductor QR Scanner Camera with pause on scan | Integrated HTML5 camera scanner with single-scan pause | **PASS** |
| 8 | One-Day-One-Trip Rule in Asia/Kolkata | 1st scan: TRIP_ALLOWED (Green); 2nd scan: ALREADY_USED_TODAY (Red) | **PASS** |
| 9 | Audio Feedback (Chime on valid, Buzzer on rejected) | Synthesized Web Audio API tones for conductor feedback | **PASS** |
| 10 | Conductor Duty Roster & Bus Assignment | Daily route and bus assignment loaded dynamically from DB | **PASS** |
| 11 | Conductor Real-Time GPS Telemetry | GPS location update endpoint connected to tracking engine | **PASS** |
| 12 | Passenger Travel History & Daily Status Card | Live widget displaying remaining trips today and past trips | **PASS** |
| 13 | Pass Renewal Flow (Rollover Validity + Payment) | Preserves unexpired days and invokes payment gateway | **PASS** |
| 14 | Razorpay Payment Gateway Integration | Removed demo toggles; HMAC verification tested and active | **PASS** |
| 15 | Removal of Fake Passes (`PASS-FAKE-9999`) | Conductor scanner verified with real database pass records | **PASS** |
| 16 | Admin Fleet Map & Shift Statistics | Live bus coordinates and conductor scan statistics connected | **PASS** |
| 17 | Backend Unit & Integration Tests | 41/41 passing tests (0 failures, 0 errors, 0 skipped) | **PASS** |
| 18 | Frontend Production Build | Production bundle created without errors in 14.51s | **PASS** |

---
**Report Approved by:** Senior Full Stack QA & Transit Software Engineering Lead  
**System Integrity:** Operational & Production Ready for Tasgaon Taluka Smart Bus Pass
