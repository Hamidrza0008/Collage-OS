# AUTH-06 — Password Reset & Change

- **Feature ID:** `AUTH-06`
- **Feature Title:** Password Reset & Change
- **Domain:** Authentication & Identity
- **Milestone:** Core MVP
- **Status:** Approved Specification (Ready for Implementation)
- **Owning Module:** Module 1: Authentication, Institutional Identity & RBAC
- **Primary SOT References:** `COLLEGE_OS_SOT.md` §6.0, §6.1, §6.2, §6.3, §6.6, §6.7, §6.8, §7, §8, §16.0, §16.1, §16.2, §16.3, §17, §18, §22.2, §22.4; `FEATURE_INVENTORY.md` (`AUTH-06`, `AUTH-02`, `AUTH-03`, `AUTH-04`, `AUTH-05`, `AUTH-07`, `SHARED-01`, `SHARED-02`, `STU-07`); Project Plan §4, §6, §16, §17

---

## 1. Executive Summary & Purpose

### 1.1 Purpose
Password Reset & Change is the self-service credential lifecycle facility for all College OS accounts. In strict adherence to the foundational SOT principle—**"The college does NOT provide or maintain permanent user passwords. Students and faculty create their own passwords upon completing identity verification"** (SOT §6.7)—users retain exclusive ownership of their access credentials. Administrators and IT staff have zero access to plaintext passwords.

This specification unifies credential updates under two distinct, non-conflated architectural workflows:
1. **Workflow A: Forgot Password (Unauthenticated Self-Service Recovery):** An enrolled student or appointed staff member who cannot log in proves identity ownership via their official college email and a time-bound One-Time Password (OTP), subsequently setting a new password.
2. **Workflow B: Change Password (Authenticated In-Session Credential Rotation):** An already authenticated user rotates their private password from their account security settings, verifying their current password before establishing a new one.

Neither flow permits self-registration, user creation, or role manipulation.

### 1.2 In-Scope (Approved Core MVP Scope)
This specification governs credential recovery and rotation across **all six institutional roles**:
- **Students (`student`):** Enrolled and graduated students linked to `studentProfiles`.
- **Teaching Faculty (`faculty`):** Professors and lecturers linked to `facultyProfiles`.
- **Head of Department (`hod`):** Departmental executive personnel linked to `facultyProfiles`.
- **Principal & Vice Principal (`principal`, `vp`):** Campus executive leadership linked to `facultyProfiles`.
- **System Administrator (`admin`):** IT system administrators linked to `facultyProfiles`.

Core functional scope comprises:
- **Unauthenticated Password Recovery (`/auth/forgot-password`):**
  - Identity matching via institutional identifier (Enrollment Number for students, Employee ID for staff) and official institutional email / verified contact.
  - Multi-factor OTP generation, keyed HMAC hashing, and dispatch to official contact channels.
  - Verification of time-bound, purpose-bound, account-bound OTP challenges.
  - Issuance of a short-lived, signed Reset Authorization Ticket.
  - Password creation meeting institutional complexity criteria, hashed using `bcrypt` (salt rounds $\ge 12$).
  - Atomic challenge invalidation and password persistence.
  - Guidance and redirection to the user's role-appropriate login portal (`/auth/student` or `/auth/staff/login`).
- **Authenticated Password Rotation (`/student/settings/security` / Staff Settings):**
  - Session verification via server-controlled HttpOnly cookie (`college_os_session`).
  - Resolution of target account strictly from server-side session context (`req.user.userId`).
  - Current-password verification using `bcrypt.compare`.
  - Password policy validation and cryptographic replacement.
  - Immutable audit trail recording in `auditLogs`.

### 1.3 Out-of-Scope (Explicit Non-Goals & Scope Boundaries)
- **No Direct Session Issuance on Password Reset:** Completing an unauthenticated password reset does not automatically log the user in. The user is redirected to sign in through their official portal (`AUTH-03` or `AUTH-05`) to establish an authenticated session.
- **No Username or Social Handle Recovery:** College OS does not support `@handle` or username-based password recovery. Recovery is strictly bound to official institutional identifiers and emails.
- **No Administrative Password Resets or Overrides:** Administrators cannot view, set, or bypass passwords for users. If administrative assistance is required, administrators may trigger an OTP re-dispatch to the user's verified contact, but never create credentials on their behalf (SOT §6.7).
- **No Role Elevation or Lifecycle Transition via Reset:** Resetting a password cannot activate an unactivated account (`INVITED`), unsuspended a suspended account (`SUSPENDED`), or elevate a student to faculty.

---

## 2. Actors, Permissions & Ownership

