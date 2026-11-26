# Smart Bus Pass Management & Real-Time Bus Tracking System for Tasgaon Taluka

**Final Year Major Project Guide & Documentation**  
*Tailored specifically for Tasgaon Taluka, Sangli District, Maharashtra, India*

---

## 📌 Technology Stack

- **Frontend:** React.js 18 + Vite, Tailwind CSS, Leaflet OpenStreetMap, HTML5 QR Scanner
- **Backend:** Java Spring Boot 3.2.5, Spring Security 6, Spring Data JPA / Hibernate
- **Database:** MySQL 8.x
- **Security:** Stateless JWT Authentication + BCrypt Hashing (12 rounds)
- **QR Engine:** Google ZXing (Core & JavaSE) for cryptographically signed QR codes
- **Real-Time GPS:** WebSocket (STOMP over SockJS) + REST fallback telemetry
- **API Testing:** Postman (`docs/postman/SmartBusPass_Tasgaon.postman_collection.json`)
- **IDE:** Antigravity

---

## 👥 Pre-Configured Demo Credentials

The backend comes with an automated `DataInitializer` and SQL seed scripts that pre-populate Tasgaon Taluka accounts:

| Role | Username / Email | Password | Responsibilities |
|------|------------------|----------|-------------------|
| **Admin** | `admin@tasgaonbus.com` | `password123` | Approves pass applications, manages villages/stops/routes/buses, assigns conductor duties, resolves grievances, views revenue & transit metrics. |
| **Conductor** | `conductor@tasgaonbus.com` | `password123` | Views assigned bus and route in Tasgaon, scans passenger QR passes via camera, gets instant `VALID` / `EXPIRED` / `ROUTE_MISMATCH` alerts, transmits bus GPS telemetry. |
| **Passenger** | `passenger@tasgaonbus.com` | `password123` | Searches routes, applies for student/general pass with document uploads, simulates online fee payment, downloads printable QR pass ID card, tracks buses live. |

*(The login screen also features **1-click auto-fill buttons** for fast demonstration without typing).*

---

## 🚀 How to Run the Project

### 1. Database Setup (MySQL)
Make sure MySQL server is running on `localhost:3306`.
Create the database or let Spring Boot auto-create it:
```sql
CREATE DATABASE IF NOT EXISTS smart_bus_pass_tasgaon CHARACTER SET utf8mb4;
```
*(Optional: Run `database/schema.sql` and `database/tasgaon_seed_data.sql` if you prefer manual SQL initialization).*

### 2. Run Backend (Java Spring Boot)
Open terminal in `backend/`:
```bash
mvn spring-boot:run
```
- Server starts at `http://localhost:8080`
- On first startup, `DataInitializer` automatically populates the 10 Tasgaon villages, stops, routes, demo buses, and demo accounts!

### 3. Run Frontend (React + Vite)
Open a new terminal in `frontend/`:
```bash
npm install
npm run dev
```
- Frontend starts at `http://localhost:5173`
- API calls to `/api` and `/uploads` are automatically proxied to the Spring Boot server.

---

## 🧭 Tasgaon Taluka Operational Scope

1. **Covered Villages:**
   - Tasgaon Central (City & Main Depot)
   - Savlaj
   - Manerajuri
   - Nimani
   - Visapur
   - Bastawade
   - Chinchani
   - Turachi
   - Borgaon
   - Shirgaon

2. **Routes & Demo Fleet:**
   - Route `TSG-SVL-01`: Tasgaon ST Depot to Savlaj via Bastawade (18.5 km)
   - Route `TSG-MNR-02`: Tasgaon ST Depot to Manerajuri via Chinchani (14.2 km)
   - Route `TSG-VSP-03`: Tasgaon ST Depot to Visapur via Borgaon (16.0 km)
   - Buses tagged e.g., `MH-10-DEMO-101`, `MH-10-DEMO-102` (clearly marked demo registrations for academic demonstration).
   - Real bus numbers and additional routes can be added dynamically at any time through the **Admin Dashboard**.

---

## 🎯 Verification & Testing Scenarios

1. **Test Pass Application Workflow:**
   - Log in as Passenger (`passenger@tasgaonbus.com`).
   - Click "Apply Bus Pass". Select Route: `TSG-SVL-01`, Category: `Student (Monthly - 66.67% discount)`.
   - Observe the automated concession fare calculation.
   - Upload sample identity proofs and submit.
   - Log in as Admin (`admin@tasgaonbus.com`).
   - Navigate to "Pass Approvals", review uploaded documents, click "Approve for Payment".
   - Switch back to Passenger portal. Under "My Digital Passes", click "Pay Concession Fee".
   - Choose UPI / Card simulation. Click "Simulate Payment".
   - Celebratory confetti triggers, and a high-resolution ZXing QR digital pass is instantly issued!

2. **Test Conductor QR Scanning:**
   - Log in as Conductor (`conductor@tasgaonbus.com`).
   - Go to "Scan Pass QR".
   - Click "Test Valid Demo Pass" (or point camera at the screen showing the generated pass QR).
   - Observe immediate 🟢 **VALID BUS PASS** green alert with passenger photo, name, category, and audio chime.
   - Click "Test Invalid / Fake Pass" to observe 🔴 **INVALID PASS** alert.

3. **Test Real-Time Bus GPS Tracking:**
   - As Conductor, go to "Transmit Bus GPS" and click "Run Route Simulator".
   - In another browser window, open `http://localhost:5173/live-map`.
   - Observe the bus marker (`MH-10-DEMO-101`) moving live along the Tasgaon road network!

---

## 📘 Passenger Dashboard & Verification Design

For the detailed passenger dashboard UX, four-category eligibility/document matrix, application verification state machine, document security requirements, and current-versus-target architecture, see [Passenger Dashboard, Pass Rules, and Document Verification](./PASSENGER_DASHBOARD_AND_VERIFICATION.md).
