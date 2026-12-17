# SKIPS UNIVERSITY STUDENT COUNCIL
## Digital Management & Accountability Portal

> **Official Tagline:** *"One Council. Shared Responsibility. Measurable Impact."*  
> **Candidate for President:** Harshil Dani  
> **Faculty Advisor & Mentor:** Arjun Singh Sir (*Managing Faculty, Events & Student Engagement*)

---

## 🏛️ Executive Summary & Presidential Vision

This is a complete, full-stack, enterprise-grade university governance portal designed for the **SKIPS University Student Council**. Engineered as an application-based governance system, it moves student leadership away from ad-hoc event organizing to a structured framework of **transparency, departmental ownership, and continuous accountability**.

### The Core Presidential Statement
> *"I don't want to become President just to lead a team that organizes events. I want to build a council where every individual knows their responsibility, every department has ownership, every event has a purpose, and every effort has an outcome.*  
>  
> *My vision is to move from event-based participation to a system of continuous student engagement and accountability.*  
>  
> *I don't want the council to depend on one President. I want to build a system that continues to function, grow and create impact even when the leadership changes. Because leadership is not about being the person everyone depends on; it's about building a system where everyone knows how to take responsibility."*  
> — **Harshil Dani**, Candidate for President

---

## 🚀 Quick Start Instructions

Both the backend and frontend are already configured and running locally:

### 1. URLs
- **Public Portal & Landing Page:** [http://localhost:5173](http://localhost:5173)
- **Executive Admin Portal:** [http://localhost:5173/admin/dashboard](http://localhost:5173/admin/dashboard)
- **Backend API Health Check:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

### 2. Commands to Run (from Project Root)
```powershell
# 1. Start the Express Backend API (Port 5000)
npm run server

# 2. In a separate terminal, start the React + Vite Frontend (Port 5173)
npm run client
```

---

## 🎭 Live Interview Presentation Mode: 1-Click Role Switcher

To ensure a seamless, dazzling demonstration during your interview, a **Live Demo Switcher Bar** is anchored across the executive portal. You can switch between any of the key roles in **one click** without logging out or typing credentials:

| Role | Demo Persona | Title & Scope | Key Permissions |
|---|---|---|---|
| **President** | **Harshil Dani** | College President | Full Council Oversight, Final Approvals, Scorecard Guidance |
| **Vice President** | **Riya Patel** | College Vice President | Operations Monitoring, Delegated Approvals, Task Tracking |
| **Treasurer** | **Siddharth Desai** | College Treasurer | Financial Approvals, Expense Audits, Bill Verification |
| **Department Head** | **Kabir Verma** | Operations Head | Task Assignment, Event Operations, Volunteer Allocation |
| **Faculty Advisor** | **Arjun Singh Sir** | Managing Faculty | Statutory Faculty Oversight, Sanctions, Administrative Audit |
| **Grievance Head** | **Krunal Vora** | College Grievance Head | Confidential Grievance Investigation & Resolution Orders |
| **Student** | **Pooja Jani** | BBA Undergraduate | Event Applications, Volunteer Registry, Grievance Filing |

*Standard Demo Password for manual login:* `password123`

---

## 🏗️ System Architecture & Technology Stack

```
SC/
├── server/                      # Express.js REST API Server
│   ├── src/
│   │   ├── db.js                # Dual Engine DB Manager (MySQL 8.0 + SQLite fallback)
│   │   ├── middleware/auth.js   # JWT & Role-Based Access Control
│   │   ├── routes/              # Modular API Endpoints
│   │   │   ├── auth.js          # Authentication & demo switcher
│   │   │   ├── council.js       # Core council (10), 6 depts, 14 ambassadors
│   │   │   ├── events.js        # Proposals, reviews, volunteers, post-reports
│   │   │   ├── tasks.js         # Delegation, proof uploads, verification
│   │   │   ├── accountability.js# Automated department scorecard calculation
│   │   │   ├── budgets.js       # Event budgets, expenses, category breakdown
│   │   │   ├── grievances.js    # Confidential tickets & tracking
│   │   │   ├── announcements.js # Broadcasts with target audience filters
│   │   │   ├── meetings.js      # Agendas, minutes, monthly department reports
│   │   │   └── feedback.js      # Public feedback & council applications
│   │   └── index.js             # Server entrypoint
│   ├── database/
│   │   ├── schema.sql           # Production MySQL 8.0 schema (24+ normalized tables)
│   │   ├── seedData.js          # Rich seed data for SKIPS University
│   │   └── skips_council.db     # Active SQLite database file
│   ├── .env                     # Server environment variables
│   └── .env.example
├── client/                      # React 18 + Vite + Tailwind CSS Single Page Application
│   ├── src/
│   │   ├── context/AuthContext.jsx # Auth & live demo switching
│   │   ├── components/
│   │   │   ├── common/          # Navbar, Footer, AdminSidebar, AdminHeader, Modal, Badge, StatCard
│   │   │   └── charts/          # Recharts visualizations (Performance, Tasks, Budgets)
│   │   ├── pages/
│   │   │   ├── public/          # 12 Public pages (Home, About, Structure, Events, Clubs, etc.)
│   │   │   └── admin/           # Executive management modules & accountability dashboards
│   │   └── services/api.js      # Axios client with JWT interceptor
└── package.json                 # Unified runner scripts
```

---

## 🗄️ Database Architecture: 24+ Normalized Tables

The database is designed with complete foreign keys, primary keys, and audit timestamps. The full script is in `server/database/schema.sql`:

1. `roles` (Super Admin, President, VP, Secretary, Treasurer, Grievance Head, Dept Head, Dept Member, Ambassador, Faculty Advisor, Student)
2. `users` (Authentication, hashed passwords, courses, semesters, contact)
3. `council_positions` (Core Council 10 members + Advisor)
4. `departments` (Operations, Digital Ops, PR, Marketing, Tech, Creatives)
5. `department_members` (4 Heads per department + Members with performance scores)
6. `course_ambassadors` (14 Ambassadors across PGDM, BBA, MBA, BTech, MSCIT, IMSCIT, BCA)
7. `events` (SKIPS Ramzat, OORJA, Mismatch Day, Freshers, Farewell)
8. `event_applications` (Structured proposals with IDs e.g. `APP-2026-001`)
9. `event_approvals` (Multi-stage sign-off audit trail with reviewer comments)
10. `event_volunteers` (Volunteer sign-ups with preferred wings and attendance)
11. `event_tasks` (Phased event tasks: Before, During, After)
12. `tasks` (Department tasks with code e.g. `TSK-OPS-101`, priority, deadlines)
13. `task_history` (Audit log of who created, submitted proof, and verified tasks)
14. `event_reports` (Mandatory Post-Event Reports with actual spend vs budget, challenges, and solutions)
15. `budgets` (Proposed vs approved amounts and faculty sign-off)
16. `expenses` (Line-item expenditure with category and vendor details)
17. `grievances` (Confidential student concerns with unique tracking IDs e.g. `GRV-2026-101`)
18. `announcements` (Broadcast notices with audience targeting)
19. `meetings` (Meeting schedules and agendas)
20. `meeting_attendance` (Roll call of council attendees)
21. `meeting_minutes` (Action points, summaries, and binding decisions)
22. `monthly_reports` (Department monthly accountability reviews)
23. `student_feedback` (Course-wise student feedback submissions)
24. `student_clubs` (Tradition Harvesters, Ranbhoomi Club, Social Sensitizers Club, Abhivyakti Club)

---

## 🌟 Major Functional Workflows Implemented

### 1. The President's Accountability Framework & Scorecard
- **The 5 Principles:** Clear Ownership, Defined Deadlines, Transparent Tracking, Measurable Outcomes, Continuous Improvement.
- **Automated Scorecard:** Real-time composite score based on:
  - On-time completion rate (30%)
  - Total tasks completed (25%)
  - Monthly report filing compliance (20%)
  - Event execution performance (15%)
  - Team member performance rating (10%)
- **Support Needed Alerts:** Proactively flags departments requiring presidential guidance before bottlenecks escalate.

### 2. Application-Based Event Management System
- Every event proposal begins with an application detailing objectives, target audience, budget, resources, and execution plan.
- **Workflow:** `Department Proposal` → `President/VP Review` → `Treasurer Budget Audit` → `Faculty Advisor Sanction` → `Approved for Execution`.

### 3. Event Execution & Mandatory Post-Event Report
- **Before:** Readiness checklist, volunteer allocations, security permissions.
- **During:** Live gate check-in, real-time turnout tracking.
- **After:** Mandatory Post-Event Report (actual attendance, actual spend vs budget variance, challenges faced, solutions implemented, future suggestions).
- **Rule:** The event cannot be marked completed without this report!

### 4. Task Management & Evidence Verification
- Delegated tasks contain codes (`TSK-OPS-101`), priorities (`Critical`, `High`, `Medium`, `Low`), and deadlines.
- Members upload completion proof links and execution notes.
- Department Heads and President verify deliverables before closing.
- Overdue tasks are dynamically highlighted in red.

### 5. Confidential Grievance Portal & Live Ticket Tracking
- Students submit concerns (Event-Related, Management, Welfare, Infrastructure).
- System assigns a unique ticket ID (`GRV-2026-XXX`).
- Public tracker allows students to view investigation progress without exposing confidential notes.
- Grievance Head records official resolution orders.

### 6. Treasurer & Financial Management
- Ledger tracking approved allocations vs actual line-item expenses.
- Category breakdowns (Sound & Stage, Venue, Logistics, Refreshments, Prizes, Tech).
- Live budget utilization percentages and surplus calculations.

---

## 🎤 Interview Presentation Strategy

When presenting this project to the panel tomorrow, follow this structured narrative:

1. **The Problem:** Many student councils organize vibrant events, but lack systematic tracking, post-event accountability, and continuity between academic years.
2. **The Solution:** A centralized digital governance portal built on the 5 Principles of Ownership and Accountability.
3. **Live Demonstration:**
   - Open **Executive Dashboard** ([http://localhost:5173/admin/dashboard](http://localhost:5173/admin/dashboard)) to show the executive KPI command center.
   - Click **Accountability Scorecard** ([http://localhost:5173/admin/accountability](http://localhost:5173/admin/accountability)) to present the automated department scoring and support alerts.
   - Use the **Demo Switcher** at the top to switch to **Treasurer (Siddharth Desai)** and show the financial module with actual receipts.
   - Switch to **Faculty Advisor (Arjun Singh Sir)** to demonstrate faculty approval sign-offs.
   - Show the **Mandatory Post-Event Report** on SKIPS Ramzat Garba to prove that events require verified retrospective reporting before being marked complete.
4. **Closing Statement:** Deliver the presidential quote: *"A Student Council should not be measured only by the number of events it organizes, but by the responsibility it takes, the students it represents, the systems it builds and the impact it creates."*
