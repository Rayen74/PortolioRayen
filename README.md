# Rayen Chaaben — Developer Portfolio & AETHER-01 CMS Platform

A high-performance, cyberpunk-inspired developer portfolio and content management system engineered as a **TypeScript Modular Monolith**. Built with **React 19**, **NestJS**, **Prisma ORM**, **Neon PostgreSQL**, **Neon Object Storage (S3)**, and **Resend Transactional Email**.

---

## 🌟 Key Highlights

- **Dynamic CMS Administration (`/admin`):** Full CRUD for projects, real-time status transitions (`DRAFT`, `PUBLISHED`, `ARCHIVED`), drag-and-drop reordering, and category/technology management without modifying frontend code.
- **Two-Step Email OTP Authentication:** Security gateway combining Argon2id password hashing with a 6-digit cryptographic OTP dispatched via Resend, validated through HMAC-SHA256 constant-time comparison.
- **Strict 1-Hour Absolute Session:** Strict 3600-second session lifetime stored in PostgreSQL and delivered via secure `HttpOnly` cookies. Never extended by page refreshes or activity.
- **Neon Object Storage (S3-Compatible):** 41 project assets (covers & architecture slides) served directly from `portfolio-public` S3 bucket with immutable cache headers.
- **Transactional Contact Dispatch:** Live contact form powered by Resend SDK with honeypot anti-spam protection and database audit trail.
- **AETHER-01 AI Companion (`/api/chat`):** Interactive portfolio companion answering recruiter questions about CV credentials, projects, and architecture.

---

## 🏗️ Architecture & Tech Stack

