# Smart Bus Pass Management & Real-Time Bus Tracking System for Tasgaon Taluka

> **A Major Engineering Project specifically designed for Tasgaon Taluka, Sangli District, Maharashtra, India.**

📖 **[View Complete Project Documentation & Technical Report](docs/SMART_BUS_PASS_PROJECT_REPORT.md)** *(Formal Academic MCA/Engineering Project Report: Introduction, SRS, Architecture, DFDs, ERD, 20 Database Tables, UML Diagrams, Test Cases & Reports)*

---

## 🚌 System Overview

This project modernizes the rural and suburban public transit ecosystem of **Tasgaon Taluka**. It delivers:
- **Digital Bus Pass Lifecycle:** Student and general concession applications, online document upload, automated fare calculations, and simulated fee payments.
- **Tamper-Proof QR Codes:** High-resolution ZXing QR code generation containing encrypted cryptographic payloads for fast offline/online conductor verification.
- **Conductor Mobile Scanner:** In-browser smartphone camera scanning with instant visual and acoustic validation (`VALID`, `EXPIRED`, `ROUTE_MISMATCH`, `INVALID`).
- **Real-Time Bus Tracking:** Live GPS bus telemetry displayed on interactive Leaflet OpenStreetMap across Tasgaon Taluka road networks.
- **Administrative Control Desk:** Application document review, route/halt sequencing, bus fleet management, conductor duty allocation, and grievance resolution.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons, Leaflet / OpenStreetMap, HTML5 QR Scanner |
| **Backend** | Java Spring Boot 3.2.5, Spring Security 6, Spring Data JPA / Hibernate |
| **Security** | Stateless JWT Authentication, BCrypt Password Hashing (12 rounds) |
| **Database** | MySQL 8.x |
| **QR Engine** | Google ZXing (Core & JavaSE) |
| **Real-Time Telemetry** | WebSocket (STOMP over SockJS) + REST Polling Fallback |
| **API Testing** | Postman Collection (`docs/postman/SmartBusPass_Tasgaon.postman_collection.json`) |
| **IDE** | Antigravity |

---

## 📁 Repository Structure

```text
SmartBusPass-Tasgaon/
├── frontend/                     # React + Vite client application
│   ├── src/
│   │   ├── components/           # Navbar, Sidebar, Leaflet Live Map, Guards
│   │   ├── context/              # AuthContext (JWT session management)
│   │   ├── pages/
│   │   │   ├── public/           # Home, Login, Register, Routes, Live Map
│   │   │   ├── passenger/        # Dashboard, Apply Pass, Wallet, ID Print, Complaints
│   │   │   ├── conductor/        # Shift Duty, Camera Scanner, Audit, GPS Emitter
│   │   │   └── admin/            # Stats, Doc Verification, Routes, Fleet, Duty
│   │   └── services/             # Axios API client with JWT interceptors
│   ├── package.json
│   └── vite.config.js
├── backend/                      # Java Spring Boot REST API
│   ├── src/main/java/com/tasgaon/smartbuspass/
│   │   ├── controller/           # REST Endpoints for Auth, Transit, Passenger, Conductor, Admin
│   │   ├── model/                # 17 JPA Domain Entities & Enums
│   │   ├── repository/           # Spring Data JPA Repositories
│   │   ├── security/             # Spring Security 6, JWT Provider & Filters
│   │   ├── service/              # Core Services & ZXing QR Generator
│   │   └── config/               # DataInitializer, WebMvc, WebSocket Config
│   └── pom.xml                   # Maven dependencies
├── database/                     # SQL Schemas and Master Data
│   ├── schema.sql                # Complete MySQL DDL
│   └── tasgaon_seed_data.sql     # Master seed data for Tasgaon Taluka
└── docs/                         # Documentation and Testing
    ├── PROJECT_GUIDE.md          # Comprehensive setup and defense test scenarios
    ├── PASSENGER_DASHBOARD_AND_VERIFICATION.md # Passenger, pass rules, and verification design
    └── postman/                  # Ready-to-import Postman Collection
```

For detailed passenger dashboard behavior, pass-category eligibility, document verification, and architecture, see [the passenger and verification design guide](docs/PASSENGER_DASHBOARD_AND_VERIFICATION.md).

---

## ⚡ Quick Demo Accounts

Pre-seeded and configured for instant testing:

| Role | Username / Email | Password | Quick Features |
|---|---|---|---|
| **Admin** | `admin@tasgaonbus.com` | `password123` | Dashboard metrics, document approval, fleet & route CRUD |
| **Conductor** | `conductor@tasgaonbus.com` | `password123` | Camera QR scanner, shift duty view, GPS telemetry broadcaster |
| **Passenger** | `passenger@tasgaonbus.com` | `password123` | Apply for student pass, simulate UPI payment, printable QR pass card |

---

## 🚀 Getting Started

### 1. Database
Ensure MySQL is running on port `3306`:
```sql
CREATE DATABASE IF NOT EXISTS smart_bus_pass_tasgaon CHARACTER SET utf8mb4;
```

### 2. Backend
```bash
cd backend
mvn spring-boot:run
```
Backend runs at `http://localhost:8080`.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend opens at `http://localhost:5173`.