### 2.1 Actors & Roles
| Actor | Role (`users.role`) | Permitted Workflow | Access Rules & Restrictions |
| :--- | :--- | :--- | :--- |
| **Active Student** | `student` (`ACTIVE`) | Reset & Change | Unauthenticated reset via `/auth/forgot-password` using Enrollment No + Email; authenticated change via `/student/settings/security`. |
| **Graduated Student** | `student` (`GRADUATED`) | Reset & Change | Permitted to reset/change password to maintain read-only archive access; write mutations remain blocked downstream. |
| **Active Staff** | `faculty`, `hod`, `principal`, `vp`, `admin` | Reset & Change | Unauthenticated reset via `/auth/forgot-password` using Employee ID + Email; authenticated change via settings. |
| **Unactivated User** | Any (`INVITED`) | Blocked from Recovery | Unactivated accounts have no existing password; recovery attempts return generic failure. Must use `AUTH-02` or `AUTH-04`. |
| **Suspended User** | Any (`SUSPENDED`) | Blocked from Recovery | Account is on administrative hold. Password reset does not restore login capability or lift suspension. |
| **Offboarded Staff** | Any staff (`RELIEVED`) | Blocked | Inactive institutional record; cannot initiate password recovery. |
| **Unprovisioned Visitor** | Unknown / Public | Blocked | Identity lookup fails; generic response returned to prevent enumeration. |

### 2.2 Security Ownership & Anti-Impersonation Rules
- **No Client Trust for Identity (SOT §22.8):** In Workflow A, the server queries `users` strictly by the submitted identifier and email. In Workflow B, the target account is extracted exclusively from `req.user.userId` verified from the cryptographically signed session cookie. A user cannot change another user's password by submitting an arbitrary user ID in a payload.
- **Client-Side Role Toggle Is Purely a UI Hint:** The role switcher pills ("Student" vs. "Faculty & Staff") on `/auth/forgot-password` are strictly frontend layout conveniences that toggle input field labels (Enrollment Number vs. Employee ID). The backend ignores client role claims and resolves the true account role authoritatively from the database.
- **Single Staff Profile Integrity (`SHARED-01`):** All staff accounts resolve against the single `facultyProfiles` collection. Password reset affects only `users.passwordHash`; it never alters linked profile documents.

---

## 3. Related UI Routes & Current Behavior

### 3.1 Primary Frontend Routes
| Route | Access Guard | Current Repo Implementation | Key Component File |
| :--- | :--- | :--- | :--- |
| `/auth/forgot-password` | Public (Unauthenticated) | Implemented (Multi-step wizard UI) | `frontend/app/auth/forgot-password/page.jsx`<br>`frontend/components/auth/ForgotPasswordPage.jsx` |
| `/student/settings/security` | Protected (`student`) | Implemented (Password card mock) | `frontend/app/student/settings/security/page.jsx`<br>`frontend/components/settings/security/PasswordManagementCard.jsx` |
| `/faculty/settings` | Protected (`faculty`) | Implemented (General profile/settings) | `frontend/app/faculty/settings/page.js` |

### 3.2 Current UI Behavior & Implementation Gaps
Inspection of the existing frontend components reveals the following gaps to address:
1. **Mock State in `/auth/forgot-password`:**
   - In `frontend/components/auth/ForgotPasswordPage.jsx`:
     - Line 27 defines a hardcoded demo OTP: `const DEMO_OTP = "849201"`.
     - Lines 76–85 contain development quick-fill helpers (`handleAutoFill()`).
     - Lines 122–130 and 192–196 simulate directory lookup and OTP verification via client-side `setTimeout()`.
     - No backend REST API endpoints are currently connected.
2. **Mock State in Authenticated Password Change:**
   - In `frontend/components/settings/security/PasswordManagementCard.jsx`:
     - Line 42 checks current password locally against a placeholder.
     - Line 67 displays a toast: *"Demo password update validated locally (UI demo - no real password was changed)"*.
     - Must be connected to the authoritative endpoint `POST /api/v1/auth/change-password`.
3. **Faculty Settings Gap:**
   - `frontend/app/faculty/settings/page.js` currently houses cabin/bio updates, but lacks a dedicated password change card. The authenticated change password endpoint must support all staff roles when integrated into faculty/staff settings.

---

## 4. End-to-End Workflows & Flowcharts

### 4.1 Workflow A: Forgot Password (Unauthenticated Recovery)
1. **Access Recovery:** User navigates to `/auth/forgot-password`.
2. **Identity Submission:** User enters their institutional identifier (Enrollment Number for students, Employee ID for staff) and official institutional email.
3. **Sanitization & Lookup:** Server normalizes inputs (uppercase identifier, lowercase email). It queries:
   - For student: `studentProfiles.findOne({ studentId })` and loads linked `users` record.
   - For staff: `facultyProfiles.findOne({ facultyId })` and loads linked `users` record.
   - Fallback: Direct lookup on `users.findOne({ email })`.
