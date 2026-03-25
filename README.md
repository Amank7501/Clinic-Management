# 🏥 Clinic Management SaaS

A full-stack **Clinic Management System** built using **React (Vite)** and **Node.js (Express)** with **PostgreSQL + Prisma**.

This application enables clinics to efficiently manage:
- Appointments (time-slot based)
- Doctors & staff
- Patients
- Billing & prescriptions
- Real-time notifications

---

## ✨ Key Features

### 🔐 Authentication & RBAC
- JWT-based authentication
- Secure password hashing (bcrypt)
- Role-based access control (RBAC)
- Supported roles:
  - Admin (Clinic Owner)
  - Receptionist
  - Doctor
  - Patient

---

### 📅 Time-Slot Scheduling System
- Doctors define availability (weekly templates)
- Dynamic slot generation (lazy generation engine)
- Prevents double booking via DB transactions
- Slot statuses:
  - AVAILABLE
  - BOOKED
  - BLOCKED

---

### 👥 Role-Based Dashboards

#### 🧑‍💼 Admin
- Manage doctors & staff
- View analytics (revenue, utilization)
- Monitor system performance

#### 🧑‍💻 Receptionist
- Book/reschedule appointments
- Manage daily schedule
- Check-in patients
- Handle billing

#### 👨‍⚕️ Doctor
- Set availability
- View schedule (calendar)
- Manage appointments
- Write prescriptions

#### 🧑 Patient
- View appointments
- Access prescriptions
- Receive notifications

---

### 💰 Billing & Payments
- Invoice generation
- Payment tracking (Cash / UPI / Card)
- Revenue insights

---

### 🔔 Real-Time Notifications
- Built with Socket.IO
- Instant updates:
  - Appointment creation
  - Cancellation
  - Reminders

---

### ⚙️ Advanced Scheduling Engine
- Weekly availability templates
- Availability overrides:
  - FULL_DAY_OFF
  - PARTIAL
  - SLOT_BLOCK
- Lazy slot generation (on-demand)
- Idempotent slot creation

---

## 🏗️ Tech Stack

### Frontend
- React (Vite)
- React Router
- React Query

### Backend
- Node.js
- Express.js
- Prisma ORM
- PostgreSQL

### Real-Time
- Socket.IO

---


---

## ⚙️ Environment Setup

### ✅ Prerequisites
- Node.js (v18+)
- PostgreSQL installed & running
- npm or yarn

---

# 🚀 Backend Setup

### 1. Navigate to backend
```bash
cd backend
```
### 2. Install dependencies
```bash
npm install
```
### 3. Create .env file
```bash
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/clinic_management_db"
JWT_SECRET="your_secret_key"
PORT=5001
```
### 4. Setup database
```bash
npx prisma db push
```
### 5. Seed demo data
```bash
node prisma/seed.js
```
### 6. Start backend server
```bash
npm run dev
```
### Backend will run on:
```bash
http://localhost:5001
```
---

# 🚀 Frontend Setup

### 1. Navigate to frontend
```bash
cd frontend
```
### 2. Install dependencies
```bash
npm install
```
### 3. Start frontend
```bash
npm run dev
```
### Frontend will run on:
```bash
http://localhost:5001
```
