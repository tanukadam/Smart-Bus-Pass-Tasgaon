# Passenger Dashboard, Pass Rules, and Document Verification

This guide specifies the passenger-facing experience and the pass/document rules for the Smart Bus Pass Generation & Verification System. It also maps the requested behavior to the current Tasgaon implementation so that design requirements are not confused with features already present in the code.

## 1. Pass categories and eligibility

### 1.1 Pass and document eligibility matrix

| Pass category | Mandatory eligibility documents | Validity | Fare and use rules |
|---|---|---|---|
| **Student Pass** | Student ID and current Bonafide Certificate from the educational institution. Verify that the name and institution details are consistent and that both documents cover the application period. | Select an enabled pass tier: monthly, quarterly, or academic year. The institution's academic calendar and the pass issue date determine the start/end dates. | Apply the concession percentage configured for the selected student pass tier. Fare is calculated for the selected route segment and duration; the issued pass is restricted to its recorded route and validity dates. |
| **Senior Citizen Pass** | Government-issued photo ID showing date of birth. Verify identity and that the applicant meets the age threshold established by the transit authority's current policy. | Select an enabled tier and assign explicit start and expiry dates. Renewals require eligibility to remain valid under the current policy. | Apply the senior-citizen concession configured by the transit authority. Use the selected route segment and tier to calculate the fare. Do not infer or hard-code an age threshold or discount in the client. |
| **Physically Challenged / Special Category Pass** | Disability Certificate issued by a competent authority or a valid UDID card. Verify identity and that the evidence is legible and within its validity, where applicable. | Set dates according to the selected tier and any validity restriction on the eligibility document. Provide monthly/quarterly/yearly choices only where enabled by the operator. | Apply the applicable special-category concession or fare policy configured by the operator. Any companion entitlement or route restriction must be recorded explicitly in the approved application/pass, not inferred from the uploaded document. |
| **Employee / Corporate Shuttle Pass** | Employee ID or HR Verification Letter identifying the passenger and employer. Verify current employment and the employer authorization for the requested route/service. | Set the period from the employer agreement or an enabled subscription tier. Store an explicit expiry date; renewal must revalidate employment/authorization. | Use the contracted corporate fare, employer subsidy, or configured subscription price for the selected route/service. Apply the fare rule from the contract; do not assume that public concession percentages apply. |

**Policy configuration:** Only the document types and pass categories are fixed here. The authority must publish and configure its age threshold, concession rates, fee amounts, corporate contract rules, academic calendar, and enabled validity tiers. Keep these rules server-side and version/record the applied rule with each application so later configuration changes do not silently alter an already-issued pass.

### 1.2 Validity and fare calculation

The passenger selects an available pass tier during application. The system calculates the price using the selected category/tier's configured fare rule and the selected route segment. The server is authoritative: a client may display a preview, but must not determine or override the amount collected.

The current backend has `MONTHLY`, `QUARTERLY`, and `ACADEMIC_YEAR` duration values and calculates journey fare from the segment distance, configured rate per kilometre, minimum fare, duration trip factor, and the selected `PassType` discount. The repository's current fare defaults include ₹1.50/km and a ₹10.00 minimum; the exact concession percentage is stored on each pass type. These values are implementation defaults, not a universal fare schedule. Show the final server-calculated breakdown before payment.

For every issued pass, persist and display:

- Pass category and tier/duration.
- Start date and expiry date, including the timezone/date policy used by the operator.
- Route, boarding stop, and destination stop.
- The fare rule/concession applied, calculated fare, and payment reference.
- The rule/configuration version or equivalent audit record used at issuance.

An expired pass must not be treated as active just because the passenger's dashboard has stale data. Determine status using server time and the pass record; refresh the display when the pass list is loaded and before presenting/validating a QR credential.

## 2. Passenger dashboard UI/UX

The dashboard is the passenger's single entry point for pass status, application progress, transport tracking, and payment activity. It should be responsive, keyboard accessible, and provide clear loading, empty, offline, and error states.

### 2.1 Active pass card

Display the current pass prominently, with:

- **Status:** `Active`, `Expired`, or `Pending`, derived from the server status and dates. A pending application is not a usable travel pass.
- **Dynamic QR:** a signed or otherwise tamper-resistant, short-lived credential that refreshes automatically. Do not put sensitive identity/document data in the QR payload. The verifier must validate its signature, expiry/nonce, pass status, and route conditions server-side or using a securely verifiable offline scheme. Show a refresh countdown and a clear unavailable/refreshing state.
- **Route details:** route name/code, boarding stop, destination stop, and any applicable service restrictions.
- **Validity:** start and expiry dates plus a countdown to expiry. When expired, replace the scan-ready presentation with a renewal action; never imply that an expired code remains valid.
- **Access:** provide a printable/downloadable pass view, while keeping the live QR credential distinct from any static print representation.