4. **Anti-Enumeration Protection & Eligibility Check:**
   - If no record matches, or if `users.accountStatus === "INVITED"` (account never activated), execute a dummy bcrypt hash comparison to maintain uniform timing and return generic `200 OK` or generic confirmation ("If an eligible account matches these details, a verification code has been dispatched").
   - If `users.accountStatus === "SUSPENDED"`, do not initiate password recovery; return generic confirmation or contact administration message.
5. **OTP Generation & Keyed HMAC Storage:**
   - Generate cryptographically secure 6-digit numeric OTP.
   - Compute `HMAC-SHA256(rawOtp, SERVER_SECRET)`.
   - Save challenge record: `{ userId, otpHash, purpose: "PASSWORD_RESET", expiresAt: Date.now() + 10m, attemptsCount: 0, isConsumed: false }`.
   - Dispatch raw OTP to the official institutional email (or verified SMS contact). Plaintext OTP is immediately wiped from memory.
6. **OTP Verification:**
   - User inputs 6-digit OTP on Step 2.
   - Server checks expiration and attempt limit (max 5). Recomputes HMAC and verifies via `crypto.timingSafeEqual`.
   - If match: marks challenge `isOtpVerified = true` and issues a short-lived **Reset Authorization Ticket** (signed JWT or server-cached token) embedding `{ challengeId, userId, purpose: "PASSWORD_RESET_COMPLETE" }` valid for 15 minutes.
7. **New Password Submission:**
   - User enters and confirms new password meeting complexity criteria on Step 3.
8. **Atomic Password Update & Invalidation:**
   - Inside an atomic MongoDB transaction:
     - Validates Reset Authorization Ticket.
     - Atomically updates challenge: `{ _id: challengeId, isOtpVerified: true, isConsumed: false }` &rarr; `isConsumed: true`. If already consumed, abort with `409 CONFLICT` (`CHALLENGE_ALREADY_CONSUMED`).
     - Hashes password using `bcrypt` (salt rounds $\ge 12$).
     - Updates `users.passwordHash = hash`, `users.updatedAt = new Date()`.
     - Logs immutable audit event `AUTH_PASSWORD_RESET_COMPLETED`.
9. **Redirection:** Server returns success response with `"redirectTo": "/auth/student"` (for students) or `"/auth/staff/login"` (for staff).

### 4.2 Workflow B: Change Password (Authenticated In-Session Rotation)
1. **Initiation:** Authenticated user submits current password and new password from account security settings.
2. **Session Verification:** Backend validates `college_os_session` cookie; extracts `req.user.userId`.
3. **Target Account Resolution:** Server retrieves `users.findById(req.user.userId)`.
4. **Current Password Verification:**
   - Server executes `bcrypt.compare(currentPassword, user.passwordHash)`.
   - If mismatch: increment failed password change counter and return `401 UNAUTHORIZED` (`INVALID_CURRENT_PASSWORD`).
5. **New Password Validation:**
   - Server verifies that new password meets institutional complexity criteria.
   - Server checks that new password is not identical to current password (`newPassword !== currentPassword`).
6. **Cryptographic Storage & Update:**
   - Server hashes new password using `bcrypt` (salt rounds $\ge 12$).
   - Atomically updates `users.passwordHash` and `users.updatedAt = new Date()`.
   - Logs immutable audit event `AUTH_PASSWORD_CHANGED_AUTHENTICATED`.
7. **Session Handling & Response:** Returns `200 OK` with confirmation message. (See Section 6 for session revocation policies).

### 4.3 Comprehensive Password Reset & Change Flowchart

