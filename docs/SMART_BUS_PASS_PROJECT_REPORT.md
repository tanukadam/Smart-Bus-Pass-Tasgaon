# SMART BUS PASS MANAGEMENT & REAL-TIME BUS TRACKING SYSTEM
## Comprehensive Project Documentation & Technical Report
### Designed and Implemented for Tasgaon Taluka, Sangli District, Maharashtra

---

## Academic Approval & Sign-Off

| Designation | Name | Academic Department | Institution |
| :--- | :--- | :--- | :--- |
| **Project Coordinator** | Prof. S. N. Wadkar | Dept. of Master of Computer Applications (MCA) | Faculty of Engineering & Technology |
| **Dean of R&D** | Prof. P. Belgali | Research & Development Cell | Faculty of Engineering & Technology |
| **Head of Department (HOD)** | Prof. R. S. Parkhe | Dept. of Master of Computer Applications (MCA) | Faculty of Engineering & Technology |

---

## Index / Table of Contents

| Chapter No. | Topic / Section Name | Subtopics | Page / Section |
| :---: | :--- | :--- | :---: |
| **1.** | **Introduction** | 1.1 Overview of the Project<br>1.2 Objectives of the Project<br>1.3 Scope of the Project<br>1.4 Problem Definition<br>1.5 Existing System<br>1.6 Limitations of Existing System<br>1.7 Proposed System<br>1.8 Advantages of Proposed System<br>1.9 Feasibility Study (Technical, Operational, Economic) | Section 1 |
| **2.** | **System Analysis** | 2.1 Requirements Analysis & Gathering<br>2.2 Software Requirement Specification (SRS)<br>2.3 Functional Requirements<br>2.4 Non-Functional Requirements<br>2.5 System Environment (Hardware & Software Specifications)<br>2.6 Use Case Diagrams (Passenger, Conductor, Admin)<br>2.7 Data Flow Diagrams (DFD Level 0, Level 1, Level 2 Details)<br>2.8 Entity Relationship Diagram (ERD - Full 20 Relational Tables) | Section 2 |
| **3.** | **System Design** | 3.1 Database Design (Full Schema Data Dictionary for 20 Tables)<br>3.2 Input Design & Interface Form Workflows<br>3.3 Output Design & Reporting Screens<br>3.4 UML Diagrams (Class Diagrams, Sequence Diagrams, Activity Diagrams) | Section 3 |
| **4.** | **System Implementation** | 4.1 Technologies Used & 3-Tier Layered Architecture<br>4.2 Module Descriptions (7 Integrated Subsystems)<br>4.3 Core Algorithms & Mathematical Formulations<br>4.4 Production Source Code Snippets<br>4.5 Testing Methods, Test Suites & Black-Box Test Cases | Section 4 |
| **5.** | **System Reports (With Valid Dates)** | 5.1 Real Database Operational Reports (Reports 1 to 6)<br>5.2 Detailed Comparison: Existing Manual System vs. Proposed Smart System | Section 5 |
| **6.** | **Conclusion & Future Scope** | 6.1 Conclusion<br>6.2 Current Limitations<br>6.3 Future Scope & System Enhancements | Section 6 |
| **7.** | **References** | 7.1 Textbooks & Reference Literature<br>7.2 Official Standards & Online Documentation<br>7.3 Academic Research Papers | Section 7 |
| **8.** | **Appendix** | Appendix A: Key Source Code Modules<br>Appendix B: End-User Operations Manual (Step-by-Step)<br>Appendix C: Complete Installation & Deployment Guide<br>Appendix D: Additional Master Registers (Reports 7 to 11) | Section 8 |

---

# 1. INTRODUCTION

### 1.1 Overview of the Project
Public road transport operated by the Maharashtra State Road Transport Corporation (MSRTC) forms the economic and educational lifeline of rural and semi-urban communities across Maharashtra. In **Tasgaon Taluka**, situated within the Sangli District of southwestern Maharashtra, daily commuters—predominantly secondary school and junior/senior college students, daily wage workers, government administrative personnel, and differently-abled citizens from surrounding agrarian villages including **Savlaj, Bastawade, Manerajuri, Visapur, Anjani, Nimani, and Borgaon**—depend heavily on stage-carriage buses to commute into Tasgaon city.

In the conventional operational model, applying for or renewing an MSRTC concession pass forces rural commuters to travel to the centralized Tasgaon MSRTC Bus Depot counter, wait in long queues, fill out handwritten application forms, attach physical document photocopies (Aadhaar cards, student bonafide certificates, institution ID cards, employer authorizations, or UDID disability certificates), and pay in cash. Depot clerks must manually look up stage-distance charts, perform manual arithmetic deductions, handwrite entries into physical paper registers, and issue physical laminated cards days later.

The **Smart Bus Pass Management & Real-Time Bus Tracking System** is a complete, enterprise-grade full-stack web application developed specifically to modernize and digitalize this entire rural transit ecosystem:
1. **Passenger Portal:** Enables 100% paperless registration, smart application submission with digital document uploads (PDF/JPG/PNG $\le 10\text{ MB}$), automated mathematical fare calculation based on MSRTC rural stage-distance tariffs, 256-bit SSL encrypted digital fee payment via Razorpay with instant e-receipt generation, digital pass issuance with tamper-proof cryptographic 2D QR codes, and live bus GPS tracking on interactive Leaflet OpenStreetMap.
2. **Conductor Terminal:** Operates inside any modern mobile web browser using the HTML5-QRCode engine to turn the conductor’s smartphone into a high-speed scanner. The terminal verifies commuter passes in under 1 second, enforces the strict Indian Standard Time (IST) calendar-day commute limit (maximum 1 OUTWARD and 1 RETURN trip per day), emits distinct auditory chime alerts, and continuously broadcasts bus GPS coordinates.
3. **Depot Administration Desk:** Provides depot supervisors with a centralized control desk for reviewing uploaded applicant credentials, managing geographic master data (villages, bus stops with GPS coordinates, routes with sequenced intermediate halts, and active fleet inventory), assigning conductor duty rosters, managing commuter grievances, and viewing real-time financial and passenger audit analytics.

### 1.2 Objectives of the Project
The primary objective is to deliver a secure, unified, zero-counter web application that manages the complete lifecycle of rural bus transit concessions across Tasgaon Taluka. Specific objectives comprise:
- **Zero-Counter Digital Concession Processing:** Allow students, employees, and Divyangjan commuters to apply for and renew bus passes online from any mobile or desktop device without physical depot visits.
- **Automated Mathematical Stage-Fare Calculation:** Calculate total pass subscription fees using standardized MSRTC rural stage-fare rules ($\text{Rs. } 1.50 \text{ per km}$, minimum base fare of $\text{Rs. } 10.00$, ceil-rounded to the integer) discounted by verified category concession percentages ($66.67\% - 70\%$ for students, $25\% - 30\%$ for employees, $75\% - 80\%$ for Divyangjan).
- **Cryptographically Signed Digital QR Passes:** Produce unique, tamper-proof Pass IDs (pattern `TBP-YYYY-NNNNNN`) alongside high-density 2D QR codes containing an HMAC payload verified against the database.
- **Sub-Second Conductor Verification:** Enable bus conductors to scan commuter digital passes using standard mobile phone cameras in under 1 second, providing immediate auditory tones and visual color feedback.
- **Strict Commute Allowance Enforcement:** Automatically restrict each digital pass to exactly **one OUTWARD** and **one RETURN** trip per calendar day based on Indian Standard Time ($\text{UTC}+05:30$).
- **Real-Time GPS Bus Telemetry:** Broadcast moving bus coordinates over WebSocket (STOMP/SockJS) directly onto an interactive OpenStreetMap Leaflet map.
- **Unified Audit & Fleet Control:** Provide depot authorities with real-time analytics on fleet utilization, daily travel records, revenue reconciliation, and automated passenger notification delivery.

### 1.3 Scope of the Project
The operational scope encompasses the rural and semi-urban transit corridors within a $25\text{ km}$ operating radius centered at Tasgaon Central Bus Depot. The user base includes rural students from regional institutes (such as Padmabhushan Vasantraodada Patil Mahavidyalaya), daily office workers, MSRTC conductors operating depot buses, and administrative officers at the Tasgaon Depot.

**In-Scope Capabilities:**
- 3 Dedicated Role Portals: Passenger, Conductor, and Transit Administrator.
- Geographic Master Data: Villages, GPS-tagged stops with audit histories, multi-stop routes with calculated halts.
- Concession Pass Processing: Student, Service/Employee, and Divyangjan passes for 30-day (Monthly) and 90-day (Quarterly) durations.
- Digital Payment Verification: Razorpay payment gateway integration with HMAC-SHA256 signature verification.
- Conductor Mobile Terminal: Browser-based camera QR code scanning, manual Pass ID fallback, trip direction recording.
- Real-Time Live Bus Tracking: Continuous conductor device geolocation broadcasting via WebSockets to passengers.
- Passenger Support: Grievance ticketing and system broadcast notifications.

**Out-of-Scope (Future Enhancements):**
- Single-journey unreserved seat ticketing.
- Native Android/iOS APK deployment (current system operates as a mobile-optimized Progressive Web App).
- Devanagari (Marathi) localization and hardware thermal ticket printer integration.

### 1.4 Problem Definition
Dairy, agricultural, and educational commuters in Tasgaon Taluka face significant challenges due to manual transit pass counters:
- **Excessive Queue Latency:** Commuters wait hours in counter lines, resulting in lost academic and working hours.
- **Manual Fare Calculation Errors:** Reading fares manually from printed stage charts leads to frequent pricing disputes and calculation errors.
- **Pass Forgery and Reuse:** Laminated cards can be forged, shared, or reused beyond validity dates because conductors cannot cross-verify cards against a central database.
- **Lack of Commute Direction Control:** Conductors cannot determine whether a passenger has already completed their authorized daily round trip.
- **No Transit Visibility:** Passengers waiting at rural village halts have no information on bus arrival times or delays.
- **Absence of Digital Audit Trails:** Cash collections at depot counters lack digital transaction records, complicating accounting and revenue auditing.

### 1.5 Existing System
The existing system relies on paper application forms, physical photocopies, and manual ledger registers maintained at the Tasgaon MSRTC Bus Depot. The commuter obtains a physical form, fills it out, collects certifying stamps from their school, college, or employer, and submits it at the depot window with cash. 

The pass clerk checks the documents, reads the distance and fare from a printed stage chart, writes the details into an issue register, and provides a laminated cardboard card. On the bus, conductors carry out quick visual checks of the printed card and photo. No electronic record of boardings, routes, or trip directions is captured.

### 1.6 Limitations of Existing System
- **Time Loss & Congestion:** Commuters waste hours at the depot during monthly renewal and admission peaks.
- **Paper Degradation:** Physical application files and registers are vulnerable to physical wear, water damage, and misplacement.
- **Revenue Leakage:** Forged, photocopied, or expired laminated passes are frequently used without detection.
- **Unrestricted Commuting:** Commuters frequently travel more than the authorized two trips per day because conductors cannot track daily usage.
- **Zero Transit Visibility:** Commuters at village halts have no information on bus schedules, breakdowns, or delays.
- **Lack of Financial Audit Trail:** Cash transactions at the counter lack digital transaction IDs and verifiable receipts.

### 1.7 Proposed System
The **Smart Bus Pass & Real-Time Tracking System** transitions all operations into a secure 3-tier web architecture:
- Passengers select boarding and destination halts online, instantly view an automated breakdown of distances and concession fares, upload digital documents (PDF/JPG/PNG), and make secure digital payments.
- Administrators review uploaded credentials from an intuitive web desk and issue cryptographically signed digital passes with 1-click approval.
- Conductors scan passes directly through their mobile web browser. The system verifies identity, validity dates, payment approval, route alignment, and daily commute allowances in sub-second time.
- Integrated GPS telemetry allows conductors to broadcast live bus positions to commuters waiting at village stops.

### 1.8 Advantages of Proposed System
- **Zero Physical Queues:** End-to-end application, verification, fee collection, and pass issuance occur online.
- **100% Fare Accuracy:** Fully automated calculation eliminates human arithmetic errors and pricing disputes.
- **Cryptographic Fraud Prevention:** Passes feature signed QR codes that link directly to database records, preventing pass reuse or forgery.
- **Automated Commute Restrictions:** Database constraints strictly limit passes to 1 OUTWARD and 1 RETURN journey per day.
- **Real-Time Passenger Telemetry:** Live Leaflet/OpenStreetMap tracking reduces waiting times at rural bus stops.
- **End-to-End Auditability:** All financial transactions, verification logs, and grievance submissions are permanently archived in MySQL.

### 1.9 Feasibility Study

#### 1. Technical Feasibility
The platform is developed using standard, battle-tested, open-source technologies:
- **Frontend:** React 18, Vite, Tailwind CSS, Leaflet OpenStreetMap, HTML5-QRCode.
- **Backend:** Java 17, Spring Boot 3.2.5, Spring Security 6, Spring Data JPA / Hibernate.
- **Database:** MySQL 8.0 with InnoDB relational storage engine.
- **Libraries:** Google ZXing 3.5.3 (QR Code Generation), Razorpay Java SDK 1.4.6, JJWT 0.12.5.
All software components are open-source and run on standard server hardware without proprietary runtime licenses. The system requires only an internet-connected device with a modern browser.

