# 🌸 Sakhi - Personal Health & Wellbeing Companion

Your AI-powered companion for health, wellness, and mental wellbeing support.

## 🚀 Quick Start (One Command!)

```bash
node sakhi-start.js
```

That's it! This single command will:
- ✅ Install all dependencies (if needed)
- ✅ Initialize the database
- ✅ Start the backend server (port 3001)
- ✅ Start the frontend dev server (port 3000)
- ✅ Show you all access URLs

## 📋 Prerequisites

- **Node.js** >= 20.0.0 ([Download](https://nodejs.org/))
- **npm** >= 10.0.0 (comes with Node.js)

That's all! No Python, Docker, or other tools required.

## 🎯 Access URLs

Once running, access Sakhi at:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001
- **API Health Check:** http://localhost:3001/api/health
- **Database:** SQLite file at `Backend/prisma/dev.db`

## ⚙️ Initial Setup

### 1. Get Your Gemini API Key

Sakhi uses Google's Gemini AI for intelligent conversations.

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the API key

### 2. Configure Environment

The `.env` file already exists in the Backend folder with a demo API key. For production or your own testing:

1. Open `Backend/.env`
2. Replace the `GEMINI_API_KEY` value with your key:

```env
GEMINI_API_KEY=your_actual_api_key_here
```

That's it! All other settings are pre-configured for local development.

## 🎮 Usage

### Start Everything (Recommended)

```bash
node sakhi-start.js
```

This starts both backend and frontend with:
- 🎨 Color-coded logs for easy debugging
- 🔄 Automatic dependency installation
- 🗄️ Database initialization
- 💚 Health monitoring
- 🛑 Clean shutdown on Ctrl+C

### Manual Start (Alternative)

If you prefer to run servers separately:

**Terminal 1 - Backend:**
```bash
cd Backend
npm install
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd Frontend
npm install
npm run dev
```

## 📦 Project Structure

```
Sakhi/
├── sakhi-start.js          # 🚀 Unified launcher (run this!)
├── requirements.txt        # 📋 Dependency list
├── .env.example           # 🔧 Environment template
├── README.md              # 📖 This file
│
├── Backend/               # 🔧 Node.js + Express + Prisma
│   ├── .env              # Environment variables
│   ├── src/
│   │   ├── server.ts     # Main server
│   │   ├── routes/       # API endpoints
│   │   ├── services/     # Business logic
│   │   └── middleware/   # Auth, validation, etc.
│   ├── prisma/
│   │   ├── schema.prisma # Database schema
│   │   └── dev.db        # SQLite database (auto-generated)
│   └── package.json
│
└── Frontend/              # 🎨 React + Vite + Three.js
    ├── src/
    │   ├── components/   # UI components
    │   ├── pages/        # Page components
    │   ├── hooks/        # Custom React hooks
    │   └── utils/        # Helper functions
    ├── public/           # Static assets
    └── package.json
```

## ✨ Features

### 🤖 AI-Powered Chatbot
- Intelligent conversations using Google Gemini
- Context-aware responses
- Health and wellness guidance

### 👩‍⚕️ Personal Health Assistant
- Track health metrics
- Get personalized insights
- Medication reminders
- Symptom checker

### 🧠 Mental Health Support
- Mood tracking
- Stress management tips
- Meditation guidance
- Crisis support resources

### 📅 Period Tracking
- Cycle logging and predictions
- Symptom tracking
- Personalized insights
- Health report generation

### 🔐 Secure Authentication
- Email/password signup
- Google OAuth (optional)
- Encrypted data storage
- Session management

## 🗄️ Database Management

### View Database (Prisma Studio)

```bash
cd Backend
npm run db:studio
```

This opens a web interface at http://localhost:5555 where you can:
- Browse all tables
- Edit records
- Run queries
- View relationships

### Reset Database

If you need to start fresh:

```bash
cd Backend
rm prisma/dev.db
npx prisma migrate deploy
npx prisma generate
```

### Database Schema

The SQLite database includes tables for:
- **users** - User accounts and profiles
- **sessions** - Authentication sessions
- **messages** - Chat history
- **cycleLog** - Period tracking data
- **assistantMemory** - AI conversation context

## 🛠️ Development Commands

### Backend Commands

```bash
cd Backend

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Open database studio
npm run db:studio
```

### Frontend Commands

```bash
cd Frontend

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run lint
```

## 🐛 Troubleshooting

### "Cannot find module" or dependency errors

```bash
# Clean install everything
cd Backend
rm -rf node_modules package-lock.json
npm install

cd ../Frontend
rm -rf node_modules package-lock.json
npm install
```

### "GEMINI_API_KEY is not set" error

1. Check that `Backend/.env` exists
2. Verify `GEMINI_API_KEY` is set in that file
3. Restart the backend server

### Database errors

```bash
cd Backend
npx prisma generate
npx prisma migrate deploy
```

### Port already in use

If ports 3000 or 3001 are taken:

```bash
# Windows: Find and kill process
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or change ports in:
# - Backend/.env (PORT=3001)
# - Frontend/vite.config.ts (port: 3000)
```

### CORS errors

Verify in `Backend/.env`:
```env
APP_ORIGINS=http://localhost:3000
```

## 🌐 API Endpoints

### Health Check
```
GET /api/health
```

### Authentication
```
POST /api/auth/signup      # Create account
POST /api/auth/login       # Sign in
POST /api/auth/logout      # Sign out
GET  /api/auth/me          # Get current user
```

### Chatbot
```
POST /api/chatbot/chat     # Send message
GET  /api/chatbot/history  # Get chat history
```

### Assistant
```
POST /api/assistant/interact   # AI assistant interaction
GET  /api/assistant/memory     # Get conversation memory
```

### Period Tracking
```
POST /api/cycles/log       # Log cycle data
GET  /api/cycles           # Get cycle history
GET  /api/cycles/report    # Generate health report
```

## 🔒 Security Features

- ✅ Password hashing with Argon2
- ✅ Session-based authentication
- ✅ Field-level encryption for sensitive data
- ✅ CORS protection
- ✅ Rate limiting
- ✅ Helmet security headers
- ✅ Input validation with Zod
- ✅ SQL injection prevention (Prisma ORM)

## 📱 Browser Support

- Chrome/Edge >= 90
- Firefox >= 88
- Safari >= 14
- Mobile browsers (iOS Safari, Chrome Android)

## 🚀 Production Deployment

### Environment Changes

Update `Backend/.env` for production:

```env
NODE_ENV=production
PORT=3001
APP_ORIGINS=https://yourdomain.com
APP_URL=https://yourdomain.com
COOKIE_SECURE=true

# Use PostgreSQL instead of SQLite
DATABASE_URL="postgresql://user:password@host:5432/database"

# Generate new encryption key
DATA_ENCRYPTION_KEY=<new-secure-key>
```

### Build Commands

```bash
# Build backend
cd Backend
npm run build

# Build frontend
cd Frontend
npm run build
```

### Deployment Options

- **Vercel/Netlify** - Frontend (automatic)
- **Railway/Render** - Backend (Node.js)
- **Heroku** - Full-stack
- **AWS/GCP/Azure** - Virtual machines
- **Docker** - Containerized deployment

## 🤝 Contributing

We welcome contributions! Areas for improvement:

- 🎨 UI/UX enhancements
- 🤖 AI prompt engineering
- 🔐 Security audits
- 📱 Mobile responsiveness
- ♿ Accessibility improvements
- 🌍 Internationalization
- 📊 Analytics integration

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

Having issues? Here's how to get help:

1. Check the **Troubleshooting** section above
2. Review `requirements.txt` for dependency versions
3. Check the browser console for frontend errors
4. Check the terminal logs for backend errors
5. Verify your `.env` configuration

## 🎉 Credits

Built with:
- **React** - UI framework
- **Express** - Backend framework
- **Prisma** - Database ORM
- **Google Gemini** - AI capabilities
- **Three.js** - 3D graphics
- **Tailwind CSS** - Styling
- **Vite** - Build tool

---

Made with ❤️ for health and wellbeing

**Start your wellness journey today!**

```bash
node sakhi-start.js
```