```mermaid
flowchart TD
    subgraph Workflow_A["Workflow A: Forgot Password (Unauthenticated)"]
        A1["User opens /auth/forgot-password"] --> A2["Submits Identifier + Official Email"]
        A2 --> A3["Server: Authoritative Account Lookup"]
        A3 --> A4{"Account Found & ACTIVE?"}
        A4 -- "No / INVITED / SUSPENDED" --> A5["Dummy Delay -> Return Generic Dispatched Message"]
        A4 -- "Yes" --> A6["Generate 6-Digit OTP & Compute HMAC-SHA256"]
        A6 --> A7["Save Challenge { purpose: PASSWORD_RESET, isConsumed: false }"]
        A7 --> A8["Dispatch OTP to Official College Email"]
        A8 --> A9["User Enters 6-Digit OTP"]
        A9 --> A10{"Verify OTP & Window"}
        A10 -- "Invalid / Expired / Max Attempts" --> A11["Return 401 / 410 / 429 Error"]
        A10 -- "Valid Match" --> A12["Issue Signed Reset Ticket { challengeId, userId, purpose }"]
        A12 --> A13["User Enters New Password"]
        A13 --> A14["MongoDB Transaction: Atomic isConsumed: false -> true"]
        A14 -- "Replay / Already Consumed" --> A15["Abort: 409 (CHALLENGE_ALREADY_CONSUMED)"]
        A14 -- "Success" --> A16["Hash Password (bcrypt >= 12) & Update users.passwordHash"]
        A16 --> A17["Audit Log: AUTH_PASSWORD_RESET_COMPLETED"]
        A17 --> A18["Return 200 OK -> Client directs to /auth/student or /auth/staff/login"]
    end

    subgraph Workflow_B["Workflow B: Change Password (Authenticated)"]
        B1["User visits Security Settings"] --> B2["Submits Current Password + New Password"]
        B2 --> B3["Server: Authenticate Session (college_os_session)"]
        B3 --> B4["Resolve userId from Server Session Context"]
        B4 --> B5["Execute bcrypt.compare(currentPassword, user.passwordHash)"]
        B5 -- "Mismatch" --> B6["Return 401 (INVALID_CURRENT_PASSWORD)"]
        B5 -- "Match" --> B7{"Validate New Password Policy"}
        B7 -- "Weak / Identical to Old" --> B8["Return 400 (WEAK_PASSWORD / PASSWORD_REUSE)"]
        B7 -- "Valid Policy" --> B9["Hash New Password (bcrypt >= 12)"]
        B9 --> B10["Update users.passwordHash in Database"]
        B10 --> B11["Audit Log: AUTH_PASSWORD_CHANGED_AUTHENTICATED"]
        B11 --> B12["Return 200 OK -> Password Updated Successfully"]
    end
```

---

## 5. Security Architecture & Recovery Challenge Controls

### 5.1 Keyed HMAC Protection for Low-Entropy OTP
In accordance with the security architecture established in `AUTH-02` and `AUTH-04`:
- **Low-Entropy Threat Model:** A 6-digit numeric OTP has an entropy space of $10^6$ combinations. Storing raw or basic SHA-256 hashes enables rapid offline dictionary recovery if database backups are exfiltrated.
- **Keyed HMAC Design (Proposed Default):** The server computes:
  $$\text{otpHash} = \text{HMAC-SHA256}(\text{rawOtp}, K_{\text{otp}})$$
  where $K_{\text{otp}}$ is an externally managed server secret stored in environment variables or KMS.
- **Verification:** Verification executes constant-time equality check `crypto.timingSafeEqual`.
- **Plaintext Discard:** Plaintext OTPs are never logged, persisted, or returned in API responses.

### 5.2 Strict Challenge Separation & Purpose Binding
- **Purpose Binding:** The challenge explicitly defines `purpose: "PASSWORD_RESET"`.
- **Cross-Workflow Defense:** An OTP or challenge generated for student account activation (`AUTH-02`) or staff account activation (`AUTH-04`) is strictly rejected by the password reset endpoints.
- **Challenge Ticket Binding:** The short-lived Reset Authorization Ticket issued upon OTP verification embeds:
  ```json
  {
    "sub": "65f2a1b9c0a1b2c3d4e5f6a1",
    "challengeId": "65f2c8a1b0a1b2c3d4e5f777",
    "purpose": "PASSWORD_RESET_COMPLETE",
    "iat": 1711500000,
    "exp": 1711500900
  }
  ```
- **Atomic Replay Prevention:** The password reset completion endpoint checks and sets `isConsumed: true` in an atomic MongoDB transaction. Replay of an authorization ticket fails immediately with `409 CONFLICT` (`CHALLENGE_ALREADY_CONSUMED`).

### 5.3 Throttling & Proposed Numeric Defaults
The following controls protect password reset against brute-force and credential flooding:
- **Locked SOT Requirements:** Password reset must use time-bound OTP verification, single-use challenge consumption, and attempt rate limiting (SOT §6.7, §16).
- **Proposed Numeric Defaults (Requiring Institutional Confirmation):**
  - **OTP Length:** 6 numeric digits (`[0-9]{6}`).
  - **OTP Expiration Window:** 10 minutes (`600` seconds).
  - **Resend Cooldown:** 60 seconds mandatory wait between OTP dispatches.
  - **Maximum Failed OTP Verification Attempts:** 5 attempts before challenge invalidation.
  - **Reset Authorization Ticket Validity:** 15 minutes (`900` seconds).
  - **IP-Level Throttling:** Maximum 5 reset initiation requests per IP per hour.
  - **Account-Level Throttling:** Maximum 3 OTP requests per account per 15 minutes.

---

## 6. Password Policy & Session Revocation Behavior