#### 2. Operational Feasibility
The web interface features responsive UI screens with role-based navigation. Conductors require no specialized handheld hardware—any camera-enabled smartphone operating Google Chrome or Microsoft Edge can perform pass verification and transmit GPS telemetry. Depot administrative staff require minimal training as the digital workflow matches the established MSRTC concession approval rules.

#### 3. Economic Feasibility
Development uses completely open-source tools, requiring zero commercial software licenses. Operational costs are restricted to standard cloud hosting and small transactional fees for successful Razorpay payments. The system generates immediate financial savings by eliminating paper passes, reducing counter staff labor, and eliminating revenue loss caused by fraudulent, reused, or forged transit passes.

---

# 2. SYSTEM ANALYSIS

### 2.1 Requirements Analysis & Gathering
System requirements were gathered through domain studies of MSRTC rural bus depot operations across Sangli District, field reviews of printed stage-distance fare tables, and direct interviews with:
1. **Rural Commuters (Students & Employees):** Identified key challenges: counter waiting times, cash change issues, and uncertainty regarding bus arrival times at rural village stops.
2. **Depot Pass Clerks & Administrative Officers:** Documented document verification workflows for Student, Service, and Divyangjan concessions, along with renewal criteria.
3. **MSRTC Bus Conductors:** Established practical requirements for the mobile verification terminal: sub-second scan speeds, large touch targets, high-contrast visual indicators, and distinct sound feedback.

### 2.2 Software Requirement Specification (SRS)

#### 2.2.1 Hardware Requirements
| Component | Minimum Specification | Recommended Specification |
| :--- | :--- | :--- |
| **Server CPU** | Dual-Core Intel Core i3 / AMD Ryzen 3 | Quad-Core Intel Core i5 / AMD Ryzen 5 or Cloud vCPU |
| **Server RAM** | 4 GB DDR4 | 8 GB - 16 GB DDR4 |
| **Server Storage** | 10 GB Free Storage Space | 50 GB NVMe SSD Storage |
| **Client Workstation** | 2 GB RAM, 1366x768 Display | 4 GB+ RAM, 1920x1080 Display |
| **Mobile Client (Conductor)** | Android 8.0+, 2 GB RAM, Camera, GPS | Android 11.0+, 4G LTE, Rear Camera with Autofocus |

#### 2.2.2 Software Requirements
| Layer | Technology Specification |
| :--- | :--- |
| **Operating System** | Windows 10/11, Ubuntu Linux 20.04/22.04 LTS, macOS |
| **Backend Runtime** | Java Development Kit (JDK) 17 LTS |
| **Backend Framework** | Spring Boot 3.2.5 (Spring Web, Spring Security, Spring Data JPA, WebSocket) |
| **Frontend Framework** | Node.js 18+ / 20+, React 18.2, Vite 5.1, Tailwind CSS 3.4 |
| **Database Management** | MySQL Server 8.0.x with InnoDB Storage Engine |
| **Build & Package Tools** | Apache Maven 3.8+, npm 10+ |
| **Client Web Browsers** | Google Chrome 90+, Mozilla Firefox 88+, Microsoft Edge 90+ |

### 2.3 Functional Requirements
1. **User Authentication & Authorization:** Multi-role user registration and login supporting Passenger, Conductor, and Admin roles. Stateless authentication using JSON Web Tokens (JJWT) with a 24-hour expiration window and BCrypt password encryption (strength 12).
2. **Transit Master Catalog:** Administrative management of villages, bus stops with exact GPS latitude/longitude, multi-stop bus routes with sequenced intermediate halts, and active bus inventory.
3. **Automated Concession Fare Engine:** Calculation of distance, total trips, gross fare, concession deductions, and net payable fee based on boarding and destination halts.
4. **Pass Application & Document Management:** Multi-part file upload supporting PDF, JPG, and PNG formats up to 10 MB for category-specific documents (e.g., Bonafide, Employee ID, UDID Disability Certificate).
5. **Payment Processing:** Integrated Razorpay checkout with client-server HMAC-SHA256 signature verification and automated application status updates (`PAID_PENDING_APPROVAL`).
6. **Pass Generation with Cryptographic QR Code:** Automated assignment of a unique Pass ID (`TBP-YYYY-NNNNNN`) and generation of a 350x350 PNG QR code containing encrypted validation parameters.
7. **Conductor Verification Terminal:** Mobile QR scanning via device camera with instant visual and sound alerts:
   - `TRIP_ALLOWED` (Green indicator, high-pitched audio tone)
   - `ALREADY_USED_TODAY` (Red indicator, warning tone)
   - `DIRECTION_ALREADY_SCANNED` (Amber indicator)
   - `EXPIRED` / `INVALID_PASS` / `ROUTE_MISMATCH` / `PAYMENT_APPROVAL_ISSUE`
8. **Real-Time GPS Bus Telemetry:** Background capture and transmission of bus geolocation by conductors, visualized on Leaflet OpenStreetMap for passenger tracking.
9. **Grievance Redressal & Broadcast Alerts:** Ticket submission by passengers with administrative review and resolution notes, accompanied by system notifications.

### 2.4 Non-Functional Requirements
- **Security:** Industry-standard BCrypt password hashing, stateless JWT authorization on all private endpoints, cross-origin resource sharing (CORS) whitelisting, and server-side HMAC payment verification.
- **Performance:** Sub-second conductor QR code verification ($\le 500\text{ ms}$ under 4G mobile networks) and fast dashboard loading ($\le 2\text{ seconds}$).
- **Concurrency & Data Integrity:** Pessimistic locking on yearly Pass ID counters, atomic payment transactions, and unique database keys on `(pass_id, travel_date, trip_type)` preventing duplicate trip scans.
- **Timezone Standardization:** Absolute enforcement of Indian Standard Time (`Asia/Kolkata`, $\text{UTC}+05:30$) across all daily commute calculations regardless of hosting server timezone.

### 2.5 System Environment Architecture
The system is constructed as a decoupled 3-tier web architecture:
1. **Presentation Tier (Frontend):** React 18 SPA built with Vite and Tailwind CSS. Runs inside client desktop and mobile web browsers.
2. **Application Tier (Backend):** Spring Boot 3.2.5 RESTful microservices running on Java 17, handling security filters, business logic, QR rendering, and WebSocket connections.
3. **Data Tier (Persistence):** MySQL 8 relational database managing 20 tables with referential integrity, supported by a server filesystem for document and QR storage.

```
+-------------------------------------------------------------------------------+
|                        PRESENTATION TIER (Web Browser)                       |
|   React 18.2 SPA + Vite 5 + Tailwind CSS + Leaflet Maps + HTML5 QR Scanner    |
|   - Public Transit Portal    - Passenger Portal    - Conductor / Admin Desks   |
+---------------------------------------+---------------------------------------+
                                        |  HTTPS / REST JSON (Bearer JWT)
                                        |  WSS / WebSocket (STOMP Protocol)
+---------------------------------------v---------------------------------------+
|                    APPLICATION TIER (Spring Boot 3.2.5)                       |
|   Java 17 LTS / Tomcat Embedded / Port 8080                                   |
|   - SecurityFilterChain (Stateless JWT + BCrypt)                              |
|   - REST Controllers (/api/v1: Auth, Transit, Passenger, Conductor, Admin)    |
|   - Core Services: FareCalculation, PassIdGenerator, Razorpay, ZXing QR       |
|   - WebSocket MessageBroker (/ws-bus-tracker -> /topic/bus-location)          |
+---------------------------------------+---------------------------------------+
                                        |  JDBC / HikariCP Connection Pool
                                        |  Local File I/O (uploads/)
+---------------------------------------v---------------------------------------+
|                       DATA TIER (Storage & Peripherals)                       |
|   - MySQL 8.0 Relational Database (smart_bus_pass - 20 InnoDB Tables)         |
|   - Server File Storage: uploads/documents/ & uploads/qrcodes/                |
|   - External Services: Razorpay Gateway API & OpenStreetMap Tile Servers      |
+-------------------------------------------------------------------------------+
```

---

### 2.6 Use Case Diagrams

#### Use Case Diagram 1: Passenger Portal
```mermaid
flowchart LR
    Passenger((Passenger))
    
    subgraph Smart Bus Pass System
        UC1[Register & Login]
        UC2[Search Routes & Stops]
        UC3[Estimate Concession Fare]
        UC4[Apply for Concession Pass]
        UC5[Upload Verification Documents]
        UC6[Pay Pass Fee via Razorpay]
        UC7[View / Print Digital QR Pass]
        UC8[Renew Bus Pass]
        UC9[Track Bus on Live Map]
        UC10[Submit Grievance / View Alerts]
    end
    
    Passenger --> UC1
    Passenger --> UC2
    Passenger --> UC3
    Passenger --> UC4
    Passenger --> UC5
    Passenger --> UC6
    Passenger --> UC7
    Passenger --> UC8
    Passenger --> UC9
    Passenger --> UC10
```

#### Use Case Diagram 2: Conductor Portal
```mermaid
flowchart LR
    Conductor((Conductor))
    
    subgraph Conductor Operations
        UC11[Conductor Login]
        UC12[View Assigned Bus & Shift]
        UC13[Scan Passenger QR Pass]
        UC14[Manual Pass ID Entry Fallback]
        UC15[Verify Trip - OUTWARD / RETURN]
        UC16[View Shift Scan Log]
        UC17[Transmit Bus GPS Telemetry]
    end
    
    Conductor --> UC11
    Conductor --> UC12
    Conductor --> UC13
    Conductor --> UC14
    Conductor --> UC15
    Conductor --> UC16
    Conductor --> UC17
```

#### Use Case Diagram 3: Transit Administrator Portal
```mermaid
flowchart LR
    Admin((Transit Admin))
    
    subgraph Administration Desk
        UC18[Administrator Login]
        UC19[View Executive Metrics & Revenue]
        UC20[Audit Uploaded Pass Documents]
        UC21[Approve / Reject Pass Applications]
        UC22[Manage Villages, Stops & Halts]
        UC23[Manage Routes & Distance Tables]
        UC24[Manage Bus Fleet & Conductor Duty]
        UC25[Review Audit Trails & Scans]
        UC26[Resolve Passenger Grievances]
    end
    
    Admin --> UC18
    Admin --> UC19
    Admin --> UC20
    Admin --> UC21
    Admin --> UC22
    Admin --> UC23
    Admin --> UC24
    Admin --> UC25
    Admin --> UC26
```

---

### 2.7 Data Flow Diagrams (DFD)

#### 2.7.1 Level 0: Context Data Flow Diagram
```mermaid
flowchart TD
    P[Passenger]
    C[Conductor]
    A[Transit Admin]
    R[Razorpay Payment Gateway]
    
    SYS((0.0<br>Smart Bus Pass &<br>Real-Time Tracking System))
    
    P -->|Registration, Application Data, Documents, Fare Inquiries, Grievance| SYS
    SYS -->|JWT Token, Fare Breakdown, Digital QR Pass, Live Map Telemetry, Receipts| P
    
    C -->|Authentication, Scanned QR Payloads, GPS Coordinates| SYS
    SYS -->|Assigned Shift Data, Verification Decision, Shift Statistics| C
    
    A -->|Master Data, Duty Rosters, Verification Approval/Rejections, Resolutions| SYS
    SYS -->|Audit Registers, Financial Aggregates, Application Lists| A
    
    SYS -->|Order Initialization, Payable Amount| R
    R -->|Payment ID, Signature, Webhook Confirmation| SYS
```

#### 2.7.2 Level 1: Decomposed Process Data Flow Diagram
```mermaid
flowchart TD
    P[Passenger]
    C[Conductor]
    A[Admin]
    R[Razorpay]
    
    P1[1.0 User Authentication]
    P2[2.0 Transit Master & Fare Engine]
    P3[3.0 Pass Application Processing]
    P4[4.0 Payment Verification]
    P5[5.0 Application Review & QR Generation]
    P6[6.0 Conductor QR Verification]
    P7[7.0 Live GPS Telemetry Engine]
    P8[8.0 Grievance & Alert Management]
    
    D1[(D1: users)]
    D2[(D2: transit_master)]
    D3[(D3: pass_applications)]
    D4[(D4: payments)]
    D5[(D5: digital_passes)]
    D6[(D6: travel_records)]
    D7[(D7: bus_locations)]
    D8[(D8: complaints_alerts)]
    
    P -->|Login Credentials| P1
    C -->|Login Credentials| P1
    A -->|Login Credentials| P1
    P1 <-->|Read / Verify Credentials| D1
    
    A -->|Manage Stops & Routes| P2
    P -->|Query Fare & Halts| P2
    P2 <-->|Read / Write Routes| D2
    
    P -->|Submit Application & Files| P3
    P3 -->|Save Application Data| D3
    
    P -->|Pay Concession Fee| P4
    P4 <-->|Exchange Order & Tokens| R
    P4 -->|Write Payment Record| D4
    P4 -->|Update Application Status| D3
    
    A -->|Review Documents & Approve| P5
    P5 <-->|Read Application Details| D3
    P5 -->|Issue Digital Pass & QR| D5
    
    C -->|Scan QR Payload & Direction| P6
    P6 <-->|Read Pass & Status| D5
    P6 <-->|Check Today's Commute Count| D6
    P6 -->|Write Travel Record & Verification Log| D6
    P6 -->|Return Verification Result| C
    
    C -->|Stream Lat/Lng Coordinates| P7
    P7 -->|Update Coordinates| D7
    P7 -->|Push Real-Time Locations| P
    
    P -->|Submit Complaint| P8
    A -->|Submit Resolution| P8
    P8 <-->|Read / Write Alerts| D8
```