```text
┌────────────────────────────────────────────────────────────────────────┐
│                   UNIFIED MODULAR MONOLITH (:3000)                     │
│                                                                        │
│   ┌────────────────────────┐              ┌────────────────────────┐   │
│   │   Frontend (React 19)  │              │  Backend (NestJS API)  │   │
│   │  - Public Portfolio    │ ◄──────────► │  - AuthModule (OTP)    │   │
│   │  - Cyberpunk CMS       │              │  - ProjectsModule      │   │
│   │  - InputOtp10 Motion   │              │  - StorageModule (S3)  │   │
│   │  - 3D Visualizer       │              │  - EmailModule (Resend)│   │
│   └────────────────────────┘              │  - ChatModule (AI)     │   │
│                                           │  - CvModule            │   │
│                                           └───────────┬────────────┘   │
└───────────────────────────────────────────────────────┼────────────────┘
                                                        ▼
                                           [ Neon PostgreSQL & S3 ]
```

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion (`motion/react`), `input-otp`, Lucide React
- **Backend:** NestJS 12, Express, Prisma ORM 6, Swagger OpenAPI, class-validator
- **Database & Storage:** Neon Serverless PostgreSQL, Neon Object Storage (AWS S3 SDK v3)
- **Security:** Argon2id, crypto `randomInt`, HMAC-SHA256, HttpOnly/SameSite cookies
- **Email:** Resend Node.js SDK

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js:** v20+ or v24+
- **Database:** Neon PostgreSQL instance
- **Object Storage:** Neon S3 buckets (`portfolio-public`, `portfolio-private`)
- **Email:** Resend API key ([resend.com](https://resend.com))

### 2. Environment Configuration
Create a `.env` file in the root directory:

```env
# Server Runtime
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:5173
API_URL=http://localhost:3000

# Neon PostgreSQL Database
DATABASE_URL="postgresql://user:pass@ep-late-forest...neon.tech/neondb?sslmode=require"

# Admin Initializer
ADMIN_EMAIL=rayene.chaabene.7@gmail.com
ADMIN_INITIAL_PASSWORD=YourStrongPasswordHere

# Session Management (Strict 1 Hour = 3600 seconds)
SESSION_SECRET=your-random-32-byte-hex-session-secret
SESSION_MAX_AGE_SECONDS=3600

# OTP Security (HMAC-SHA256)
OTP_HASH_SECRET=your-dedicated-otp-hmac-secret-here
OTP_EXPIRATION_SECONDS=300
OTP_MAX_ATTEMPTS=5
OTP_RESEND_COOLDOWN_SECONDS=60
OTP_MAX_RESENDS=3

# Neon Object Storage (S3-Compatible)
AWS_ENDPOINT_URL_S3="https://your-branch.storage.c-7.eu-central-1.aws.neon.tech"
AWS_REGION="eu-central-1"
AWS_ACCESS_KEY_ID="your-neon-s3-access-key"
AWS_SECRET_ACCESS_KEY="your-neon-s3-secret-key"
S3_BUCKET_PUBLIC=portfolio-public
S3_BUCKET_PRIVATE=portfolio-private

# Resend Transactional Email
RESEND_API_KEY=re_your_resend_api_key
EMAIL_FROM=onboarding@resend.dev
EMAIL_TO=rayene.chaabene.7@gmail.com
EMAIL_REPLY_TO=rayene.chaabene.7@gmail.com
EMAIL_CONTACT_CONFIRMATION=true

# AI Assistant
GEMINI_API_KEY=
OLLAMA_API_KEY=
```

### 3. Installation & Database Sync
```bash
# Install dependencies
npm install

# Push schema to Neon PostgreSQL
npx prisma db push

# Seed initial projects and admin account
npm run seed
```

### 4. Run Everything in One Command
```bash
npm run dev
```

Visit the application:
- **Public Portfolio:** [http://localhost:3000](http://localhost:3000)
- **Admin Gateway:** [http://localhost:3000/admin](http://localhost:3000/admin)
- **Swagger OpenAPI Docs:** [http://localhost:3000/api/docs](http://localhost:3000/api/docs)

---

## 🔒 Two-Step OTP Authentication Flow

```text
  [ Admin Enters Email + Password ]
                 │
                 ▼
      Argon2id Verification
                 │
                 ▼
  [ Generate 6-Digit Cryptographic OTP ]
                 │
                 ├─► HMAC-SHA256 Hash saved in Neon DB
                 │   (Zero plaintext storage)
                 │
                 └─► Dispatched to Admin Email via Resend
                 │
                 ▼
   [ Admin Enters OTP in InputOtp10 ]
                 │
                 ▼
       Constant-Time Verification
                 │
                 ▼
   [ Strict 1-Hour Session Issued ]
    (Cookie maxAge: 3600s, DB TTL: 3600s)
                 │
                 ▼
         [ CMS Dashboard ]
```

- **Zero Plaintext Storage:** Codes are hashed via server-side HMAC before insertion.
- **Strict Expiry:** Challenges expire in 5 minutes; maximum 5 verification attempts.
- **60s Cooldown:** Enforced between resend attempts (maximum 3 resends per session).
- **Absolute 1-Hour Limit:** Requests do **not** extend the session expiration. When 60 minutes elapse, re-authentication is mandatory.

---

## 📦 Object Storage Verification & Migration

The repository includes non-destructive CLI utilities to verify and synchronize assets with Neon S3:

```bash
# 1. Verify S3 authentication, PutObject, HeadObject, and anonymous read access
npm run storage:check

# 2. Preview asset discovery (dry-run, 0 uploads)
npm run storage:migrate:dry-run

# 3. Execute live upload of all project covers and architecture galleries to S3
npm run storage:migrate
```

---

## 🛠️ Available Scripts

| Script | Command | Purpose |
|---|---|---|
| `dev` | `npm run dev` | Starts unified server with NestJS and Vite HMR on port 3000 |
| `build` | `npm run build` | Compiles production client bundle via Vite |
| `lint` | `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `seed` | `npm run seed` | Seeds database with initial 9 projects and admin user |
| `storage:check` | `npm run storage:check` | Verifies Neon S3 connectivity and public access |
| `storage:migrate` | `npm run storage:migrate` | Migrates local assets to Neon S3 bucket |

---

## 📄 License
Private repository © 2026 Rayen Chaaben. All rights reserved.