### 6.1 Unified Password Security Criteria
To preserve institutional security integrity without confusing students and staff, College OS enforces **one identical password complexity policy** across all account types (consistent with `AUTH-02`, `AUTH-03`, `AUTH-04`, and `AUTH-05`):
- **Minimum Length:** 8 characters (max 128 characters).
- **Character Composition (All 4 Required):**
  1. At least one uppercase Latin letter (`[A-Z]`).
  2. At least one lowercase Latin letter (`[a-z]`).
  3. At least one numeric digit (`[0-9]`).
  4. At least one special character (`[@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]`).
- **Cryptographic Storage:** Hashed server-side using `bcrypt` with salt rounds $\ge 12$ (exceeding SOT §6.7 minimum of $\ge 10$).

### 6.2 Session Behavior After Password Reset or Change
The Feature Inventory records session revocation after password reset as a pending decision. The architectural behavior is structured as follows:

1. **Current SOT §17 Architecture:**
   - Sessions are represented by signed JWTs stored in the HttpOnly cookie `college_os_session`.
   - When an unauthenticated password reset occurs, the user does not possess an active session.
2. **Session Revocation Policy (Proposed Security Recommendation):**
   - **Upon Unauthenticated Password Reset (Workflow A):** All existing issued sessions for that user account should be revoked immediately to protect against account takeover.
   - **Upon Authenticated Password Change (Workflow B):** All *other* active sessions should be invalidated, while the user's current session may optionally remain valid.
3. **Implementation Mechanism Note:**
   - Because the platform uses stateless JWT cookies without an active Redis store in Core MVP, session invalidation across distributed requests is evaluated in `AUTH-07` (e.g. via an authoritative `passwordChangedAt` timestamp check in `users` compared against token `iat`).
   - *This mechanism remains an open architectural decision for `AUTH-07`; no unapproved caching layers or denylists are assumed here.*

---

## 7. Account Lifecycle Behavior

| Lifecycle State | Forgot Password (Workflow A) | Change Password (Workflow B) | Architectural Rule & Impact |
| :--- | :--- | :--- | :--- |
| **`ACTIVE`** | Permitted | Permitted | Standard operational flow. |
| **`INVITED`** | **Blocked** | **Blocked** | Unactivated accounts possess no password; recovery returns generic response. User must complete activation via `AUTH-02` or `AUTH-04`. |
| **`SUSPENDED`** | **Blocked** | **Blocked** | Accounts under administrative hold cannot reset passwords or recover access. Reset does not reactivate accounts. |
| **`GRADUATED`** | Permitted | Permitted | Graduated students may reset passwords to access their read-only academic transcripts and portfolio; write access remains strictly blocked. |
| **`RELIEVED` (Staff)** | **Blocked** | **Blocked** | Offboarded staff cannot reset credentials or access institutional services. |

---

## 8. Proposed API Contracts (Documentation Proposals)

> [!NOTE]
> The following API specifications are **proposed architectural REST contracts** designed for backend implementation. They do not represent existing active endpoints in the repository.

### 8.1 `POST /api/v1/auth/forgot-password/initiate` (Proposed)
Initiates unauthenticated password recovery by validating account identity and dispatching an OTP.

- **Authentication:** Public (Unauthenticated)
- **Request Headers:**
  ```http
  Content-Type: application/json
  ```
- **Request Body:**
  ```json
  {
    "identifier": "22CS087",
    "email": "aarav.sharma@csmu.edu.in"
  }
  ```
- **Validation:**
  - `identifier`: Required string (Enrollment Number or Employee ID), trimmed.
  - `email`: Required string, valid email syntax, lowercase.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "maskedEmail": "a***a@csmu.edu.in",
      "cooldownSeconds": 60,
      "expiresInSeconds": 600,
      "message": "If an eligible account matches these details, a verification code has been dispatched."
    }
  }
  ```
- **Error Responses:**
  - `400 BAD_REQUEST`: `{ "code": "VALIDATION_FAILED", "message": "Identifier and official email are required." }`
  - `429 TOO_MANY_REQUESTS`: `{ "code": "RATE_LIMITED", "message": "Too many reset attempts. Please wait before requesting another code." }`

---

### 8.2 `POST /api/v1/auth/forgot-password/verify-otp` (Proposed)
Verifies the submitted reset OTP and returns a signed Reset Authorization Ticket.

- **Authentication:** Public (Unauthenticated)
- **Request Body:**
  ```json
  {
    "identifier": "22CS087",
    "otp": "849201"
  }
  ```
- **Validation:**
  - `identifier`: Required string.
  - `otp`: Required string matching `/^\d{6}$/`.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "resetTicket": "eyJhbGciOiJIUzI1NiIsIn...",
      "expiresInSeconds": 900,
      "message": "Verification code accepted. Please configure your new password."
    }
  }
  ```