#### 2.7.3 Level 2: Detailed Process Data Flow Diagrams

##### Process 3.0 & 4.0: Application Submission, Pricing & Payment Verification
```mermaid
flowchart TD
    Passenger[Passenger Client]
    R_GW[Razorpay Gateway]
    
    P31[3.1 Route & Halt Selection]
    P32[3.2 Document Validation & Upload]
    P33[3.3 Concession Calculation & Pass ID Generation]
    P41[4.1 Razorpay Order Creation]
    P42[4.2 Payment Execution & Client Response]
    P43[4.3 HMAC-SHA256 Signature Audit]
    
    D_Transit[(D2: transit_master)]
    D_Apps[(D3: pass_applications)]
    D_Seq[(D3b: pass_id_sequence)]
    D_Pay[(D4: payments)]
    
    Passenger -->|Select Halts & Category| P31
    D_Transit -->|Return Route Distances| P31
    P31 -->|Selected Segment| P32
    Passenger -->|Upload Files| P32
    P32 -->|Validated Metadata| P33
    P33 <-->|Increment Atomic Counter| D_Seq
    P33 -->|Save PENDING_PAYMENT| D_Apps
    P33 -->|Trigger Payment Flow| P41
    P41 <-->|Generate Gateway Order| R_GW
    P41 -->|Return Order ID| Passenger
    Passenger -->|Complete Payment| P42
    P42 -->|Send Payment ID & Signature| P43
    P43 -->|Verify HMAC Signature| D_Pay
    P43 -->|Update PAID_PENDING_APPROVAL| D_Apps
```

##### Process 6.0: Conductor Bus Pass Verification (IST Validation Pipeline)
```mermaid
flowchart TD
    Conductor[Conductor Mobile Terminal]
    
    P61[6.1 Capture QR Code / Enter ID]
    P62[6.2 Parse Payload & Fetch Pass]
    P63[6.3 Check Expiry & Payment Approval]
    P64[6.4 Check IST Daily Commute Allowance]
    P65[6.5 Validate Route Alignment]
    P66[6.6 Log Travel Record & Output Audio-Visual Alert]
    
    D_Pass[(D5: digital_passes)]
    D_Duty[(D2b: conductor_assignments)]
    D_Travel[(D6: travel_records)]
    D_Verif[(D6b: pass_verifications)]
    
    Conductor -->|Scan QR / Send Direction| P61
    P61 --> P62
    P62 <-->|Retrieve Pass Details| D_Pass
    P62 -->|Pass Active?| P63
    P63 -->|Payment Approved & Not Expired?| P64
    P64 <-->|Query Today's IST Commute Records| D_Travel
    P64 -->|Under 1 Outward & 1 Return?| P65
    P65 <-->|Verify Bus Duty Route| D_Duty
    P65 -->|Route Matched?| P66
    P66 -->|Save Travel Record| D_Travel
    P66 -->|Save Scan Log| D_Verif
    P66 -->|Return TRIP_ALLOWED + Audio Beep| Conductor
```

---

### 2.8 Entity Relationship Diagram (ERD)

The relational schema consists of **20 interconnected tables** managed via Spring Data JPA and MySQL 8 InnoDB engine.

```mermaid
erDiagram
    villages ||--o{ bus_stops : contains
    villages ||--o{ users : resides
    bus_stops ||--o{ route_stops : includes
    bus_stops ||--o{ bus_stop_verification_history : logs
    routes ||--o{ route_stops : defines
    routes ||--o{ buses : assigns
    routes ||--o{ pass_applications : routes
    buses ||--o| bus_locations : tracks
    buses ||--o{ conductor_assignments : schedules
    users ||--o{ conductor_assignments : duties
    users ||--o{ pass_applications : submits
    users ||--o{ digital_passes : owns
    users ||--o{ complaints : lodges
    users ||--o{ notifications : receives
    pass_types ||--o{ pass_applications : categorizes
    pass_applications ||--o{ application_documents : attaches
    pass_applications ||--o{ payments : settles
    pass_applications ||--o| digital_passes : generates
    digital_passes ||--o{ pass_verifications : audits
    digital_passes ||--o{ travel_records : authorizes

    villages {
        bigint id PK
        varchar village_name
        varchar taluka
        varchar district
        varchar pincode
        decimal latitude
        decimal longitude
    }

    bus_stops {
        bigint id PK
        varchar stop_name
        bigint village_id FK
        decimal latitude
        decimal longitude
        boolean is_major_hub
        varchar verification_status
    }

    routes {
        bigint id PK
        varchar route_code UK
        varchar route_name
        bigint source_stop_id FK
        bigint destination_stop_id FK
        decimal total_distance_km
        boolean is_active
    }

    route_stops {
        bigint id PK
        bigint route_id FK
        bigint stop_id FK
        int stop_sequence
        decimal distance_from_source_km
        decimal standard_fare
    }

    buses {
        bigint id PK
        varchar bus_number UK
        varchar bus_type
        int total_seats
        bigint current_route_id FK
        varchar status
    }

    bus_locations {
        bigint id PK
        bigint bus_id FK
        bigint conductor_id FK
        bigint route_id FK
        decimal latitude
        decimal longitude
        decimal speed_kmph
        datetime updated_at
    }

    conductor_assignments {
        bigint id PK
        bigint conductor_id FK
        bigint bus_id FK
        bigint route_id FK
        date assigned_date
        varchar shift
        varchar status
    }

    users {
        bigint id PK
        varchar full_name
        varchar email UK
        varchar phone_number UK
        varchar username UK
        varchar employee_id UK
        varchar password_hash
        varchar role
        varchar aadhar_number UK
        bigint village_id FK
    }

    pass_types {
        bigint id PK
        varchar category
        varchar duration
        decimal discount_percentage
        boolean is_active
    }

    pass_applications {
        bigint id PK
        varchar application_number UK
        varchar pass_id UK
        bigint passenger_id FK
        bigint pass_type_id FK
        bigint route_id FK
        bigint source_stop_id FK
        bigint destination_stop_id FK
        decimal calculated_fare
        varchar status
        varchar payment_status
    }

    application_documents {
        bigint id PK
        bigint application_id FK
        varchar document_type
        varchar file_path
        varchar status
    }

    payments {
        bigint id PK
        varchar transaction_reference UK
        bigint application_id FK
        decimal amount
        varchar payment_method
        varchar payment_status
        varchar gateway_order_id
        varchar gateway_payment_id
    }

    digital_passes {
        bigint id PK
        varchar pass_number UK
        bigint application_id FK
        bigint passenger_id FK
        bigint route_id FK
        date start_date
        date expiry_date
        text qr_payload_hash
        varchar qr_image_url
        varchar status
    }

    pass_verifications {
        bigint id PK
        bigint pass_id FK
        bigint conductor_id FK
        bigint bus_id FK
        varchar verification_result
        datetime scanned_at
    }

    travel_records {
        bigint id PK
        bigint pass_id FK
        bigint conductor_id FK
        bigint bus_id FK
        bigint route_id FK
        date travel_date
        datetime trip_time
        varchar trip_type
        int trip_number
        varchar scan_status
    }

    complaints {
        bigint id PK
        bigint user_id FK
        varchar category
        varchar subject
        text description
        varchar status
        text resolution_note
    }

    notifications {
        bigint id PK
        bigint user_id FK
        varchar title
        text message
        varchar type
        boolean is_read
    }
```

---

# 3. SYSTEM DESIGN

### 3.1 Database Design (Full Schema Specifications)

The MySQL database `smart_bus_pass` contains 20 relational tables:

#### Table 1: `users`
Stores system actors (Passengers, Conductors, Administrators).
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Unique internal user sequence identifier |
| `full_name` | VARCHAR(100) | NOT NULL | Official full name as printed on government identification |
| `email` | VARCHAR(100) | UNIQUE, NOT NULL | Account login and notification email address |
| `phone_number` | VARCHAR(15) | UNIQUE, NOT NULL | 10-digit Indian mobile contact number |
| `username` | VARCHAR(50) | UNIQUE | Optional unique login handle |
| `employee_id` | VARCHAR(50) | UNIQUE | Official MSRTC employee identification number (Conductors) |
| `password_hash` | VARCHAR(255) | NOT NULL | 12-round BCrypt cryptographic password digest |
| `role` | VARCHAR(20) | NOT NULL | Access authorization: `ROLE_ADMIN`, `ROLE_PASSENGER`, `ROLE_CONDUCTOR` |
| `aadhar_number` | VARCHAR(20) | UNIQUE | 12-digit Indian National Aadhaar identification string |
| `address` | TEXT | NULL | Full residential postal address |
| `village_id` | BIGINT | FOREIGN KEY (`villages.id`) | Registered village of permanent residence |
| `profile_photo_url`| VARCHAR(255) | NULL | Server relative file path to uploaded identity photo |
| `is_active` | BOOLEAN | DEFAULT TRUE | Active authorization status flag |
| `created_at` | DATETIME | NOT NULL | Initial record registration timestamp |
| `updated_at` | DATETIME | NULL | Timestamp of last user profile modification |

#### Table 2: `villages`
Master reference table of rural settlements across Tasgaon Taluka.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Unique village identifier |
| `village_name` | VARCHAR(100) | NOT NULL | Name of village (e.g., Tasgaon, Savlaj, Bastawade) |
| `taluka` | VARCHAR(50) | NOT NULL | Administrative Taluka (Default: `Tasgaon`) |
| `district` | VARCHAR(50) | NOT NULL | Administrative District (Default: `Sangli`) |
| `pincode` | VARCHAR(10) | NOT NULL | Indian Postal Index Number (e.g., `416505`) |
| `latitude` | DECIMAL(10,7) | NOT NULL | Village geographic latitude coordinate |
| `longitude` | DECIMAL(10,7) | NOT NULL | Village geographic longitude coordinate |
| `created_at` | DATETIME | NOT NULL | Creation audit timestamp |

#### Table 3: `bus_stops`
Geographic bus boarding and destination stations.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Unique bus stop record identifier |
| `stop_name` | VARCHAR(100) | NOT NULL | Physical station name (e.g., `Tasgaon ST Stand`) |
| `village_id` | BIGINT | FOREIGN KEY (`villages.id`) | Association to parent administrative village |
| `latitude` | DECIMAL(10,7) | NOT NULL | Station latitude coordinate for map marker rendering |
| `longitude` | DECIMAL(10,7) | NOT NULL | Station longitude coordinate for map marker rendering |
| `landmark` | VARCHAR(150) | NULL | Nearby geographic landmark |
| `is_major_hub` | BOOLEAN | DEFAULT FALSE | Flag indicating central bus station / transit hub |
| `verified` | BOOLEAN | NOT NULL, DEFAULT TRUE | Verification status flag |
| `verification_status`| VARCHAR(30) | NOT NULL | State: `VERIFIED`, `PENDING_VERIFICATION`, `REJECTED` |
| `verification_note` | VARCHAR(255) | NULL | Administrative field verification remarks |
| `verified_by` | VARCHAR(100) | NULL | Name or ID of inspecting official |
| `verified_at` | DATETIME | NULL | Timestamp of inspection verification |
| `rejection_reason`| VARCHAR(255) | NULL | Description if halt is decommissioned |
| `created_at` | DATETIME | NOT NULL | Creation audit timestamp |

#### Table 4: `bus_stop_verification_history`
Audit ledger of changes to bus stop validity.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | History record identifier |
| `stop_id` | BIGINT | FOREIGN KEY (`bus_stops.id`) | Target bus stop reference |
| `status` | VARCHAR(30) | NOT NULL | Historic status transition |
| `verified_by` | VARCHAR(100) | NOT NULL | Officer recording the change |
| `note` | VARCHAR(255) | NULL | Explanatory notes |
| `verified_at` | DATETIME | NOT NULL | Exact timestamp of historical event |