QR refresh is a security control, not merely an animation. The API should issue short-lived credentials only to the authenticated pass owner, rate-limit refresh requests, and make revocation/suspension effective during verification.

### 2.2 Application and renewal

Use a guided workflow:

1. Select **New application** or **Renew**. For renewal, prefill permitted profile/route details but require the passenger to confirm that they remain correct.
2. Select one of the enabled pass categories and a valid tier.
3. Select route, boarding stop, and destination stop. Reject stops that are not on the selected route or are in an invalid sequence.
4. Load the document requirements for the selected category from the backend and identify required versus optional files before upload.
5. Collect only relevant category-specific details, such as institution and student ID for a student application.
6. Upload documents, validate them in the browser for immediate feedback, and submit the application.
7. Display the application reference, current review state, missing actions, and server-calculated fare. Collect payment only at the state allowed by the configured approval/payment policy.
8. On approval and successful payment, show the issued pass and its validity; on rejection, show the administrator's reason and a safe correction/resubmission path.

The file picker should state allowed extensions, the maximum file size, and whether multiple pages/sides are required. Client-side checks improve usability only: repeat every file and field validation on the server. Preserve entered form data after recoverable upload errors and do not silently discard rejected or unsupported files.

### 2.3 Live bus tracking and route view

The map presents bus markers, route stops, route selection, bus/service status, and the timestamp of the last GPS update. The application can receive location updates over WebSocket (STOMP over SockJS) and should retain REST polling as a reconnect/fallback path. A stale or missing location must be visibly marked as unavailable/stale rather than described as live.

Estimated arrival time (ETA) should be calculated from the latest valid GPS fix, the route's ordered stop geometry/sequence, and a documented travel-time model. Display the ETA with the destination stop and last-updated time; avoid showing a precise ETA when telemetry is stale or the route match is uncertain. The map should offer an accessible route/stop list as an alternative to map interaction.

### 2.4 Payments and transaction history

Provide a history list with amount, currency, date, pass/application reference, payment method, and a clear status such as pending, successful, failed, or cancelled. Each completed transaction should have a receipt/invoice download (PDF) and a view/print option. A receipt download must be authorized against the signed-in passenger and generated from trusted server-side transaction data.

Renewal reminders should be scheduled from pass expiry (for example, configurable reminders before expiry), deduplicated, and delivered through the enabled notification channels. A reminder is advisory: it must not renew or charge a pass automatically. Clearly distinguish application approval from payment completion and pass issuance.

### 2.5 Profile and verification indicator

Show an application/profile verification badge with these passenger-facing labels:

- **Draft** — not submitted; passenger can edit.
- **Submitted** — submitted and awaiting review.
- **Verified** — required evidence approved; show the next action if payment or issuance remains.
- **Rejected** — show administrator feedback, affected document, and the allowed correction/resubmission action.

Display concise, actionable administrator comments without exposing internal notes. Include submission/review timestamps and preserve an audit history. Document-level review status may be shown alongside the overall application state so one rejected file is not mistaken for a fully rejected pass unless that is the actual application decision.

## 3. Document verification workflow

### 3.1 Application state machine

The target workflow is:

```text
Draft
  └─ passenger submits all required fields/documents
       ↓
Uploaded / Submitted
       ↓
Under Admin Review
       ├─ required evidence acceptable → Approved
       │                                  └─ payment required and confirmed
       │                                       ↓
       │                                     Pass Issued
       └─ evidence insufficient → Rejected (reason required)
                                      └─ passenger corrects/replaces files
                                           → Submitted / Under Admin Review
```

Recommended transition rules:

1. **Draft:** no review has started. The passenger can edit fields and replace uploads.
2. **Uploaded / Submitted:** validate the application and required-document set atomically before accepting it. Assign a unique application reference and record upload metadata.
3. **Under Admin Review:** restrict application edits while review is in progress, except through an explicit correction request. An administrator reviews each required document and the application as a whole.
4. **Approved:** all mandatory documents are verified and the eligibility decision is recorded. If payment is required, remain approved-awaiting-payment until the payment provider confirms success.
5. **Rejected:** require a reason and identify the affected document(s). Notify the passenger and allow replacement/resubmission according to policy. Retain the review event in the audit trail.
6. **Pass Issued:** issue only after all configured conditions (document approval, eligibility, payment if required) are satisfied. Generate pass number, validity dates, route scope, and QR credential; record the issuing event.