- **Common Error Responses:**
  - `400 BAD_REQUEST`: `{ "code": "INVALID_OTP_FORMAT", "message": "OTP must be a 6-digit number." }`
  - `401 UNAUTHORIZED`: `{ "code": "INVALID_OTP", "message": "Invalid verification code. Please check and try again." }`
  - `410 GONE`: `{ "code": "OTP_EXPIRED", "message": "Verification code has expired. Please request a new code." }`
  - `429 TOO_MANY_REQUESTS`: `{ "code": "MAX_ATTEMPTS_EXCEEDED", "message": "Maximum verification attempts exceeded. Challenge invalidated." }`

---

### 8.3 `POST /api/v1/auth/forgot-password/complete` (Proposed)
Atomically sets the new password using the Reset Authorization Ticket.

- **Authentication:** Bearer token (Reset Authorization Ticket)
- **Request Headers:**
  ```http
  Authorization: Bearer <resetTicket>
  Content-Type: application/json
  ```
- **Request Body:**
  ```json
  {
    "password": "NewSecurePassword@2026",
    "confirmPassword": "NewSecurePassword@2026"
  }
  ```
- **Validation:**
  - `password`: Required, min 8 chars, meets all 4 character criteria.
  - `confirmPassword`: Must match `password` identically.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "passwordUpdated": true,
      "redirectTo": "/auth/student",
      "message": "Password successfully updated. Please sign in with your new credentials."
    }
  }
  ```
- **Common Error Responses:**
  - `400 BAD_REQUEST`: `{ "code": "WEAK_PASSWORD", "message": "Password does not meet institutional complexity criteria." }`
  - `400 BAD_REQUEST`: `{ "code": "PASSWORDS_DO_NOT_MATCH", "message": "Passwords do not match." }`
  - `401 UNAUTHORIZED`: `{ "code": "INVALID_RESET_TICKET", "message": "Reset ticket is invalid or expired." }`
  - `409 CONFLICT`: `{ "code": "CHALLENGE_ALREADY_CONSUMED", "message": "Password reset challenge has already been consumed." }`

---

### 8.4 `POST /api/v1/auth/change-password` (Proposed - Authenticated)
Allows an already authenticated user to rotate their private password.

- **Authentication:** Required (Valid `college_os_session` cookie)
- **Request Headers:**
  ```http
  Content-Type: application/json
  ```
- **Request Body:**
  ```json
  {
    "currentPassword": "OldPassword@2026",
    "newPassword": "NewSecurePassword@2026",
    "confirmPassword": "NewSecurePassword@2026"
  }
  ```
- **Validation:**
  - `currentPassword`: Required string.
  - `newPassword`: Required string, meets complexity rules, different from `currentPassword`.
  - `confirmPassword`: Matches `newPassword`.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "passwordChanged": true,
      "message": "Your password has been changed successfully."
    }
  }
  ```
- **Common Error Responses:**
  - `400 BAD_REQUEST`: `{ "code": "WEAK_PASSWORD", "message": "New password does not meet complexity criteria." }`
  - `400 BAD_REQUEST`: `{ "code": "PASSWORD_REUSE", "message": "New password must be different from your current password." }`
  - `401 UNAUTHORIZED`: `{ "code": "INVALID_CURRENT_PASSWORD", "message": "Current password is incorrect." }`
  - `401 UNAUTHORIZED`: `{ "code": "UNAUTHENTICATED", "message": "Valid session required to change password." }`
  - `403 FORBIDDEN`: `{ "code": "ACCOUNT_SUSPENDED", "message": "Suspended accounts cannot change passwords." }`

---

## 9. Cross-Cutting Concerns

### 9.1 Auditing & Security Logging (SOT §6.8, §16, §18)
All password changes and resets write immutable records to `auditLogs`:
```typescript
{
  actorUserId: user._id,
  actorRole: user.role,
  action: isSelfServiceReset ? "AUTH_PASSWORD_RESET_COMPLETED" : "AUTH_PASSWORD_CHANGED_AUTHENTICATED",
  targetResourceId: user._id,
  targetModel: "users",
  details: {
    workflow: isSelfServiceReset ? "UNAUTHENTICATED_OTP_RESET" : "AUTHENTICATED_CHANGE",
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"]
  },
  timestamp: new Date()
}
```
Under no circumstances may plaintext passwords, password hashes, or raw OTP codes be written to application logs or console output.

---

## 10. Architectural Do's and Don'ts