#### Table 5: `routes`
Bus routes across Tasgaon Taluka.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Unique route record identifier |
| `route_code` | VARCHAR(20) | UNIQUE, NOT NULL | Official transit route code (e.g., `TSG-MNR-02`) |
| `route_name` | VARCHAR(150) | NOT NULL | Descriptive name (e.g., `Tasgaon to Manerajuri`) |
| `source_stop_id` | BIGINT | FOREIGN KEY (`bus_stops.id`)| Originating terminus stop |
| `destination_stop_id`| BIGINT | FOREIGN KEY (`bus_stops.id`)| Terminating station stop |
| `total_distance_km`| DECIMAL(6,2) | NOT NULL | Complete one-way operational road distance in km |
| `approx_duration_minutes`| INT | NOT NULL | Scheduled runtime in minutes |
| `is_active` | BOOLEAN | DEFAULT TRUE | Route operational flag |
| `created_at` | DATETIME | NOT NULL | Creation audit timestamp |
| `updated_at` | DATETIME | NULL | Modification audit timestamp |

#### Table 6: `route_stops`
Intermediate halts defining ordered route trajectories.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Unique sequence entry identifier |
| `route_id` | BIGINT | FOREIGN KEY (`routes.id`) | Parent bus route reference |
| `stop_id` | BIGINT | FOREIGN KEY (`bus_stops.id`)| Station halt reference |
| `stop_sequence` | INT | NOT NULL | 1-based order index along the route direction |
| `distance_from_source_km`| DECIMAL(6,2)| NOT NULL | Cumulative distance from route origin in km |
| `standard_fare` | DECIMAL(6,2) | NOT NULL | Standard single-trip fare from origin in INR |

#### Table 7: `buses`
Inventory of MSRTC depot buses.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Unique bus unit identifier |
| `bus_number` | VARCHAR(30) | UNIQUE, NOT NULL | Vehicle registration mark (e.g., `MH-10-AZ-1002`) |
| `bus_type` | VARCHAR(30) | NOT NULL | Type: `ORDINARY`, `SEMI_LUXURY`, `STUDENT_SPECIAL`|
| `total_seats` | INT | DEFAULT 50 | Total passenger seating capacity |
| `current_route_id`| BIGINT | FOREIGN KEY (`routes.id`) | Current scheduled operating route |
| `status` | VARCHAR(30) | NOT NULL | Fleet status: `ACTIVE`, `IN_MAINTENANCE`, `OUT_OF_SERVICE`|
| `created_at` | DATETIME | NOT NULL | Creation audit timestamp |

#### Table 8: `bus_locations`
Real-time GPS coordinate telemetry.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Telemetry log identifier |
| `bus_id` | BIGINT | FOREIGN KEY (`buses.id`) | Vehicle transmitting telemetry |
| `conductor_id` | BIGINT | FOREIGN KEY (`users.id`) | Conductor transmitting location |
| `route_id` | BIGINT | FOREIGN KEY (`routes.id`) | Active route of vehicle |
| `latitude` | DECIMAL(10,7) | NOT NULL | Current GPS latitude |
| `longitude` | DECIMAL(10,7) | NOT NULL | Current GPS longitude |
| `speed_kmph` | DECIMAL(5,2) | NULL | Velocity in kilometers per hour |
| `heading` | DECIMAL(5,2) | NULL | Compass bearing in degrees ($0^\circ - 360^\circ$) |
| `accuracy` | DECIMAL(8,2) | NULL | GPS horizontal accuracy radius in meters |
| `updated_at` | DATETIME | NOT NULL | Telemetry broadcast timestamp |

#### Table 9: `conductor_assignments`
Daily conductor bus duty scheduling.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Duty roster record identifier |
| `conductor_id` | BIGINT | FOREIGN KEY (`users.id`) | Assigned MSRTC conductor |
| `bus_id` | BIGINT | FOREIGN KEY (`buses.id`) | Assigned depot vehicle |
| `route_id` | BIGINT | FOREIGN KEY (`routes.id`) | Assigned scheduled route |
| `assigned_date`| DATE | NOT NULL | Calendar date of scheduled shift |
| `shift` | VARCHAR(20) | NOT NULL | Shift: `MORNING`, `EVENING`, `FULL_DAY` |
| `status` | VARCHAR(20) | DEFAULT 'SCHEDULED' | State: `SCHEDULED`, `ACTIVE`, `COMPLETED` |
| `created_at` | DATETIME | NOT NULL | Record creation timestamp |

#### Table 10: `pass_types`
Pass categories, durations, and concession percentages.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Pass type record identifier |
| `category` | VARCHAR(30) | NOT NULL | Category: `STUDENT`, `SERVICE_PASS`, `PHYSICALLY_DISABLED`|
| `duration` | VARCHAR(30) | NOT NULL | Duration: `MONTHLY` (30 Days), `THREE_MONTHS` (90 Days)|
| `discount_percentage`| DECIMAL(5,2)| NOT NULL | Concession percentage discount ($0.00\% - 100.00\%$) |
| `description` | TEXT | NULL | Detailed qualification rules |
| `is_active` | BOOLEAN | DEFAULT TRUE | Availability status flag |
| `created_at` | DATETIME | NOT NULL | Record creation timestamp |

#### Table 11: `category_document_requirements`
Configuration of mandatory verification documents per concession category.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Requirement record identifier |
| `pass_category` | VARCHAR(30) | NOT NULL | Category: `STUDENT`, `SERVICE_PASS`, `PHYSICALLY_DISABLED`|
| `document_field`| VARCHAR(255) | NOT NULL | Name of document (e.g., `Bonafide Certificate`) |
| `mandatory` | BOOLEAN | NOT NULL, DEFAULT TRUE | Flag enforcing upload before submission |

#### Table 12: `pass_id_sequence`
Atomic yearly counter for thread-safe Pass ID generation.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `sequence_year` | INT | PRIMARY KEY | Calendar year partition (e.g., `2026`) |
| `last_sequence` | BIGINT | NOT NULL, DEFAULT 0 | Highest allocated numeric counter value for the year |

#### Table 13: `pass_applications`
Core lifecycle entity tracking commuter pass applications.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Primary record sequence key |
| `application_number`| VARCHAR(30)| UNIQUE, NOT NULL | Application code (e.g., `APP-2026-000010`) |
| `pass_id` | VARCHAR(30) | UNIQUE, NOT NULL | Pass ID (e.g., `TBP-2026-000010`) |
| `passenger_id` | BIGINT | FOREIGN KEY (`users.id`) | Applicant user reference |
| `pass_type_id` | BIGINT | FOREIGN KEY (`pass_types.id`)| Concession category type |
| `source_stop_id`| BIGINT | FOREIGN KEY (`bus_stops.id`)| Boarding station halt |
| `destination_stop_id`|BIGINT | FOREIGN KEY (`bus_stops.id`)| Destination station halt |
| `route_id` | BIGINT | FOREIGN KEY (`routes.id`) | Transit route traversal |
| `institution_name`| VARCHAR(150)| NULL | Name of school or university (Student) |
| `student_id_number`| VARCHAR(50)| NULL | College roll or enrollment number |
| `organization_name`| VARCHAR(150)| NULL | Employer organization (Service Pass) |
| `employee_id_number`| VARCHAR(50)| NULL | Official employee ID number |
| `disability_id_number`|VARCHAR(50)| NULL | Government UDID certificate number |
| `date_of_birth` | DATE | NULL | Date of birth for age verification |
| `status` | VARCHAR(30) | NOT NULL | State: `PENDING_PAYMENT`, `PAID_PENDING_APPROVAL`, `APPROVED`, `REJECTED`|
| `payment_status`| VARCHAR(20) | NOT NULL | State: `UNPAID`, `SUCCESS`, `REFUNDED` |
| `calculated_fare`| DECIMAL(8,2)| NOT NULL | Total concession fee payable in INR |
| `admin_remarks` | TEXT | NULL | Administrative remarks upon audit |
| `applied_at` | DATETIME | NOT NULL | Submission timestamp |
| `reviewed_by` | BIGINT | FOREIGN KEY (`users.id`) | Reviewing administrator |
| `reviewed_at` | DATETIME | NULL | Timestamp of review decision |

#### Table 14: `application_documents`
Digital document files uploaded by passengers.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Document record identifier |
| `application_id`| BIGINT | FOREIGN KEY (`pass_applications.id`)| Parent pass application reference |
| `document_type` | VARCHAR(30) | NOT NULL | Type: `STUDENT_ID`, `BONAFIDE`, `AADHAAR`, `PHOTO` |
| `file_path` | VARCHAR(255) | NOT NULL | Server filesystem location under `uploads/documents/` |
| `original_file_name`| VARCHAR(150)| NOT NULL | Original filename uploaded by user |
| `status` | VARCHAR(20) | NOT NULL | Verification: `PENDING`, `VERIFIED`, `REJECTED` |
| `rejection_reason`| VARCHAR(255)| NULL | Reason if rejected by administrator |
| `uploaded_at` | DATETIME | NOT NULL | Upload timestamp |

#### Table 15: `payments`
Digital payment transactions and gateway audit data.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Unique transaction row identifier |
| `transaction_reference`| VARCHAR(60)| UNIQUE, NOT NULL | Internal reference code (e.g., `TXN2026100010`) |
| `application_id`| BIGINT | FOREIGN KEY (`pass_applications.id`)| Associated pass application |
| `amount` | DECIMAL(8,2) | NOT NULL | Transacted monetary amount in INR |
| `currency` | VARCHAR(10) | DEFAULT 'INR' | Currency designation |
| `payment_gateway`| VARCHAR(50)| DEFAULT 'RAZORPAY'| Payment gateway identifier |
| `payment_mode` | VARCHAR(20) | NOT NULL | Mode: `ONLINE`, `SANDBOX_DEMO` |
| `payment_method`| VARCHAR(30) | NOT NULL | Channel: `UPI`, `DEBIT_CARD`, `CREDIT_CARD`, `NET_BANKING`|
| `payment_status`| VARCHAR(20) | NOT NULL | Settlement state: `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`|
| `gateway_order_id`| VARCHAR(100)| NULL | Razorpay server order identifier (`order_...`) |
| `gateway_payment_id`| VARCHAR(100)| NULL | Razorpay confirmed transaction key (`pay_...`) |
| `gateway_signature`| VARCHAR(255)| NULL | Cryptographic HMAC-SHA256 signature token |
| `failure_reason`| VARCHAR(255)| NULL | Error description on transaction failure |
| `payment_timestamp`| DATETIME | NOT NULL | Exact payment confirmation timestamp |
| `updated_at` | DATETIME | NULL | Timestamp of last status change |

#### Table 16: `digital_passes`
Active digital bus passes issued upon administrative approval.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Digital pass record identifier |
| `pass_number` | VARCHAR(30) | UNIQUE, NOT NULL | Pass reference number (matches `pass_id`) |
| `application_id`| BIGINT | FOREIGN KEY (`pass_applications.id`)| Associated application reference |
| `passenger_id` | BIGINT | FOREIGN KEY (`users.id`) | Passholder commuter reference |
| `route_id` | BIGINT | FOREIGN KEY (`routes.id`) | Authorized route |
| `source_stop_id`| BIGINT | FOREIGN KEY (`bus_stops.id`)| Authorized boarding station halt |
| `destination_stop_id`|BIGINT | FOREIGN KEY (`bus_stops.id`)| Authorized destination station halt |
| `start_date` | DATE | NOT NULL | Date on which pass validity begins |
| `expiry_date` | DATE | NOT NULL | Date on which pass validity terminates |
| `qr_payload_hash`| TEXT | NOT NULL | Cryptographic payload string encoded into QR code |
| `qr_image_url` | VARCHAR(255) | NOT NULL | Server path to generated QR image (`uploads/qrcodes/...`)|
| `status` | VARCHAR(20) | NOT NULL | Lifecycle state: `ACTIVE`, `EXPIRED`, `REVOKED` |
| `issued_at` | DATETIME | NOT NULL | Official pass issuance timestamp |

#### Table 17: `pass_verifications`
Historical audit trail of all conductor scan events.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Scan log sequence identifier |
| `pass_id` | BIGINT | FOREIGN KEY (`digital_passes.id`)| Scanned digital pass |
| `conductor_id` | BIGINT | FOREIGN KEY (`users.id`) | Conductor operating the scanner |
| `bus_id` | BIGINT | FOREIGN KEY (`buses.id`) | Vehicle in which scan occurred |
| `verification_result`| VARCHAR(30)| NOT NULL | Result: `TRIP_ALLOWED`, `EXPIRED`, `ALREADY_USED_TODAY`, etc.|
| `scan_latitude` | DECIMAL(10,7)| NULL | GPS latitude at time of scan |
| `scan_longitude`| DECIMAL(10,7)| NULL | GPS longitude at time of scan |
| `scanned_at` | DATETIME | NOT NULL | Timestamp of scan event |
| `remarks` | VARCHAR(255) | NULL | Additional conductor notes |

