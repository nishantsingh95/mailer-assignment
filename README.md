# 🚀 Bulk Email Sender - React.js & Hono Production-Grade Migration

A high-performance, secure, and visually stunning web application for scheduling, batching, and sending bulk HTML emails from customizable SMTP configurations with personalization tokens.

This project was migrated from a Bun runtime with a vanilla HTML/CSS frontend to a production-ready **Node.js Hono backend** and a modern, modular **React.js (Vite + TypeScript)** frontend.

---

## 📋 Table of Contents
- [Architecture & Tech Stack](#-architecture--tech-stack)
- [Key Features](#-key-features)
- [Getting Started](#-getting-started)
  - [Backend Setup (Node.js Hono)](#1-backend-setup-nodejs-hono)
  - [Frontend Setup (React.js Vite)](#2-frontend-setup-reactjs-vite)
- [API Documentation](#-api-documentation)
- [Personalization & Placeholders](#-personalization--placeholders)

---

## 🏗️ Architecture & Tech Stack

### Backend
- **Hono Router**: Lightweight and modular router running on Node.js using `@hono/node-server`.
- **Database**: SQLite database using the high-performance `better-sqlite3` library.
- **Security**: Argon2 password hashing for users, and HMAC-SHA256 secure signed tokens for cookie sessions (`session_token`).
- **SMTP Engine**: Nodemailer for robust connection verification and campaign transmission.
- **File Processing**: Excel reader (`xlsx`) to parse large recipient lists.

### Frontend
- **React.js**: Modular component architecture using Vite.
- **TypeScript**: Strict type definitions for full compiler validation and editor autocomplete.
- **Vanilla CSS**: Premium dark-first glassmorphic UI using standard CSS variables, responsive grid layouts, and custom keyframe animations.
- **Icons**: Lucide React for consistent visual styling.

---

## ✨ Key Features
1. **Interactive Dashboard**: Real-time polling with smart intervals to monitor active campaign progress, countdowns, and scheduled queues.
2. **SMTP Manager**: Manage multiple SMTP profiles per user with custom default configuration settings and instant server verification.
3. **Excel Slicing**: Upload recipient sheets and slice a custom index range (e.g. send to contacts 50 to 150 only) to control campaign velocity.
4. **WYSIWYG Email Editor**: Notion-styled HTML editor with easy variable insertion buttons (`{{FirstName}}`, `{{Company}}`).
5. **Campaign Delivery Modes**: Immediate dispatch, throttled batch delivery (to avoid spam folders), or scheduled campaign dates in UTC.
6. **Completion Reports**: Exports detailed success/failure audit logs in CSV and JSON formats, with auto-completion email notification alerts.

---

## 🚀 Getting Started

Ensure you have **Node.js v18+** installed. (Bun is **not** required).

### 1. Backend Setup (Node.js Hono)
1. Navigate to the root project directory:
   ```bash
   cd assignment-main
   ```
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Copy environment variables file and edit settings:
   ```bash
   cp .env.example .env
   ```
4. Start the development server (runs on `http://localhost:3000`):
   ```bash
   npm run dev
   ```

### 2. Frontend Setup (React.js Vite)
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build production assets or start the development server (runs on `http://localhost:5173`):
   ```bash
   # Start dev server
   npm run dev
   
   # Build static bundle (under dist/)
   npm run build
   ```

---

## 📡 API Documentation

### Authentication Routes
- `POST /auth/register` - Create a new user account (accepts `name`, `email`, `password`).
- `POST /auth/login` - Authenticate credentials and establish an HTTP-Only session (accepts `email`, `password`).
- `POST /auth/logout` - Invalidate current session and clear authentication cookies.
- `GET /auth/me` - Fetch details of the currently signed-in user.

### SMTP Configurations
- `GET /config/smtp` - List all SMTP settings profile for the user.
- `POST /config/smtp` - Create a new SMTP profile (host, port, secure, user, pass, fromEmail, fromName).
- `PUT /config/smtp/:id` - Edit fields of an existing SMTP profile.
- `DELETE /config/smtp/:id` - Remove SMTP profile.
- `POST /config/smtp/:id/default` - Set selected profile as default campaign sender.
- `POST /config/smtp/test` - Test SMTP authentication details without saving.

### Email Campaign Controls
- `POST /parse-excel` - Parse recipient Excel sheet and return total count with headers (accepts `excelFile` form data).
- `POST /send` - Submit a campaign with immediate, batch, or scheduled options (accepts `configId`, `subject`, `htmlContent`, `excelFile`, `useBatch`, etc. as multipart Form Data).
- `GET /batch-status` - Query current active batch processing status.
- `POST /batch-pause` - Pause currently running batch campaign.
- `POST /batch-resume` - Resume paused batch campaign.
- `DELETE /batch-cancel` - Permanently cancel currently running batch campaign.
- `GET /scheduled-jobs` - List upcoming campaigns scheduled in the database.
- `DELETE /scheduled-jobs/:id` - Dequeue and cancel a scheduled campaign.

### Logs & Analytics Reports
- `GET /report` - Retrieve stats (processed, sent, failed, errors) and full audit logs table.
- `DELETE /report/clear` - Permanently clear all campaign logs history.
- `GET /report/export/csv` - Download spreadsheet export of logs.
- `GET /report/export/json` - Download JSON structure of logs.

---

## 📄 Personalization & Placeholders

The system automatically parses uploaded Excel files and maps headers. You can inject these dynamic values into your subject lines or rich-text editor content using standard double curly braces:
- `{{FirstName}}` - Inserts recipient first name.
- `{{LastName}}` - Inserts recipient last name.
- `{{Company}}` - Inserts company name.
- `{{Email}}` - Inserts target email.
- `{{Subject}}` - Inserts default campaign subject.
- `{{CustomColumn}}` - Inserts text values of any custom header columns found in your Excel spreadsheet!