| Do | Don't |
| :--- | :--- |
| **Do** require time-bound OTP verification to the official college email for unauthenticated password resets. | **Don't** allow password resets using arbitrary self-reported contacts or usernames. |
| **Do** verify `currentPassword` using `bcrypt.compare` during authenticated password changes. | **Don't** accept a user ID parameter from client payloads to change another person's password. |
| **Do** use keyed HMAC (`HMAC-SHA256`) for low-entropy 6-digit OTP verification. | **Don't** store or log plaintext OTPs, and don't rely on basic unsalted SHA-256 hashes. |
| **Do** separate OTP challenges by purpose (`PASSWORD_RESET` vs `STAFF_ACCOUNT_ACTIVATION`). | **Don't** permit an activation OTP or ticket to be reused for password reset. |
| **Do** consume reset challenges atomically using database transactions (`isConsumed: false` $\to$ `true`). | **Don't** assume stateless tokens self-invalidate merely upon document deletion. |
| **Do** redirect users to their role-appropriate login portal after resetting credentials. | **Don't** automatically log the user in or issue an authenticated session upon reset completion. |

---

## 11. Acceptance Criteria & Test Scenarios

### 11.1 Acceptance Criteria
- [ ] **AC-1:** Active students can initiate and complete password recovery using Enrollment Number and official college email &rarr; routed to `/auth/student`.
- [ ] **AC-2:** Active staff (Faculty, HOD, Principal, VP, Admin) can initiate and complete password recovery using Employee ID and official email &rarr; routed to `/auth/staff/login`.
- [ ] **AC-3:** Authenticated users can change their password from security settings; requires valid current password and enforces complexity rules.
- [ ] **AC-4:** Unauthenticated reset requests for unprovisioned identifiers return generic responses without disclosing account existence.
- [ ] **AC-5:** Unactivated accounts (`INVITED`) cannot reset passwords; recovery attempts fail gracefully and direct user to activation.
- [ ] **AC-6:** Suspended accounts (`SUSPENDED`) cannot reset or change passwords; suspension is strictly enforced.
- [ ] **AC-7:** Graduated accounts (`GRADUATED`) can reset/change passwords to maintain read-only archive access; no write elevation is granted.
- [ ] **AC-8:** OTP is time-bound (10 min proposed default), single-use, account-bound, and protected by attempt limits (max 5 attempts).
- [ ] **AC-9:** Activation challenge tokens (`AUTH-02` / `AUTH-04`) are strictly rejected by password reset endpoints.
- [ ] **AC-10:** Replay of Reset Authorization Tickets is prevented atomically (`CHALLENGE_ALREADY_CONSUMED`).
- [ ] **AC-11:** Passwords are cryptographically hashed using `bcrypt` (salt rounds $\ge 12$).
- [ ] **AC-12:** All password resets and changes write immutable records to `auditLogs`.

### 11.2 Positive Test Scenarios
1. **Student Forgot Password:** Enrolled student submits Enrollment Number + email &rarr; receives OTP &rarr; verifies OTP &rarr; submits new password &rarr; receives 200 OK; can now log in via `/auth/student` with new password.
2. **Faculty Forgot Password:** Faculty member submits Employee ID + email &rarr; completes OTP handshake &rarr; sets new password &rarr; receives 200 OK; can now log in via `/auth/staff/login`.
3. **Authenticated Student Password Change:** Signed-in student visits `/student/settings/security` &rarr; submits correct current password and compliant new password &rarr; receives 200 OK.
4. **Authenticated Staff Password Change:** Signed-in staff member submits correct current password and compliant new password &rarr; receives 200 OK.
5. **Graduated Student Reset:** Graduated student resets password via OTP &rarr; logs in; session retains read-only archive status.

### 11.3 Negative & Security Test Scenarios
1. **Unprovisioned Account Reset:** Attacker submits non-existent identifier `ZZ-9999` &rarr; receives generic dispatched response after dummy delay; no email is sent; no enumeration occurs.
2. **Mismatched Contact:** Submitting valid student ID with another user's email &rarr; receives generic response; challenge is not generated.
3. **Incorrect Reset OTP:** Submitting wrong 6-digit code &rarr; returns `401 UNAUTHORIZED` (`INVALID_OTP`); attempt counter increments.
4. **Expired Reset OTP:** Submitting OTP after 10-minute expiry &rarr; returns `410 GONE` (`OTP_EXPIRED`).
5. **Brute-Force OTP Throttling:** Submitting 5 incorrect OTP guesses &rarr; 6th attempt returns `429 TOO_MANY_REQUESTS` (`MAX_ATTEMPTS_EXCEEDED`); challenge is invalidated.
6. **Cross-Purpose Challenge Injection:** Attacker intercepts an `AUTH-02` activation ticket and submits it to `POST /api/v1/auth/forgot-password/complete` &rarr; returns `401 UNAUTHORIZED` (`INVALID_RESET_TICKET`).
7. **Replay of Reset Ticket:** Attacker re-submits an already-consumed reset ticket &rarr; returns `409 CONFLICT` (`CHALLENGE_ALREADY_CONSUMED`).
8. **Unactivated Account Recovery:** User submits identifier for account in `INVITED` state &rarr; returns generic response; password update fails.
9. **Suspended Account Recovery:** User submits identifier for account in `SUSPENDED` state &rarr; reset is blocked.
10. **Authenticated Change with Wrong Current Password:** User submits incorrect current password &rarr; returns `401 UNAUTHORIZED` (`INVALID_CURRENT_PASSWORD`).
11. **Weak New Password:** Submitting password with fewer than 8 characters or missing special characters &rarr; returns `400 BAD_REQUEST` (`WEAK_PASSWORD`).
12. **Horizontal Privilege Escalation in Change Password:** Authenticated user submits `{ "userId": "<otherUser>", "newPassword": "..." }` &rarr; server ignores payload `userId`, binds strictly to session context.