#### Table 18: `travel_records`
Authorized transit trips enforcing daily commute limits.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Travel record sequence identifier |
| `pass_id` | BIGINT | FOREIGN KEY (`digital_passes.id`)| Verified digital pass |
| `conductor_id` | BIGINT | FOREIGN KEY (`users.id`) | Verifying conductor |
| `bus_id` | BIGINT | FOREIGN KEY (`buses.id`) | Vehicle boarded |
| `route_id` | BIGINT | FOREIGN KEY (`routes.id`) | Transit route traversed |
| `travel_date` | DATE | NOT NULL | Calendar date in Indian Standard Time |
| `trip_time` | DATETIME | NOT NULL | Timestamp of boarding validation |
| `trip_type` | VARCHAR(20) | NOT NULL | Commute direction: `OUTWARD`, `RETURN` |
| `trip_number` | INT | NOT NULL | Direction sequence: `1` (Outward), `2` (Return) |
| `scan_status` | VARCHAR(30) | NOT NULL | Status: `TRIP_ALLOWED` |
| `remarks` | VARCHAR(255) | NULL | Trip observation notes |

#### Table 19: `complaints`
Commuter grievances and administrative resolutions.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Complaint sequence identifier |
| `user_id` | BIGINT | FOREIGN KEY (`users.id`) | Filing commuter reference |
| `category` | VARCHAR(50) | NOT NULL | Area: `BUS_SERVICE`, `PASS_ISSUE`, `CONDUCTOR`, `PAYMENT`|
| `subject` | VARCHAR(150) | NOT NULL | Summary topic |
| `description` | TEXT | NOT NULL | Detailed grievance explanation |
| `status` | VARCHAR(30) | NOT NULL | State: `OPEN`, `INVESTIGATING`, `RESOLVED` |
| `resolution_note`| TEXT | NULL | Administrative resolution remarks |
| `created_at` | DATETIME | NOT NULL | Timestamp of submission |
| `resolved_at` | DATETIME | NULL | Timestamp of administrative resolution |

#### Table 20: `notifications`
Targeted alerts and pass status updates.
| Column Name | Data Type | Constraint | Description |
| :--- | :--- | :--- | :--- |
| `id` | BIGINT | PRIMARY KEY, AUTO_INCREMENT | Notification sequence identifier |
| `user_id` | BIGINT | FOREIGN KEY (`users.id`) | Target recipient user reference |
| `title` | VARCHAR(150) | NOT NULL | Subject header |
| `message` | TEXT | NOT NULL | Detailed message body |
| `type` | VARCHAR(20) | NOT NULL | Alert styling: `INFO`, `SUCCESS`, `WARNING` |
| `is_read` | BOOLEAN | DEFAULT FALSE | User read acknowledgement flag |
| `created_at` | DATETIME | NOT NULL | Broadcast generation timestamp |

---

### 3.2 Input Design & Interface Workflows

1. **Passenger Registration Screen (`/register`):**
   - **Form Inputs:** Full Name, Email, 10-Digit Mobile Number, Permanent Village Dropdown, Residential Address, Aadhaar Number, and Password confirmation.
   - **Validation:** Live regex checking for mobile numbers (`^[6-9]\d{9}$`) and email formatting. Pre-checks for duplicate accounts via API.

2. **Pass Application & Document Upload Screen (`/passenger/apply`):**
   - **Step 1: Category & Duration Selection:** Concession category cards (Student, Service Pass, Divyangjan) and duration options (30-Day Monthly vs. 90-Day Quarterly).
   - **Step 2: Route & Halt Selection:** Dynamic route selection with automatic populating of ordered boarding and destination halts.
   - **Step 3: Automated Pricing Card:** Live display of calculated route distance, standard stage fare, discount percentage, and net payable fee.
   - **Step 4: Category Credential Inputs & File Uploads:** Upload targets for required documents (Student ID, Bonafide, Employer Certificate, UDID). Enforces file limits ($\le 10\text{ MB}$, PDF/PNG/JPG).

3. **Payment Checkout Interface (`/passenger/payment/:id`):**
   - Displays Pass ID, applicant details, route segments, and payable fee.
   - Channel selector supporting UPI (VPA address verification), Debit Card, Credit Card, Net Banking, and instant local demo sandbox simulation.

4. **Conductor Mobile Scanner Screen (`/conductor/scan-qr`):**
   - Real-time video viewfinder leveraging `html5-qrcode` to access device rear camera.
   - Direction toggle button (`OUTWARD` vs. `RETURN`).
   - Manual alphanumeric keyboard entry fallback for manual Pass ID input.

5. **Admin Master Data & Verification Desks (`/admin`):**
   - Review desk displaying uploaded commuter documents with zoom inspection and 1-click Approve/Reject controls.
   - Interactive management forms for stops, routes, and conductor shift duty scheduling.

---

### 3.3 Output Design & Reporting Screens

1. **Digital Bus Pass Card (`/passenger/passes`):**
   - Standard card layout featuring official MSRTC branding, passholder photograph, Pass ID (`TBP-2026-000010`), authorized boarding/destination stops, category badge, validity range, and centered 350x350 cryptographic QR code.
   - Supports 1-click browser printing via a specialized CSS `@media print` stylesheet.

2. **Conductor Verification Banner:**
   - **Trip Allowed:** High-visibility green banner displaying commuter name, route, valid direction, and remaining days of validity. Accompanied by an 800Hz-1000Hz ascending audio chime.
   - **Trip Rejected:** High-visibility red banner displaying specific rejection reasons (`EXPIRED`, `ALREADY_USED_TODAY`, `DIRECTION_ALREADY_SCANNED`, `ROUTE_MISMATCH`). Accompanied by a 220Hz low descending audio tone.

3. **Live Bus Tracking Map (`/track`):**
   - Full-width Leaflet OpenStreetMap displaying route polylines, sequenced station stops, and real-time pulsing bus markers updated via WebSocket.

4. **Administrative Audit Dashboards (`/admin/dashboard`):**
   - Metric cards showing registered commuters, active passes, daily revenue, active fleet, and open grievances, alongside tabular audit registers.

---

### 3.4 UML Diagrams (Class, Sequence, Activity)

#### 3.4.1 UML Class Diagrams

##### Class Diagram 1: User Authentication & Concession Application
```mermaid
classDiagram
    class User {
        -Long id
        -String fullName
        -String email
        -String phoneNumber
        -String passwordHash
        -Role role
        -Village village
        +register()
        +login()
    }

    class PassType {
        -Long id
        -PassCategory category
        -PassDuration duration
        -BigDecimal discountPercentage
        -Boolean isActive
    }

    class PassApplication {
        -Long id
        -String applicationNumber
        -String passId
        -User passenger
        -PassType passType
        -Route route
        -BusStop sourceStop
        -BusStop destinationStop
        -BigDecimal calculatedFare
        -ApplicationStatus status
        -PaymentStatus paymentStatus
        +submit()
        +review()
    }

    class ApplicationDocument {
        -Long id
        -PassApplication application
        -DocumentType documentType
        -String filePath
        -DocumentVerificationStatus status
        +verify()
        +reject()
    }

    class Payment {
        -Long id
        -String transactionReference
        -PassApplication application
        -BigDecimal amount
        -PaymentMethod paymentMethod
        -PaymentStatus paymentStatus
        -String gatewayOrderId
        -String gatewayPaymentId
        +initiate()
        +verifySignature()
    }

    User "1" <-- "N" PassApplication : submits
    PassType "1" <-- "N" PassApplication : defines
    PassApplication "1" --> "N" ApplicationDocument : attaches
    PassApplication "1" --> "N" Payment : settles
```

##### Class Diagram 2: Digital Pass, Verification & Commute Limits
```mermaid
classDiagram
    class DigitalPass {
        -Long id
        -String passNumber
        -PassApplication application
        -User passenger
        -Route route
        -BusStop sourceStop
        -BusStop destinationStop
        -LocalDate startDate
        -LocalDate expiryDate
        -String qrPayloadHash
        -String qrImageUrl
        -PassStatus status
        +isValidOn(LocalDate date) Boolean
    }

    class TravelRecord {
        -Long id
        -DigitalPass pass
        -User conductor
        -Bus bus
        -Route route
        -LocalDate travelDate
        -LocalDateTime tripTime
        -TripType tripType
        -Integer tripNumber
        -VerificationResult scanStatus
    }

    class PassVerification {
        -Long id
        -DigitalPass pass
        -User conductor
        -Bus bus
        -VerificationResult verificationResult
        -BigDecimal scanLatitude
        -BigDecimal scanLongitude
        -LocalDateTime scannedAt
        -String remarks
    }

    DigitalPass "1" <-- "N" TravelRecord : tracks
    DigitalPass "1" <-- "N" PassVerification : logs
```

---

#### 3.4.2 UML Sequence Diagrams

##### Sequence Diagram 1: Pass Application, Payment & Administrative Approval
```mermaid
sequenceDiagram
    autonumber
    actor P as Passenger
    participant UI as React Client
    participant API as Spring Boot API
    participant DB as MySQL Database
    participant GW as Razorpay Gateway
    actor A as Administrator

    P->>UI: Select Route, Halts, Category & Upload Documents
    UI->>API: POST /api/v1/passenger/apply (Multipart Form)
    API->>API: Calculate Distance Fare & Concession
    API->>DB: Lock pass_id_sequence & Save PassApplication (PENDING_PAYMENT)
    DB-->>API: Application Stored with Pass ID
    API-->>UI: Return Application Details & Fee

    UI->>API: POST /api/v1/passenger/payments/initiate
    API->>GW: Create Payment Order (Amount, Currency)
    GW-->>API: Return Order ID (order_...)
    API-->>UI: Deliver Order Details to Razorpay Checkout Modal
    UI->>GW: Passenger Submits Card/UPI Payment
    GW-->>UI: Return Payment ID (pay_...) & Cryptographic Signature
    UI->>API: POST /api/v1/passenger/payments/verify
    API->>API: Compute HMAC-SHA256 & Audit Signature
    API->>DB: Save Payment (SUCCESS) & Update Application (PAID_PENDING_APPROVAL)
    API-->>UI: Return Verified Digital Receipt

    A->>API: GET /api/v1/admin/applications/pending
    API-->>A: List Applications & Document URLs
    A->>API: PUT /api/v1/admin/applications/{id}/approve
    API->>API: Generate Cryptographic Payload & ZXing 350x350 QR Code
    API->>DB: Insert digital_passes (ACTIVE) & Update application (APPROVED)
    API->>DB: Insert System Notification
    API-->>A: Approval Acknowledged
    UI->>API: GET /api/v1/passenger/passes
    API-->>UI: Return Active Digital Pass & QR Image
```

##### Sequence Diagram 2: Conductor Verification & Directional Validation
```mermaid
sequenceDiagram
    autonumber
    actor C as Conductor
    participant Terminal as Mobile Web App
    participant API as Spring Boot API
    participant DB as MySQL Database

    C->>Terminal: Open Scanner, Select Direction (OUTWARD) & Scan QR
    Terminal->>API: POST /api/v1/conductor/verify {qrPayload, requestedTripType: OUTWARD}
    API->>DB: Query digital_passes WHERE pass_number = payload.passNumber
    DB-->>API: Return DigitalPass Record
    
    API->>API: Verify Status == ACTIVE
    API->>API: Verify todayIst <= expiryDate && todayIst >= startDate
    API->>DB: Query travel_records WHERE pass_id = pass.id AND travel_date = todayIst
    DB-->>API: Return Today's Commute Records
    
    alt Direction Already Traversed Today
        API->>DB: Insert pass_verifications (DIRECTION_ALREADY_SCANNED)
        API-->>Terminal: Return DIRECTION_ALREADY_SCANNED (Amber Warning)
    else Both Directions Already Completed Today
        API->>DB: Insert pass_verifications (ALREADY_USED_TODAY)
        API-->>Terminal: Return ALREADY_USED_TODAY (Red Warning)
    else Conductor Route Mismatches Authorized Route
        API->>DB: Insert pass_verifications (ROUTE_MISMATCH)
        API-->>Terminal: Return ROUTE_MISMATCH (Red Warning)
    else Commute Authorized
        API->>DB: Insert travel_records (trip_type: OUTWARD, trip_number: 1, status: TRIP_ALLOWED)
        API->>DB: Insert pass_verifications (verification_result: TRIP_ALLOWED)
        API-->>Terminal: Return TRIP_ALLOWED (Green Banner, Remaining Days: 28)
        Terminal->>C: Emit 800Hz Ascending Chime & Render Green Details
    end
```

---

#### 3.4.3 UML Activity Diagrams

##### Activity Diagram 1: Commuter Application & Issuance Lifecycle
```mermaid
flowchart TD
    Start([Start]) --> Register[Passenger Registers / Logs In]
    Register --> PickRoute[Select Route, Boarding & Destination Halts]
    PickRoute --> PickCategory[Select Concession Category & Duration]
    PickCategory --> CalcPreview[System Computes Distance & Concession Fare]
    CalcPreview --> UploadDocs[Fill Details & Upload Category Proof Files]
    UploadDocs --> ValidateFiles{Valid Format & Size <= 10MB?}
    ValidateFiles -- No --> ShowUploadErr[Display Upload Validation Error]
    ShowUploadErr --> UploadDocs
    ValidateFiles -- Yes --> SaveApp[Assign Pass ID & Save Application: PENDING_PAYMENT]
    SaveApp --> PayCheckout[Open Razorpay Checkout & Process Payment]
    PayCheckout --> SignatureCheck{HMAC-SHA256 Signature Valid?}
    SignatureCheck -- No --> MarkPayFailed[Mark Payment FAILED & Prompt Retry]
    MarkPayFailed --> PayCheckout
    SignatureCheck -- Yes --> MarkPaid[Mark Payment SUCCESS & Application: PAID_PENDING_APPROVAL]
    MarkPaid --> AdminAudit[Depot Admin Audits Uploaded Proofs]
    AdminAudit --> AdminDecision{Admin Approves?}
    AdminDecision -- No --> RejectApp[Mark Application REJECTED, Save Remarks & Notify]
    RejectApp --> EndNode([End])
    AdminDecision -- Yes --> GenQR[ZXing Builds Signed 350x350 QR Code]
    GenQR --> IssuePass[Create digital_passes Record: ACTIVE]
    IssuePass --> NotifyUser[Dispatch Approval Notification]
    NotifyUser --> EndNode
```

