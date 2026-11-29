# 🌸 Sakhi (सखी) - Personal Health, Safety & Wellbeing Companion

> **An all-in-one AI companion platform designed for Indian women's health, mental wellness, personal safety, legal rights, and financial empowerment.**

[![React 19](https://img.shields.io/badge/React-19.0.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-black?logo=three.js&logoColor=white)](https://threejs.org/)
[![Groq](https://img.shields.io/badge/Groq-Llama%203.3-F55036?logo=groq&logoColor=white)](https://groq.com/)
[![Gemini](https://img.shields.io/badge/Google-Gemini%20Flash-4285F4?logo=google&logoColor=white)](https://aistudio.google.com/)

---

## 🌟 Overview

**Sakhi** empowers women with immediate safety tools, clinical and psychological health insights, awareness of constitutional rights, and access to government welfare subsidies. Designed with privacy at its foundation, Sakhi protects sensitive health data using **AES-256-GCM field encryption** and explicit opt-in consent controls.

The frontend combines a tactile glassmorphic design system with real-time **3D WebGL visualizations** (procedurally blooming lotus, flowing silk ribbons, and dynamic lighting) orchestrated via Three.js and GSAP.

---

## 🎯 Key Features

### 1. 🚨 Emergency SOS & Live Location Tracking
- **One-Tap Emergency Activation:** Instant SOS trigger via web and mobile interfaces.
- **Real-Time GPS Location Sharing:** Uses browser Geolocation API to generate live tracking sessions.
- **Tokenized 24-Hour Links:** Secure, revocable token-based location URLs (`/emergency/live/:token`).
- **Direct WhatsApp Alerting:** Generates pre-formatted `wa.me` links embedding Google Maps coordinates, blood group, and emergency medical notes for up to 4 trusted contacts.

### 2. 🩺 Dr. Maya AI Doctor (Clinical & Psychiatric Support)
- **High-Speed Inference:** Powered by **Groq Cloud LLM** (`llama-3.3-70b-versatile` / `openai/gpt-oss-120b`).
- **Root-Cause Analysis:** Trained with doctor and psychiatrist clinical personas for empathetic diagnostic conversations.
- **Wearable Vitals Integration:** Formats real-time metrics (resting heart rate, sleep, steps) into clinical risk assessments.

### 3. 🌸 Sia AI Health Companion
- **Empathetic Everyday Health Support:** Powered by **Google Gemini** and **OpenRouter** fallback.
- **Privacy-Gated Health Memory:** Remembers medical conditions and context only when explicit user consent is granted.
- **Verified Evidence Retrieval:** Backed by reviewed medical knowledge chunks.

### 4. 🏛️ Indian Women's Welfare & Government Subsidies
- **2,700+ Verified Schemes:** Integrated with the Hugging Face dataset `smartduketech/indian-government-schemes-2025`.
- **Targeted Filtering:** Filter by State, Beneficiary Category (Mothers, Students, Healthcare, Entrepreneurs, Protection), Income, Caste, and Age.
- **Automated Sync Script:** `sync-schemes.mjs` enables periodic updates directly into the local SQLite database.

### 5. 🩸 Menstrual & Ovulation Cycle Tracker
- **Smart Cycle Predictions:** Calculates period arrival dates, fertile windows, and ovulation days.
- **Comprehensive Logging:** Track flow intensity, symptoms, mood fluctuations, and physical changes.

### 6. ⚖️ Legal Knowledge & Rights Hub ("Law Book")
- Comprehensive directory of Indian constitutional and statutory protections:
  - *Protection of Women from Domestic Violence Act (PWDVA 2005)*
  - *Sexual Harassment of Women at Workplace (POSH Act 2013)*
  - *Maternity Benefit Amendment Act 2017*
  - *Equal Remuneration Act & IPC provisions*

### 7. 🧘 Fitness Journal & Day Planner
- Daily wellness checklists, mood trackers, water intake, sleep logs, and activity planners.

### 8. 🎨 3D WebGL & Interactive Cinema Stage
- Immersive visual experience utilizing `@react-three/fiber`, `@react-three/drei`, and custom GLSL shaders:
  - Procedural blooming lotus emblem (`Lotus.tsx`)
  - Dynamic silk ribbons and cinematic depth-of-field post-processing (`PostFX.tsx`)
  - Smooth Lenis scroll choreography and GSAP timeline animations

---

## 🏗️ Architecture & Technology Stack

```
sakhi-codewizz/
├── docs/                       # Project documentation & integration guides
│   ├── GROQ_INTEGRATION.md     # Groq LLM setup for Dr. Maya
│   └── PUSH_INSTRUCTIONS.md    # Deployment & push guide
│
├── scripts/                    # Application automation & launch scripts
│   ├── START_SAKHI_COMPLETE.bat# Dual-server launcher (Backend + Frontend)
│   └── STOP_SAKHI.bat          # Clean server shutdown script
│
├── Backend/                    # Node.js + Express + Prisma API
│   ├── prisma/                 # Database schema & migrations (SQLite / PostgreSQL)
│   ├── scripts/                # Backend utilities (sync-schemes.mjs, START_BACKEND.bat)
│   ├── tests/                  # Integration tests & test HTML pages
│   ├── src/
│   │   ├── config/             # Zod environment variable parsing
│   │   ├── lib/                # Crypto (AES-256-GCM), errors, dates, Prisma client
│   │   ├── middleware/         # Auth, validation (body & query), error handling
│   │   ├── modules/
│   │   │   ├── assistant/      # Sia Gemini AI & knowledge retrieval
│   │   │   ├── auth/           # Session management & Argon2 hashing
│   │   │   ├── chatbot/        # Hybrid router, Groq Dr. Maya & OpenRouter
│   │   │   ├── cycle/          # Menstrual tracker endpoints
│   │   │   ├── health/         # Clinical analyzer & wearable sync
│   │   │   ├── planner/        # Day planning endpoints
│   │   │   ├── privacy/        # Privacy settings & consent records
│   │   │   ├── profile/        # User profiles & medical notes
│   │   │   ├── sos/            # Emergency contacts & live location sessions
│   │   │   ├── welfare/        # Government schemes search & filtering
│   │   │   └── wellness/       # Daily wellness & workout tracking
│   │   ├── routes/             # Unified API route registry
│   │   ├── app.ts              # Express configuration, Helmet, CORS, Rate limiting
│   │   └── server.ts           # Server bootstrap
│   ├── docker-compose.yml      # Optional PostgreSQL database
│   └── package.json
│
├── Frontend/                   # React 19 + Vite 8 + Three.js Client
│   ├── scripts/                # Frontend launchers (START_FRONTEND.bat)
│   ├── src/
│   │   ├── animation/          # Custom procedural geometry & animation palettes
│   │   ├── assets/             # Images, artwork, and branding
│   │   ├── components/         # Organized component system:
│   │   │   ├── auth/           # Login, Signup, Verification, Forgot Password
│   │   │   ├── chat/           # Chat composer, Fairy companion, Message items
│   │   │   ├── canvas/         # 3D stage, Sanctuary view, Wordmark reveal
│   │   │   ├── layout/         # Dashboard, Navbar, Landing, Onboarding, Theme
│   │   │   ├── tabs/           # Period, SOS, Welfare, Dr. Maya, Law Book, Planner
│   │   │   ├── 3d/             # Magnetic button, Login card, Animated text
│   │   │   └── index.ts        # Unified component barrel exports
│   │   ├── config/             # AWS Amplify configuration
│   │   ├── context/            # Theme context
│   │   ├── data/               # Static laws, resources, and welfare data
│   │   ├── pages/              # Chatbot interface & onboarding animations
│   │   ├── scene/              # Three.js Canvas, Lotus, PostFX, and Materials
│   │   ├── services/           # API services & client calls
│   │   ├── store/              # Zustand state stores
│   │   └── utils/              # Auth logic, choreographies, transitions & tests
│   ├── vite.config.ts          # Vite configuration with API proxy to port 3001
│   └── package.json
│
├── START_SAKHI_COMPLETE.bat    # Windows one-click startup shortcut
├── STOP_SAKHI.bat              # Windows clean shutdown shortcut
└── README.md                   # Project documentation
```

---

## ⚡ Quick Start

### Prerequisites
- **Node.js** >= 20.0.0 ([Download](https://nodejs.org/))
- **npm** >= 10.0.0

### Option 1: Automated Launch (Windows)
Double-click `START_SAKHI_COMPLETE.bat` or run:
```powershell
.\START_SAKHI_COMPLETE.bat
```
This script will:
1. Verify Node.js and npm versions.
2. Install dependencies for both Backend and Frontend if needed.
3. Generate the Prisma database client.
4. Launch the Backend server on port `3001`.
5. Launch the Frontend Vite dev server on port `3002`.

To stop all servers cleanly:
```powershell
.\STOP_SAKHI.bat
```

---

### Option 2: Manual Setup

#### 1. Backend Setup
```bash
cd Backend

# 1. Copy environment template
cp .env.example .env

# 2. Install dependencies
npm install

# 3. Generate Prisma client & initialize database
npm run db:generate
npm run db:migrate

# 4. (Optional) Sync Government Schemes from Hugging Face
node sync-schemes.mjs

# 5. Start backend development server
npm run dev
```
Backend will be live at `http://localhost:3001` (Health: `http://localhost:3001/api/health`).

#### 2. Frontend Setup
```bash
cd Frontend

# 1. Copy environment template
cp .env.example .env

# 2. Install dependencies
npm install

# 3. Start frontend development server
npm run dev
```
Frontend will be live at `http://localhost:3002`.

---

## ⚙️ Environment Variables Guide

### Backend (`Backend/.env`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | API server listening port | `3001` |
| `APP_ORIGINS` | Permitted CORS origins (comma-separated) | `http://localhost:3000,http://localhost:3002` |
| `DATABASE_URL` | SQLite or PostgreSQL connection string | `file:./dev.db` |
| `DATA_ENCRYPTION_KEY` | 32-byte base64 key for AES-256-GCM memory encryption | *(Generate via crypto)* |
| `GROQ_API_KEY` | Groq Cloud API Key for Dr. Maya AI Doctor | `gsk_...` |
| `GROQ_MODEL` | Groq model selection | `llama-3.3-70b-versatile` |
| `OPENROUTER_API_KEY` | OpenRouter API Key for Sia companion | `sk-or-v1-...` |
| `OPENROUTER_MODEL` | OpenRouter model selection | `google/gemini-2.0-flash-exp:free` |
| `GEMINI_API_KEY` | Google Gemini API Key for direct Assistant | *(Optional)* |

### Frontend (`Frontend/.env`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base API URL | `http://localhost:3001/api` |
| `VITE_AWS_REGION` | AWS Cognito Region | `ap-southeast-2` |
| `VITE_USER_POOL_ID` | AWS Cognito User Pool ID | *(Optional for Cloud Auth)* |
| `VITE_USER_POOL_CLIENT_ID` | AWS Cognito Client ID | *(Optional for Cloud Auth)* |

---

## 🧪 Testing

### Frontend Unit Tests
Frontend tests cover auth validations, backdrop math, gate transitions, and 3D showcase choreographies:
```bash
cd Frontend
npm test
```
*Expected: 22/22 unit tests passing.*

### Backend TypeScript Compilation & Verification
Verify backend types and schemas:
```bash
cd Backend
npm run build
```

---

## 🔒 Security & Privacy Commitments

1. **Zero Secret Leaks:** No production or personal API keys are tracked in git. All `.env` files are ignored by default.
2. **Encrypted Health Data:** Personal memories and sensitive journal entries are encrypted using AES-256-GCM before database write.
3. **Explicit AI Consent:** The AI processing pipeline checks `privacySettings.aiProcessing` before sending any user messages to LLM APIs.
4. **Rate Limiting & Protection:** Express rate limiting (120 req/min), Helmet security headers, CORS origin validation, and Argon2 password hashing.

---

## 📄 License

This project is licensed under the MIT License.