Payment success must be confirmed server-side (including provider signature/webhook verification where applicable). A browser redirect or client-submitted "success" value is not proof of payment. Issuance must be idempotent so retries cannot create multiple passes for one approved application.

The current backend has application/document review concepts and supports administrator remarks, document statuses (`PENDING`, `VERIFIED`, `REJECTED`), and pass/payment states. Its submission flow currently creates an application as `PENDING_PAYMENT`, and the review endpoints use application-status values rather than the exact passenger labels above. Treat the state machine in this section as the desired unified workflow; align the API/UI transition mapping before claiming every state is implemented.

### 3.2 Dynamic document requirements

The backend must own a requirement catalogue keyed by pass category (and, where necessary, jurisdiction/policy version). The application UI requests the catalogue after category selection; the server independently checks the same catalogue at submission and review.

| Category selected | Required upload fields |
|---|---|
| Student | Student ID; Bonafide Certificate |
| Senior Citizen | Government Photo ID that visibly includes DOB |
| Physically Challenged / Special Category | Disability Certificate or UDID (at least one valid accepted proof) |
| Employee / Corporate Shuttle | Employee ID or HR Verification Letter (at least one valid accepted proof) |

For each requirement, return a stable document type, display label, `required`/alternative-group indicator, allowed media types, maximum byte size, and any expiry/recency rule. The UI should replace the upload controls when the category changes and clearly distinguish alternatives (for example, "upload either certificate or UDID"). The server must reject missing mandatory documents, unexpected document types, files attached to the wrong application, and requirements made obsolete by a policy change. Store the requirement/policy version used at submission.

The current `PassCategory` and `DocumentType` enums cover student/general/senior and a smaller Aadhar/student-ID/photo/address-proof set. They do not yet represent the special-category or corporate categories and all four document bundles above. The current application endpoint accepts optional `aadharFile`, `idFile`, and `photoFile` fields; it does not yet enforce this matrix. Implementing the matrix requires coordinated updates to the domain/API validation and the application upload form, not only adding labels to the UI.

## 4. Security and storage requirements

Uploaded identity, eligibility, and employment evidence is sensitive personal information. Apply data minimization and the organization's applicable privacy, retention, and access-control policy.

- **Validate at the server boundary:** enforce per-file and aggregate request size, allowed extension and MIME type, file signature/magic bytes, image/PDF parsing limits, and safe file count. Do not trust the browser's `accept` attribute, original filename, or declared content type. Reject empty, malformed, encrypted/unreadable, or oversized content with an actionable error.
- **Use private storage:** keep documents outside the public web root and serve them only through an authenticated, authorized download endpoint or short-lived signed URL. Check passenger ownership for passenger access and administrator role/assignment for review access. Avoid guessable public URLs.
- **Use safe object names:** generate opaque server-side identifiers; normalize/reject path separators and traversal sequences; never use an original filename as a filesystem path. Store the original name only as display metadata where needed.
- **Protect content:** use TLS in transit, encryption at rest with managed keys, least-privilege storage credentials, and backups with equivalent protection. Consider malware scanning and quarantine before a file becomes available to reviewers.
- **Limit exposure:** avoid logging file contents, document URLs, full identity numbers, or unnecessary personal data. Redact sensitive values from application logs and error responses. Do not place documents or personal identifiers in QR payloads.
- **Audit and retain deliberately:** record who uploaded, viewed, replaced, approved, or rejected each document and when. Define retention/deletion behavior for abandoned, rejected, and expired applications, subject to legal/audit requirements; securely delete files and references when retention ends.
- **Make review safe:** render PDFs/images in a protected viewer, disable active content, and avoid inline serving from a same-origin public path. Require a reason on rejection and keep a tamper-evident review history.
- **Prevent abuse:** authenticate uploads, enforce per-user rate/size quotas, apply CSRF protections appropriate to the authentication model, and scan/monitor storage for anomalous upload behavior.

**Current implementation note:** files are stored under the configured local upload directory with a UUID filename, but the current MVC/security configuration exposes `/uploads/**` as a public static resource. The upload service also does not itself enforce content-type, file-signature, or size policy. These are concrete follow-up security requirements: uploaded documents should not be considered private merely because their filenames are difficult to guess.