##### Activity Diagram 2: Conductor Verification Decision Logic
```mermaid
flowchart TD
    Start([Conductor Scans Pass]) --> FetchRecord[Fetch Pass Record by Pass ID]
    FetchRecord --> CheckExists{Pass Exists & ACTIVE?}
    CheckExists -- No --> ErrInvalid[Emit Low Tone: INVALID_PASS]
    CheckExists -- Yes --> CheckDates{Current Date <= Expiry & >= Start?}
    CheckDates -- No --> ErrExpired[Emit Low Tone: EXPIRED]
    CheckDates -- Yes --> CheckPay{Payment Settled as SUCCESS?}
    CheckPay -- No --> ErrPay[Emit Low Tone: PAYMENT_APPROVAL_ISSUE]
    CheckPay -- Yes --> CheckDailyTrips{Total Trips Today < 2?}
    CheckDailyTrips -- No --> ErrMaxTrips[Emit Low Tone: ALREADY_USED_TODAY]
    CheckDailyTrips -- Yes --> CheckDirection{Scanned Direction Already Completed Today?}
    CheckDirection -- Yes --> ErrDirUsed[Emit Warning Tone: DIRECTION_ALREADY_SCANNED]
    CheckDirection -- No --> CheckRoute{Pass Route Matches Bus Assignment?}
    CheckRoute -- No --> ErrRoute[Emit Low Tone: ROUTE_MISMATCH]
    CheckRoute -- Yes --> RecordTrip[Save travel_records: OUTWARD/RETURN]
    RecordTrip --> LogScan[Save pass_verifications: TRIP_ALLOWED]
    LogScan --> Success[Emit Ascending Chime: GREEN TRIP_ALLOWED]
    
    ErrInvalid --> EndNode([End])
    ErrExpired --> EndNode
    ErrPay --> EndNode
    ErrMaxTrips --> EndNode
    ErrDirUsed --> EndNode
    ErrRoute --> EndNode
    Success --> EndNode
```

---

# 4. SYSTEM IMPLEMENTATION

### 4.1 Technologies Used & System Architecture

```
+-----------------------------------------------------------------------------------+
|                         CLIENT PRESENTATION LAYER (SPA)                           |
|  - React 18.2 / Vite 5.1 / Tailwind CSS 3.4 / React Router 6                     |
|  - Leaflet 1.9 & React-Leaflet (OpenStreetMap GeoJSON Visualizer)                 |
|  - HTML5-QRCode (WebRTC MediaStream Mobile Camera Engine)                         |
|  - Web Audio API (Dynamic Ascending/Descending Auditory Feedback Chimes)          |
|  - Axios HTTP Interceptors (JWT Bearer Token Injection & Expiry Handling)         |
+------------------------------------------+----------------------------------------+
                                           | HTTP/1.1 & WSS (JSON Over TLS)
+------------------------------------------v----------------------------------------+
|                        APPLICATION LAYER (SPRING BOOT 3.2.5)                      |
|  - Spring Web MVC: REST Controllers (/api/v1/auth, /transit, /passenger, /admin)  |
|  - Spring Security 6: Stateless Session, BCrypt Password Encoder (12 Rounds)      |
|  - JJWT (io.jsonwebtoken 0.12.5): Cryptographic Token Issuance & Parsing          |
|  - Google ZXing 3.5.3: ByteMatrix QR Code Image Rendering Engine                  |
|  - Razorpay Java SDK 1.4.6: Secure Webhook & Signature HMAC-SHA256 Validator      |
|  - Spring WebSocket & STOMP Broker: Low-Latency Bus Location Telemetry            |
+------------------------------------------+----------------------------------------+
                                           | Hibernate 6 / HikariCP Pool
+------------------------------------------v----------------------------------------+
|                            DATA STORAGE LAYER                                     |
|  - MySQL 8.0 Relational DBMS (smart_bus_pass - 20 InnoDB Tables)                  |
|  - Disk Storage Subsystem: uploads/documents/ & uploads/qrcodes/                  |
+-----------------------------------------------------------------------------------+
```

### 4.2 Module Descriptions
1. **User & Authentication Module:** Manages accounts, BCrypt password hashing, role enforcement, and stateless JWT token issuance.
2. **Transit Master Data Module:** Handles geographic entities (villages, bus stops with GPS, routes, sequenced halts) and fare tables.
3. **Pass Application Module:** Accepts multi-part submissions, validates mandatory category proofs, and assigns unique Pass IDs.
4. **Payment Processing Module:** Integrates Razorpay orders, verifies HMAC-SHA256 signatures, and tracks transaction statuses.
5. **Pass Issuance & QR Engine Module:** Renders 350x350 QR code images with embedded cryptographic payload hashes.
6. **Conductor Verification Terminal Module:** Performs sub-second pass validation, checks calendar-day trip limits, and records scan logs.
7. **Real-Time GPS Tracking & Grievance Module:** Broadcasts bus location telemetry over WebSockets and tracks passenger grievance tickets.

---

### 4.3 Core Algorithms & Mathematical Formulations

#### 1. Distance-Based Stage-Fare Calculation Algorithm
Calculates the subscription fee based on road distance, commuter trip count, and concession percentage:

$$\text{Distance Cost} = \text{Segment Distance (km)} \times \text{Rate per km (Rs. 1.50)}$$

$$\text{Single Journey Fare} = \max(\text{Distance Cost}, \text{Minimum Fare (Rs. 10.00)})$$

$$\text{Single Base} = \lceil \text{Single Journey Fare} \rceil$$

$$\text{Total Scheduled Trips} = \text{Working Days (25 for Monthly, 75 for Quarterly)} \times 2$$

$$\text{Gross Fare} = \text{Single Base} \times \text{Total Scheduled Trips}$$

$$\text{Concession Deduction} = \text{Gross Fare} \times \left(\frac{\text{Discount Percentage}}{100}\right)$$

$$\text{Net Payable Pass Fee} = \text{Gross Fare} - \text{Concession Deduction}$$

#### 2. Unique Pass ID Generation Algorithm
Employs pessimistic database locking (`SELECT ... FOR UPDATE`) to guarantee unique sequential identifiers:
1. Extract current calendar year: $\text{Year} = \text{Year}(\text{now}_{\text{IST}})$.
2. Lock row in `pass_id_sequence` for target year.
3. Increment counter: $\text{Sequence} = \text{Sequence} + 1$.
4. Format Pass ID: $\text{Pass ID} = \text{"TBP-" } + \text{Year} + \text{"-" } + \text{LPAD}(\text{Sequence}, 6, \text{"0"})$.

#### 3. Razorpay Cryptographic Signature Verification
Validates that incoming payment callbacks were signed by the authorized gateway secret:

$$\text{Expected Signature} = \text{HMAC-SHA256}\Big(\text{Order ID} + \text{"|" } + \text{Payment ID}, \text{ Razorpay Secret Key}\Big)$$

$$\text{IsValid} = \text{MessageDigest.isEqual}(\text{Expected Signature}, \text{Provided Signature})$$

#### 4. Conductor Commute Authorization Algorithm
1. Parse QR payload string: $\text{TSG}\#\text{PassNumber}\#\text{UID}\#\text{Route}\#\text{Source}\#\text{Dest}\#\text{Expiry}\#\text{Hash}$.
2. Query `digital_passes` by `pass_number`.
3. Check `status == ACTIVE`. If false, return `INVALID_PASS`.
4. Check $\text{Date}_{\text{IST}} \le \text{expiry\_date}$. If false, return `EXPIRED`.
5. Check associated payment `payment_status == SUCCESS`. If false, return `PAYMENT_APPROVAL_ISSUE`.
6. Query `travel_records` for matching pass on $\text{Date}_{\text{IST}}$.
   - If count $\ge 2$, return `ALREADY_USED_TODAY`.
   - If existing record matches requested direction, return `DIRECTION_ALREADY_SCANNED`.
7. Verify bus route matches authorized pass route. If false, return `ROUTE_MISMATCH`.
8. Insert new `travel_records` entry, log verification, and return `TRIP_ALLOWED`.

---

### 4.4 Production Code Snippets

#### 1. Distance-Based Concession Calculation (`FareCalculationService.java`)
```java
// Calculate Single-Journey Base Fare
BigDecimal distanceCost = segmentDistance.multiply(ratePerKm);
BigDecimal singleBase = distanceCost.compareTo(minimumFare) < 0 ? minimumFare : distanceCost;

// Apply Ceiling Rounding
BigDecimal singleJourneyFare;
if ("CEILING".equalsIgnoreCase(singleJourneyRounding)) {
    singleJourneyFare = singleBase.setScale(0, RoundingMode.CEILING).setScale(2, RoundingMode.HALF_UP);
} else {
    singleJourneyFare = singleBase.setScale(2, RoundingMode.HALF_UP);
}

// Determine Commuter Trips Based on Duration
int workingDays = switch (passType.getDuration()) {
    case MONTHLY -> 25;
    case THREE_MONTHS, QUARTERLY -> 75;
    case ACADEMIC_YEAR -> 200;
};
int totalTrips = workingDays * 2; // 2 trips per day (to & fro)

BigDecimal grossFare = singleJourneyFare.multiply(BigDecimal.valueOf(totalTrips)).setScale(2, RoundingMode.HALF_UP);
BigDecimal discountPct = passType.getDiscountPercentage();
BigDecimal discountMultiplier = discountPct.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
BigDecimal discountAmount = grossFare.multiply(discountMultiplier).setScale(2, RoundingMode.HALF_UP);
BigDecimal calculatedFare = grossFare.subtract(discountAmount).setScale(2, RoundingMode.HALF_UP);
```

#### 2. Concurrency-Safe Pass ID Generator (`PassIdGeneratorService.java`)
```java
@Transactional(propagation = Propagation.REQUIRES_NEW)
public synchronized String generateNextPassIdForYear(int year) {
    PassIdSequence sequence = sequenceRepository.findBySequenceYearForUpdate(year)
            .orElseGet(() -> {
                PassIdSequence newSeq = PassIdSequence.builder()
                        .sequenceYear(year)
                        .lastSequence(0L)
                        .build();
                return sequenceRepository.saveAndFlush(newSeq);
            });

    long nextSequence = sequence.getLastSequence();
    String passId;
    do {
        nextSequence++;
        passId = String.format("TBP-%d-%06d", year, nextSequence);
    } while (applicationRepository.existsByPassId(passId));

    sequence.setLastSequence(nextSequence);
    sequenceRepository.saveAndFlush(sequence);
    return passId;
}
```

#### 3. Cryptographic Signature Audit (`RazorpayGatewayService.java`)
```java
public boolean verifyPaymentSignature(String orderId, String paymentId, String providedSignature) {
    try {
        String payload = orderId + "|" + paymentId;
        String expectedSignature = calculateHmacSha256(payload, razorpayKeySecret);
        return MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                providedSignature.trim().getBytes(StandardCharsets.UTF_8)
        );
    } catch (Exception e) {
        log.error("Error verifying signature: {}", e.getMessage());
        return false;
    }
}
```

---

### 4.5 Testing Methods & Functional Test Cases

#### Backend Test Suite Execution Summary
The backend includes 41 automated tests verifying business logic:
- `FareCalculationServiceTest`: Verifies distance pricing, concession calculations, and trip multipliers.
- `PassIdGeneratorServiceTest`: Verifies sequence formatting and concurrency safety.
- `RazorpayGatewayServiceTest`: Verifies signature creation and validation logic.
- `ConductorControllerTest`: Verifies IST calendar-date commute limits and rejection rules.
- `TrackingServiceTest`: Verifies GPS telemetry broadcasts.