---

## 12. Dependencies & Decision Log

### 12.1 Upstream Dependencies
- **`AUTH-01 — Institutional User Provisioning`:** Creates user records and initial lifecycle status.
- **`AUTH-02 / AUTH-04 — Account Activation`:** Establishes initial credentials and moves accounts to `ACTIVE`.
- **`AUTH-03 / AUTH-05 — Student / Staff Login`:** Authenticates users using passwords maintained here.
- **`SHARED-01 — User Identity & Profile Foundation`:** Governs user and profile collections.
- **`SHARED-02 — Roles & Permissions (RBAC)`:** Defines role permissions and access scopes.

### 12.2 Downstream Dependents
- **`AUTH-07 — Session, Logout & Route Protection`:** Validates session cookies and handles session revocation policies.
- **`STU-07 — Student Profile & Settings`:** Houses `/student/settings/security` interface.

### 12.3 Decision Log: Resolved vs. Open vs. UI Gaps
- **Resolved Requirements (SOT §6.0, §6.7, §7, §16.0):**
  - Self-service password recovery via verified college email and OTP; no administrative password maintenance.
  - Strict purpose binding preventing reuse of activation OTPs for password resets.
  - Password complexity criteria identical across all user roles.
  - Current-password verification mandatory for authenticated password changes.
  - Atomic challenge consumption enforcing one-time use.
- **Documented Open Decisions (Per Feature Inventory & SOT):**
  - *Session Revocation Behavior:* Whether all active sessions should be revoked after an unauthenticated reset is recommended as a security best practice, but remains an open implementation detail to be finalized in `AUTH-07`.
  - *Suspended Account Password Reset:* Whether a suspended account may reset credentials while remaining suspended, or whether resets are fully blocked during suspension, is preserved as an open governance decision.
  - *Proposed Numeric Defaults:* 6-digit OTP, 10-minute expiry, 60s resend cooldown, and 5-attempt limit are proposed defaults requiring institutional confirmation.
- **Existing UI Gaps in Repository:**
  - `frontend/components/auth/ForgotPasswordPage.jsx` uses hardcoded demo OTP (`849201`) and client-side simulation. Must be connected to `/api/v1/auth/forgot-password/*`.
  - `frontend/components/settings/security/PasswordManagementCard.jsx` simulates password updates with a toast message. Must be connected to `POST /api/v1/auth/change-password`.
  - Faculty settings (`/faculty/settings`) currently lacks a dedicated change-password UI component.

---

## 13. Traceability Matrix

| SOT Section | Project Plan Section | Feature Inventory ID | Verification Method |
| :--- | :--- | :--- | :--- |
| SOT §6.7 (Password Ownership & Privacy) | Plan §6.3 (Security) | `AUTH-06` | Security Test: Self-Service Password Reset via OTP & Zero Plaintext |
| SOT §6.2 / §6.3 (OTP Verification) | Plan §6.2 (Verification) | `AUTH-06` | Integration Test: Purpose-Bound OTP Verification & Atomic Consumption |
| SOT §6.8 (Account Lifecycle Machine) | Plan §6.2 (Lifecycle) | `AUTH-06` | State Machine Test: Blocking Invited and Suspended Accounts |
| SOT §16.1 (`users.passwordHash`) | Plan §16.1 (Data Model) | `AUTH-06` | Cryptographic Test: Bcrypt Hashing ($\ge 12$ rounds) Verification |
| SOT §17 (Session Architecture) | Plan §17.1 (Auth Model) | `AUTH-06` / `AUTH-07` | Security Test: Authenticated Password Rotation & Target Binding |
| SOT §22.8 (Authoritative Identity) | Plan §18.1 (RBAC) | `AUTH-06` / `SHARED-01` | Security Test: Rejection of Client-Supplied Identity & Role Claims |