## 5. System architecture and integration boundaries

### 5.1 Logical components

```text
Passenger browser (React 18 / Vite)
  ├─ Passenger dashboard, applications, pass wallet, map
  ├─ Client-side form/file feedback
  └─ REST API calls with JWT; STOMP/SockJS subscription for bus updates
             │ HTTPS / WebSocket
             ▼
Spring Boot API (Java 17 / Spring Security / Spring Data JPA)
  ├─ Passenger, admin, conductor, transit, payment, tracking controllers
  ├─ Application, fare, payment, QR, file, notification, tracking services
  ├─ JWT authentication and role-based authorization
  └─ MySQL persistence and document/QR storage
       ├─ MySQL: users, routes/stops, applications, documents metadata,
       │          pass types, passes, payments, verifications, GPS locations
       ├─ Private document storage (required target; local uploads currently)
       └─ QR image storage / generated pass artifacts
             │
             ├─ Payment provider integration (Razorpay; demo flow for testing)
             └─ GPS updates from conductor/client → persistence + WebSocket
```

### 5.2 Responsibilities and data flow

1. The React application authenticates and calls the API using the configured JWT client. The dashboard reads pass/application data; the application page fetches active pass types/routes and obtains a server fare estimate.
2. An authenticated passenger submits route/tier data and multipart documents. The API validates ownership, eligibility fields, route/tier selection, document requirements, and file constraints before persisting application and document metadata.
3. The administrator reviews evidence and records per-document decisions plus application remarks. The passenger dashboard reflects the resulting status and requested action.
4. The payment service initiates or confirms payment and stores a transaction/receipt. Successful, verified payment and approval trigger idempotent pass issuance.
5. The QR generator creates a credential for conductor verification. The verifier checks signature/expiry/status/route and returns a clear result; do not rely solely on the existence of a QR image.
6. Conductor GPS updates are persisted by the tracking service and broadcast to topic subscribers. REST endpoints provide the initial snapshot and fallback when a WebSocket is unavailable.

### 5.3 Existing API surface (implementation reference)

The backend currently exposes passenger endpoints under `/api/v1/passenger`, including:

| Purpose | Endpoint |
|---|---|
| List/get passenger applications | `GET /applications`, `GET /applications/{id}` |
| Fare preview and application submission | `GET /fare-estimate`, `POST /applications` (multipart form) |
| Payment configuration, initiation, confirmation/history/receipt | `/payments/config`, `/payments/initiate`, `/payments/demo/confirm`, `/payments/razorpay/verify`, `/payments/history`, `/payments/{id}/receipt` |
| Pass list and active pass | `GET /passes`, `GET /passes/active` |

Admin application review is handled under `/api/v1/admin/applications`; tracking snapshot endpoints are under `/api/v1/tracking/buses` and `/api/v1/tracking/buses/route/{routeId}`. Bus location broadcasts use the WebSocket endpoint `/ws-bus-tracker` and topics `/topic/bus-location/{busId}` and `/topic/tasgaon-buses`. Confirm current authorization and endpoint contracts in the controller/security code before integrating another client.

### 5.4 Current implementation versus requested target

| Capability | Current project baseline | Target described in this guide |
|---|---|---|
| Dashboard/pass card | Active and recently expired pass details, effective status/expiry countdown, application verification labels and rejection feedback, plus recent payment receipts are displayed. The saved QR remains static. | Auto-refreshing short-lived QR credential, cryptographic signature/expiry validation in conductor verification, and renewal reminders. |
| Categories | Student, general, and senior-citizen category model. | Student, senior, physically challenged/special, and employee/corporate categories with enforced eligibility matrix. |
| Documents | Multipart uploads for Aadhar, ID, and photo; document review status model. | Category-specific mandatory/alternative document rules enforced on server and client. |
| Tracking | GPS location map, REST polling, and WebSocket broadcast infrastructure. | ETA per route stop, stale telemetry treatment, and accessible route/stop detail. |
| Payments | Payment initiation/history/receipt API and demo/provider flows. | Downloadable invoice PDF, renewal reminders, and explicit transition/authorization rules. |
| Storage | UUID-named local files; `/uploads/**` is currently publicly served. | Private, access-controlled storage with server-side validation, encryption, audit, and retention. |

This guide records the requested functional and security design. Items in the target column should be treated as implementation work until the corresponding backend and frontend behavior is present and tested.