#### Functional Black-Box Test Cases
| Case ID | Scenario | Input Data | Expected Output | Status |
| :---: | :--- | :--- | :--- | :---: |
| **TC-01** | Commuter Registration | Unique email & valid phone | Account created; JWT issued upon login | **PASSED** |
| **TC-02** | Duplicate Registration | Existing phone number | HTTP 400 Bad Request with error message | **PASSED** |
| **TC-03** | Fare Calculation | Route `TSG-MNR-02`, Student, Monthly | Distance $14.2\text{ km}$, Fare $\text{Rs. } 366.63$ | **PASSED** |
| **TC-04** | Reversed Halts | Destination precedes boarding halt | Sequence validation error displayed | **PASSED** |
| **TC-05** | Oversized File Upload | Upload 12 MB document file | Rejected with $\le 10\text{ MB}$ error message | **PASSED** |
| **TC-06** | Payment Verification | Valid Razorpay HMAC signature | Status updated to `PAID_PENDING_APPROVAL` | **PASSED** |
| **TC-07** | Admin Approval | Admin clicks Approve with remarks | Digital pass issued with active QR code | **PASSED** |
| **TC-08** | Initial Daily Commute | Valid active pass, `OUTWARD` | Green banner: `TRIP_ALLOWED` | **PASSED** |
| **TC-09** | Same-Direction Scan | Same pass, `OUTWARD` again | Amber banner: `DIRECTION_ALREADY_SCANNED` | **PASSED** |
| **TC-10** | Exceeded Commute Limit | 3rd scan on same calendar date | Red banner: `ALREADY_USED_TODAY` | **PASSED** |
| **TC-11** | Expired Pass Scan | Pass past validity date | Red banner: `EXPIRED` | **PASSED** |
| **TC-12** | Route Mismatch Scan | Pass route differs from bus route | Red banner: `ROUTE_MISMATCH` | **PASSED** |

---

# 5. SYSTEM REPORTS (WITH VALID DATES)

Data generated across the operational reporting window **01-10-2026 to 31-10-2026** (Generated on **01-11-2026**):

### 5.1 Real Database Operational Reports

#### Report 1: Executive Dashboard Summary Report
*Generated on: 01-11-2026 | Period: 01-10-2026 to 31-10-2026*
| Operational Metric Parameter | Recorded Quantity |
| :--- | :---: |
| Total Registered Passengers | 18 |
| Active MSRTC Conductors | 4 |
| Operational Fleet / Active Routes | 3 / 3 |
| Pass Applications Received | 30 |
| Applications Approved & Passes Issued | 20 |
| Paid Applications Awaiting Document Review | 4 |
| Applications Rejected (Refunded) | 3 |
| Applications Pending Fee Payment | 3 |
| Total Verified Commuter Trips Recorded | 483 |
| Total Concession Revenue Collected | Rs. 12,357.89 |
| Passenger Grievances Resolved / Under Review | 3 / 3 |

#### Report 2: Category-Wise & Duration-Wise Concession Report
*Generated on: 01-11-2026*
| Pass Category | Selected Duration | Concession % | Applications | Approved | Revenue Collected |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Student** | Monthly (30 Days) | 66.67% | 13 | 10 | Rs. 4,132.89 |
| **Student** | Three Months (90 Days) | 70.00% | 7 | 6 | Rs. 5,265.00 |
| **Service Pass** | Monthly (30 Days) | 25.00% | 5 | 0 | Rs. 675.00 |
| **Service Pass** | Three Months (90 Days) | 30.00% | 2 | 1 | Rs. 1,365.00 |
| **Physically Disabled** | Monthly (30 Days) | 75.00% | 2 | 2 | Rs. 350.00 |
| **Physically Disabled** | Three Months (90 Days) | 80.00% | 1 | 1 | Rs. 570.00 |

#### Report 3: Route-Wise Passenger Traffic & Revenue Report
*Generated on: 01-11-2026 | Period: 01-10-2026 to 31-10-2026*
| Route Code | Route Description | Distance (km) | Passes Issued | Trips Verified | Revenue Collected |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **SVL-TSG-01** | Savlaj to Tasgaon Central Depot | 18.5 km | 7 | 107 | Rs. 3,916.49 |
| **TSG-MNR-02** | Tasgaon Depot to Manerajuri | 14.2 km | 9 | 236 | Rs. 6,566.52 |
| **TSG-VSP-03** | Tasgaon Depot to Visapur Phata | 12.0 km | 4 | 140 | Rs. 1,874.88 |

#### Report 4: Payment Gateway Settlement Report
*Generated on: 01-11-2026 | Period: 01-10-2026 to 31-10-2026*
| Payment Channel | Completed Transactions | Total Settled Amount |
| :--- | :---: | :---: |
| **Unified Payments Interface (UPI)** | 12 | Rs. 4,376.42 |
| **Debit Card (Visa/Mastercard/RuPay)** | 5 | Rs. 2,608.22 |
| **Credit Card** | 2 | Rs. 1,141.62 |
| **Internet Banking** | 5 | Rs. 4,231.63 |
| **Consolidated Revenue Total** | **24** | **Rs. 12,357.89** |

#### Report 5: Passes Expiring Within 7 Days
*Generated on: 01-11-2026*
| Pass ID | Passenger Name | Authorized Route | Expiration Date | Days Remaining |
| :--- | :--- | :--- | :---: | :---: |
| `TBP-2026-000001` | Omkar Patil | `TSG-MNR-02` | 01-11-2026 | 0 (Expires Today) |
| `TBP-2026-000002` | Sakshi Jadhav | `TSG-VSP-03` | 02-11-2026 | 1 Day |
| `TBP-2026-000004` | Pooja Kulkarni | `TSG-VSP-03` | 04-11-2026 | 3 Days |
| `TBP-2026-000005` | Aditya More | `TSG-MNR-02` | 05-11-2026 | 4 Days |
| `TBP-2026-000006` | Sneha Pawar | `SVL-TSG-01` | 06-11-2026 | 5 Days |
| `TBP-2026-000007` | Akash Deshmukh | `TSG-VSP-03` | 07-11-2026 | 6 Days |
| `TBP-2026-000008` | Rutuja Kadam | `TSG-VSP-03` | 08-11-2026 | 7 Days |

#### Report 6: Daily Verification & Conductor Activity Report
*Generated on: 01-11-2026 | Period: 26-10-2026 to 31-10-2026*
| Date | Outward Trips | Return Trips | Total Trips Allowed | Duplicate / Re-scans | Expired Rejections |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **26-10-2026 (Mon)** | 18 | 16 | 34 | 2 | 0 |
| **27-10-2026 (Tue)** | 13 | 10 | 23 | 1 | 0 |
| **28-10-2026 (Wed)** | 16 | 13 | 29 | 0 | 0 |
| **29-10-2026 (Thu)** | 16 | 14 | 30 | 1 | 0 |
| **30-10-2026 (Fri)** | 18 | 12 | 30 | 0 | 0 |
| **31-10-2026 (Sat)** | 19 | 16 | 35 | 0 | 0 |

---

### 5.2 Detailed Comparison: Existing vs. Proposed System
| Operational Feature | Legacy Paper System | Proposed Smart Bus Pass System |
| :--- | :--- | :--- |
| **Application Submission** | Physical queue at Tasgaon depot counter | Online self-service portal accessible from any phone |
| **Document Verification** | Physical photocopies handled by clerks | Digital file audit with zoom inspection |
| **Fare Determination** | Manual lookup from paper stage charts | Automated calculation based on road distance |
| **Fee Payment Method** | Cash only at the depot window | Razorpay (UPI, Debit/Credit Card, Net Banking) |
| **Pass Media** | Laminated cardboard card | Digital pass with signed 2D QR code |
| **On-Bus Verification** | Visual inspection by conductor | Sub-second camera QR scan with audio tones |
| **Daily Trip Limits** | Not enforceable on paper cards | Strictly restricted to 1 Outward & 1 Return trip per day |
| **Fleet Tracking** | No location visibility for commuters | Real-time GPS bus location on OpenStreetMap |
| **Grievance Redressal** | Verbal complaints with no tracking | Online ticketing with status and resolution notes |
| **Audit Trails** | Handwritten logbooks prone to loss | Relational MySQL database with exportable reports |

---

# 6. CONCLUSION & FUTURE SCOPE

### 6.1 Conclusion
The **Smart Bus Pass Management & Real-Time Bus Tracking System** successfully modernizes rural transit concessions across Tasgaon Taluka. By eliminating physical queues at the Tasgaon depot counter, automating distance-based concession calculations, enforcing daily commute limits through cryptographic QR validation, and providing real-time bus location tracking, the system delivers an efficient, paperless experience for commuters, conductors, and depot administrative personnel.

### 6.2 Current Limitations
1. **Network Connectivity Dependency:** Requires active internet connectivity for real-time conductor QR verification.
2. **Payment Gateway Scope:** Integrated with Razorpay test keys; automated gateway refunds for rejected applications are not yet supported.
3. **Regional Geographic Boundary:** Master data is currently configured for rural routes and halts within Tasgaon Taluka.
4. **GPS Hardware Dependency:** Bus location tracking relies on conductor mobile phone telemetry rather than vehicle-mounted GPS units.

### 6.3 Future Enhancements & Expansion Roadmap
1. **Offline Conductor Scanning:** Integration of cryptographic offline validation with local SQLite/IndexedDB caching.
2. **Automated Messaging Alerts:** Direct notification delivery via WhatsApp Business API and SMS gateways for approval and expiry notices.
3. **Predictive ETA Estimation:** Machine learning models to calculate estimated bus arrival times based on traffic and halt patterns.
4. **Localization:** Marathi (Devanagari) language support for rural usability.
5. **District-Wide Expansion:** Scaling master data across Miraj, Walwa, Kavathe Mahankal, and Sangli depots.

---

# 7. REFERENCES

### 7.1 Textbooks & Reference Literature
1. Walls, Craig. *Spring in Action*, 6th Edition, Manning Publications, 2022.
2. Pressman, Roger S., and Bruce R. Maxim. *Software Engineering: A Practitioner's Approach*, 8th Edition, McGraw-Hill, 2020.
3. Elmasri, Ramez, and Shamkant B. Navathe. *Fundamentals of Database Systems*, 7th Edition, Pearson Education, 2017.
4. Banks, Alex, and Eve Porcello. *Learning React: Modern Patterns for Developing React Applications*, 2nd Edition, O'Reilly Media, 2020.

### 7.2 Official Standards & Online Documentation
1. Spring Boot Documentation: https://spring.io/projects/spring-boot
2. Spring Security Framework Reference: https://docs.spring.io/spring-security/reference/
3. MySQL 8.0 Reference Manual: https://dev.mysql.com/doc/refman/8.0/en/
4. React 18 Official Documentation: https://react.dev/
5. Leaflet Interactive Maps: https://leafletjs.com/
6. Razorpay API Documentation: https://razorpay.com/docs/
7. Google ZXing Project: https://github.com/zxing/zxing

### 7.3 Academic Research Papers
1. Codd, E. F. (1970). *"A Relational Model of Data for Large Shared Data Banks"*, Communications of the ACM, Vol. 13, No. 6, pp. 377–387.
2. Chen, P. P. (1976). *"The Entity-Relationship Model—Toward a Unified View of Data"*, ACM Transactions on Database Systems, Vol. 1, No. 1, pp. 9–36.
3. Jones, M., Bradley, J., and Sakimura, N. (2015). *"JSON Web Token (JWT)"*, RFC 7519, Internet Engineering Task Force (IETF).
4. Haklay, M., and Weber, P. (2008). *"OpenStreetMap: User-Generated Street Maps"*, IEEE Pervasive Computing, Vol. 7, No. 4, pp. 12–18.

---

# 8. APPENDIX

### Appendix A: Selected Source Code Modules

#### 1. Security Configuration (`SecurityConfig.java`)
```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of(
            "http://localhost:5173",
            "https://localhost:5173",
            "http://localhost:3000",
            "https://*.ngrok-free.app",
            "https://*.trycloudflare.com",
            "*"
        ));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization", "Content-Disposition"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                    "/api/v1/auth/**",
                    "/api/v1/routes/**",
                    "/api/v1/stops/**",
                    "/api/v1/tracking/**",
                    "/uploads/**",
                    "/ws-bus-tracker/**"
                ).permitAll()
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/conductor/**").hasRole("CONDUCTOR")
                .requestMatchers("/api/v1/passenger/**").hasRole("PASSENGER")
                .anyRequest().authenticated()
            );

        http.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
```

#### 2. QR Code Generator (`QrCodeGeneratorService.java`)
```java
@Service
@Slf4j
public class QrCodeGeneratorService {

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    private static final int DEFAULT_WIDTH = 350;
    private static final int DEFAULT_HEIGHT = 350;

    public String generateQrCodeImage(String passNumber, String payload) throws IOException {
        Path qrDir = Paths.get(uploadDir, "qrcodes");
        if (!Files.exists(qrDir)) {
            Files.createDirectories(qrDir);
        }

        String fileName = passNumber.replaceAll("[^a-zA-Z0-9.-]", "_") + ".png";
        Path targetPath = qrDir.resolve(fileName);

        QRCodeWriter qrCodeWriter = new QRCodeWriter();
        Map<EncodeHintType, Object> hints = new HashMap<>();
        hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
        hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.H);
        hints.put(EncodeHintType.MARGIN, 2);

        BitMatrix bitMatrix = qrCodeWriter.encode(payload, BarcodeFormat.QR_CODE, DEFAULT_WIDTH, DEFAULT_HEIGHT, hints);
        MatrixToImageWriter.writeToPath(bitMatrix, "PNG", targetPath);

        return "/uploads/qrcodes/" + fileName;
    }
}
```

