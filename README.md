# CampusConnect — College Technical Event Management System

A full-stack, responsive College Event Management System built with **React.js**, **Node.js**, **Express.js**, and **MySQL**.

Multiple college departments can publish technical events, admins review and manage campus operations, students discover and register with signed **QR Code entry passes**, coordinators verify **QR Code attendance** live via webcam or manual code, and students download **verifiable PDF certificates** with embedded verification QR codes.

---

## Key Features

- **Student Login & Registration**: Secure JWT authentication with `bcryptjs` password hashing, roll number/department capture, profile editing, and password change.
- **Event Listings & Details**: Responsive discovery portal with search, department, category, mode, fee, and status filters, live seat fill bars, highlights, rules, and coordinator contacts.
- **Event Registration**: Atomic MySQL transactions enforcing capacity limits and duplicate prevention, generating HMAC-SHA256 signed QR entry passes.
- **My Registrations**: Student portal with tabbed views (*Upcoming Passes*, *Attended*, *Certificates*, *Cancelled*), printable QR pass modal, ticket cancellation, and direct PDF certificate downloads.
- **Department Coordinator Dashboard**: Publish/edit/delete department events, view participants with search and CSV export, **live QR Code Attendance Scanner** (`html5-qrcode` camera + manual ticket fallback) with instant feedback & audit logs, and one-click **bulk certificate generation**.
- **Admin Dashboard**: Campus-wide KPIs and Recharts analytics (registrations & attendance by department), event approval workflow (Approve / Reject / Feature), department CRUD, user & role management (promote students to coordinators), and certificates registry.
- **Certificate Generation & Verification**: Server-side landscaped PDF certificates built with `pdfkit` featuring institutional branding, signatures, Certificate ID, and an embedded QR code linking to the public `/verify/:code` portal.

---

## Project Structure

```text
d:\hexora\
├── database/
│   └── schema.sql            # MySQL 8+ normalized relational schema
├── server/                   # Node.js + Express.js + MySQL2 API
│   ├── .env.example
│   ├── .env
│   └── src/
│       ├── config/           # env & mysql2 connection pool
│       ├── db/               # init.js & idempotent seedData.js
│       ├── middleware/       # JWT auth, RBAC, centralized error handler
│       ├── routes/           # auth, departments, events, registrations, attendance, certificates, dashboard
│       ├── utils/            # HMAC QR signing & PDFKit certificate generator
│       └── index.js
└── client/                   # React 18 + Vite + Tailwind CSS
    └── src/
        ├── components/       # Navbar, Footer, EventCard, QrPassModal, EventFormModal, ProtectedRoute
        ├── context/          # AuthContext
        ├── lib/              # Axios API client & formatting helpers
        └── pages/            # Home, Events, EventDetail, Login, Register, MyRegistrations,
                              # CoordinatorDashboard, AdminDashboard, VerifyCertificate, Profile
```

---

## Prerequisites

- **Node.js** 18+ (tested on Node 24)
- **MySQL** 8.0+ (or MariaDB 10.6+ / XAMPP MySQL)

---

## Setup & Running Locally

### 1. Install Dependencies

```powershell
npm.cmd --prefix server install
npm.cmd --prefix client install
```

### 2. Configure MySQL Environment

Edit `server/.env` (copied from `server/.env.example`) to match your local MySQL credentials:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campusconnect
```

### 3. Initialize Schema & Seed Demo Data

Make sure your MySQL server is running, then run:

```powershell
npm.cmd run db:init
```

This creates the `campusconnect` database, applies `database/schema.sql`, and seeds:
- 6 college departments (`CSE`, `AIDS`, `ECE`, `MECH`, `IT`, `EEE`)
- Demo Admin, Department Coordinators, and Students
- 9 realistic technical events (upcoming, completed, and pending admin approval)
- Sample registrations, signed QR passes, verified attendance logs, and certificates

### 4. Start Backend & Frontend

In Terminal 1 (API Server on `http://localhost:5000`):
```powershell
npm.cmd run dev:server
```

In Terminal 2 (React Client on `http://localhost:5173`):
```powershell
npm.cmd run dev:client
```

Open **http://localhost:5173** in your browser.

---

## Demo Accounts (Seeded by `db:init`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@campusconnect.edu` | `Admin@123` |
| **Coordinator (CSE)** | `cse.coordinator@campusconnect.edu` | `Coord@123` |
| **Coordinator (AI&DS)** | `aids.coordinator@campusconnect.edu` | `Coord@123` |
| **Student** | `student@campusconnect.edu` | `Student@123` |

*Sample Certificate ID to test `/verify`:* `CN26-2026-AARAV01`

---

## Core API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & MySQL connectivity status |
| `POST` | `/api/auth/register` | Public | Student registration |
| `POST` | `/api/auth/login` | Public | Sign in (Student / Coordinator / Admin) |
| `GET` | `/api/events` | Public / Auth | Filterable technical event listings |
| `POST` | `/api/events` | Coordinator / Admin | Publish new event |
| `PATCH` | `/api/events/:id/approval` | Admin | Approve, reject, or feature event |
| `POST` | `/api/registrations` | Authenticated | Atomic event registration + signed QR pass |
| `GET` | `/api/registrations/my` | Authenticated | Current user's registrations & QR data |
| `GET` | `/api/registrations/event/:id/export` | Coordinator / Admin | Export event participants as CSV |
| `POST` | `/api/attendance/scan` | Coordinator / Admin | Verify signed QR token or ticket code |
| `POST` | `/api/certificates/issue-bulk` | Coordinator / Admin | Bulk issue certificates to attendees |
| `GET` | `/api/certificates/verify/:code` | Public | Verify certificate authenticity |
| `GET` | `/api/certificates/download/:code` | Public / Auth | Stream generated PDF certificate |
| `GET` | `/api/dashboard/admin/overview` | Admin | Campus analytics & pending queue |
| `GET` | `/api/dashboard/coordinator/overview` | Coordinator / Admin | Department metrics & recent scans |