---

### Appendix B: End-User Operations Manual

1. **System Access:** Open web browser and navigate to `http://localhost:5173`.
2. **Passenger Pass Application:**
   - Click **Apply Pass** from the navigation bar.
   - Select Concession Category (Student, Service, Divyangjan) and Duration (30 vs. 90 days).
   - Select Route, Boarding Halt, and Destination Halt to review calculated fare.
   - Upload required verification files ($\le 10\text{ MB}$, PDF/PNG/JPG).
   - Click **Proceed to Payment & Review**.
3. **Fee Settlement:**
   - Choose payment channel (UPI, Card, Net Banking).
   - Confirm transaction to transition application to `PAID_PENDING_APPROVAL`.
4. **Digital Pass Usage:**
   - Following admin approval, navigate to **My Digital Pass**.
   - View or print digital pass card with embedded QR code.
5. **Conductor Verification:**
   - Log in with conductor credentials (`conductor@tasgaonbus.com`).
   - Navigate to **Scan QR**, permit camera access, select direction (`OUTWARD` or `RETURN`), and align passenger QR code inside the viewfinder.

---

### Appendix C: Installation & Deployment Guide

1. **Prerequisites:**
   - Java Development Kit (JDK) 17 installed (`java -version`).
   - Node.js 18+ and npm installed (`node -v`).
   - MySQL 8.0 Server running on port 3306.

2. **Database Initialization:**
   ```sql
   CREATE DATABASE IF NOT EXISTS smart_bus_pass CHARACTER SET utf8mb4;
   ```

3. **Backend Service Startup:**
   ```cmd
   cd C:\Users\tanuj\OneDrive\Desktop\SmartBusPass-Tasgaon\backend
   mvn spring-boot:run
   ```
   *Runs on port 8080. Seeds master data on initial startup.*

4. **Frontend Client Startup:**
   ```cmd
   cd C:\Users\tanuj\OneDrive\Desktop\SmartBusPass-Tasgaon\frontend
   npm install
   npm run dev
   ```
   *Runs on `http://localhost:5173` with network access enabled.*

5. **Pre-Configured Demonstration Credentials:**
   | Role | Login Identifier | Password |
   | :--- | :--- | :--- |
   | **Administrator** | `admin@tasgaonbus.com` | `admin123` |
   | **Conductor** | `conductor@tasgaonbus.com` | `password123` |
   | **Passenger** | `passenger@tasgaonbus.com` | `password123` |

---

### Appendix D: Additional Master Registers (Reports 7 to 11)

#### Report 7: Master Pass Application Register
*Generated on: 01-11-2026 | Period: 01-10-2026 to 31-10-2026*
| Application No. | Passenger Name | Category | Duration | Route Code | Calculated Fare | Status | Applied Date |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| `APP-2026-00001` | Omkar Patil | Student | Monthly | `TSG-MNR-02` | Rs. 366.63 | APPROVED | 01-10-2026 |
| `APP-2026-00002` | Sakshi Jadhav | Student | Monthly | `TSG-VSP-03` | Rs. 299.97 | APPROVED | 02-10-2026 |
| `APP-2026-00003` | Rohan Shinde | Student | 3 Months | `TSG-MNR-02` | Rs. 990.00 | APPROVED | 03-10-2026 |
| `APP-2026-00004` | Pooja Kulkarni | Student | Monthly | `TSG-VSP-03` | Rs. 299.97 | APPROVED | 04-10-2026 |
| `APP-2026-00005` | Aditya More | Student | Monthly | `TSG-MNR-02` | Rs. 316.63 | APPROVED | 05-10-2026 |
| `APP-2026-00006` | Sneha Pawar | Student | Monthly | `SVL-TSG-01` | Rs. 216.64 | APPROVED | 06-10-2026 |
| `APP-2026-00007` | Akash Deshmukh | Student | Monthly | `TSG-VSP-03` | Rs. 299.97 | APPROVED | 07-10-2026 |
| `APP-2026-00008` | Rutuja Kadam | Student | Monthly | `TSG-VSP-03` | Rs. 299.97 | APPROVED | 08-10-2026 |
| `APP-2026-00009` | Vishal Mane | Student | 3 Months | `TSG-MNR-02` | Rs. 990.00 | APPROVED | 09-10-2026 |
| `APP-2026-00010` | Kavita Chavan | Student | 3 Months | `TSG-MNR-02` | Rs. 990.00 | APPROVED | 10-10-2026 |
| `APP-2026-00011` | Sunil Gaikwad | Service Pass | Monthly | `TSG-VSP-03` | Rs. 675.00 | REJECTED | 11-10-2026 |
| `APP-2026-00012` | Meena Salunkhe | Service Pass | 3 Months | `TSG-MNR-02` | Rs. 1,995.00 | REJECTED | 12-10-2026 |
| `APP-2026-00013` | Ramesh Bhosale | Service Pass | Monthly | `TSG-MNR-02` | Rs. 825.00 | PENDING_PAYMENT | 13-10-2026 |
| `APP-2026-00014` | Anita Thorat | Service Pass | Monthly | `TSG-VSP-03` | Rs. 675.00 | PAID_PENDING_APPROVAL | 14-10-2026 |
| `APP-2026-00015` | Prathamesh Nikam | Service Pass | Monthly | `SVL-TSG-01` | Rs. 562.50 | PENDING_PAYMENT | 15-10-2026 |
| `APP-2026-00016` | Shweta Yadav | Physically Disabled | Monthly | `SVL-TSG-01` | Rs. 187.50 | APPROVED | 16-10-2026 |
| `APP-2026-00017` | Nitin Gurav | Physically Disabled | Monthly | `SVL-TSG-01` | Rs. 162.50 | APPROVED | 17-10-2026 |
| `APP-2026-00018` | Swati Mohite | Physically Disabled | 3 Months | `TSG-MNR-02` | Rs. 570.00 | APPROVED | 18-10-2026 |
| `APP-2026-00019` | Omkar Patil | Student | 3 Months | `TSG-MNR-02` | Rs. 855.00 | APPROVED | 19-10-2026 |
| `APP-2026-00020` | Sakshi Jadhav | Student | Monthly | `TSG-MNR-02` | Rs. 316.63 | APPROVED | 20-10-2026 |

#### Report 8: Issued Digital Passes Register
*Generated on: 01-11-2026*
| Pass ID | Passenger Name | Route Code | Authorized Halts | Start Date | Expiration Date | Status |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| `TBP-2026-000001` | Omkar Patil | `TSG-MNR-02` | Tasgaon Depot to Manerajuri Stand | 02-10-2026 | 01-11-2026 | ACTIVE |
| `TBP-2026-000002` | Sakshi Jadhav | `TSG-VSP-03` | Tasgaon Depot to Visapur Phata | 03-10-2026 | 02-11-2026 | ACTIVE |
| `TBP-2026-000003` | Rohan Shinde | `TSG-MNR-02` | Tasgaon Depot to Manerajuri Stand | 04-10-2026 | 02-01-2027 | ACTIVE |
| `TBP-2026-000004` | Pooja Kulkarni | `TSG-VSP-03` | Tasgaon Depot to Visapur Phata | 05-10-2026 | 04-11-2026 | ACTIVE |
| `TBP-2026-000005` | Aditya More | `TSG-MNR-02` | Tasgaon College Corner to Manerajuri | 06-10-2026 | 05-11-2026 | ACTIVE |
| `TBP-2026-000006` | Sneha Pawar | `SVL-TSG-01` | Bastawade Phata to Tasgaon Depot | 07-10-2026 | 06-11-2026 | ACTIVE |
| `TBP-2026-000007` | Akash Deshmukh | `TSG-VSP-03` | Tasgaon Depot to Visapur Phata | 08-10-2026 | 07-11-2026 | ACTIVE |
| `TBP-2026-000008` | Rutuja Kadam | `TSG-VSP-03` | Tasgaon Depot to Visapur Phata | 09-10-2026 | 08-11-2026 | ACTIVE |
| `TBP-2026-000009` | Vishal Mane | `TSG-MNR-02` | Tasgaon Depot to Manerajuri Stand | 10-10-2026 | 08-01-2027 | ACTIVE |
| `TBP-2026-000010` | Kavita Chavan | `TSG-MNR-02` | Tasgaon Depot to Manerajuri Stand | 11-10-2026 | 09-01-2027 | ACTIVE |

#### Report 9: Payment Transactions Audit Register
*Generated on: 01-11-2026 | Period: 01-10-2026 to 31-10-2026*
| Transaction Ref | Application No. | Passenger Name | Amount Paid | Channel | Status | Transaction Date |
| :--- | :--- | :--- | :---: | :--- | :---: | :---: |
| `TXN2026100001` | `APP-2026-00001` | Omkar Patil | Rs. 366.63 | UPI | SUCCESS | 01-10-2026 |
| `TXN2026100002` | `APP-2026-00002` | Sakshi Jadhav | Rs. 299.97 | UPI | SUCCESS | 02-10-2026 |
| `TXN2026100003` | `APP-2026-00003` | Rohan Shinde | Rs. 990.00 | Net Banking | SUCCESS | 03-10-2026 |
| `TXN2026100004` | `APP-2026-00004` | Pooja Kulkarni | Rs. 299.97 | UPI | SUCCESS | 04-10-2026 |
| `TXN2026100005` | `APP-2026-00005` | Aditya More | Rs. 316.63 | UPI | SUCCESS | 05-10-2026 |
| `TXN2026100006` | `APP-2026-00006` | Sneha Pawar | Rs. 216.64 | UPI | SUCCESS | 06-10-2026 |
| `TXN2026100007` | `APP-2026-00007` | Akash Deshmukh | Rs. 299.97 | UPI | SUCCESS | 07-10-2026 |
| `TXN2026100008` | `APP-2026-00008` | Rutuja Kadam | Rs. 299.97 | UPI | SUCCESS | 08-10-2026 |
| `TXN2026100009` | `APP-2026-00009` | Vishal Mane | Rs. 990.00 | Net Banking | SUCCESS | 09-10-2026 |
| `TXN2026100010` | `APP-2026-00010` | Kavita Chavan | Rs. 990.00 | Debit Card | SUCCESS | 10-10-2026 |
| `TXN2026100011` | `APP-2026-00011` | Sunil Gaikwad | Rs. 675.00 | UPI | REFUNDED | 11-10-2026 |
| `TXN2026100012` | `APP-2026-00012` | Meena Salunkhe | Rs. 1,995.00 | Credit Card | REFUNDED | 12-10-2026 |

#### Report 10: Weekly Conductor Duty Roster
*Generated on: 01-11-2026 | Week: 26-10-2026 to 31-10-2026*
| Date | Route SVL-TSG-01 (Bus MH-10-1001) | Route TSG-MNR-02 (Bus MH-10-1002) | Route TSG-VSP-03 (Bus MH-10-1003) |
| :---: | :--- | :--- | :--- |
| **26-10-2026 (Mon)** | Ramesh Shinde (Cond-01) | Vikas Deshmukh (Cond-02) | Suresh Patil (Cond-03) |
| **27-10-2026 (Tue)** | Vikas Deshmukh (Cond-02) | Suresh Patil (Cond-03) | Ramesh Shinde (Cond-01) |
| **28-10-2026 (Wed)** | Suresh Patil (Cond-03) | Ramesh Shinde (Cond-01) | Vikas Deshmukh (Cond-02) |
| **29-10-2026 (Thu)** | Ramesh Shinde (Cond-01) | Vikas Deshmukh (Cond-02) | Suresh Patil (Cond-03) |
| **30-10-2026 (Fri)** | Vikas Deshmukh (Cond-02) | Suresh Patil (Cond-03) | Ramesh Shinde (Cond-01) |
| **31-10-2026 (Sat)** | Suresh Patil (Cond-03) | Ramesh Shinde (Cond-01) | Vikas Deshmukh (Cond-02) |

#### Report 11: Passenger Grievances & Redressal Register
*Generated on: 01-11-2026 | Period: 01-10-2026 to 31-10-2026*
| Ticket ID | Commuter Name | Category | Grievance Subject | Status | Filed Date | Resolution Date |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: |
| **#1** | Omkar Patil | Bus Service | Evening bus delayed at Savlaj stand | RESOLVED | 04-10-2026 | 04-10-2026 |
| **#2** | Pooja Kulkarni | Pass Issue | QR code image blurry when printed | RESOLVED | 09-10-2026 | 09-10-2026 |
| **#3** | Sneha Pawar | Payment | Amount debited but application pending | INVESTIGATING | 14-10-2026 | - |
| **#4** | Anita Thorat | Pass Issue | Incorrect destination halt on pass | RESOLVED | 18-10-2026 | 18-10-2026 |
| **#5** | Vishal Mane | Conductor | Conductor refused valid digital pass | OPEN | 21-10-2026 | - |
| **#6** | Sunil Gaikwad | Bus Service | Overcrowding on 6:00 PM trip | OPEN | 27-10-2026 | - |
