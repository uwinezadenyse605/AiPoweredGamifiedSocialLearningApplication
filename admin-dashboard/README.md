# 📊 Cypher Quest Admin Dashboard

React + TypeScript admin portal for FAQ moderation, content management, and live analytics using Firebase Auth + Firestore.

[![React](https://img.shields.io/badge/React-18+-61dafb?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0+-6e40aa?logo=vite)](https://vitejs.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Web%20SDK-ffa726?logo=firebase)](https://firebase.google.com)
[![Gemini API](https://img.shields.io/badge/AI-Gemini%202.5-blueviolet)](https://deepmind.google/technologies/gemini/)

---

## Overview

The admin dashboard is a gated web application that allows a single designated admin to:

- **Moderate FAQs** – Answer, reopen, and flag learner questions in real-time
- **Manage Content** – Control missions, rewards, ranks, and notifications
- **View Analytics** – Track user activity and FAQ metrics
- **Generate Missions** – Draft AI-powered learning missions with Gemini
- **Manage Announcements** – Post news and updates for learners

---

## Key Features

### 🔐 Security
- **Admin Gate** – Only configured admin email/UID can access
- **Fixed Identity Auth** – Non-admin accounts are immediately signed out
- **Firestore Rules** – Server-side authorization for all operations

### 📋 FAQ Management
- Real-time FAQ queue with status tracking
- Answer questions, flag for review, reopen for editing
- Search and filter capabilities
- User question history

### 🎮 Content Control
- Mission catalog management
- Reward and badge creation
- User rank management
- News and notification distribution

### 🤖 AI Mission Authoring
- Generate missions with Gemini
- Iterative editing (round-by-round refinement)
- Model fallback logic (primary → fallback models)
- Save to Firestore for app delivery

### 📈 Analytics Dashboard
- Live user count
- FAQ metrics (answered, pending, flagged)
- Engagement tracking
- Trend visualization with Recharts

---

## Tech Stack

| Area | Technology |
|------|-----------|
| **Framework** | React 18+ |
| **Language** | TypeScript 5.0+ |
| **Build** | Vite 5.0+ |
| **Auth & DB** | Firebase SDK (Web) |
| **AI** | Google Gemini API |
| **Charts** | Recharts |
| **Styling** | CSS Modules / Tailwind CSS |
| **Linting** | ESLint |

---

## Prerequisites

- **Node.js** 16+ and npm/yarn
- **Firebase Project** with Firestore enabled
- **Gemini API Key** from Google Cloud Console
- **Admin Account** set up in Firebase Authentication

---

## Quick Start

### 1. Clone & Install

```bash
cd admin-dashboard
npm install
```

### 2. Setup Environment

Copy the example file and configure your settings:

```bash
cp .env.example .env
```

Fill in the `.env` file with your Firebase and Gemini details:

```env
# Firebase Web SDK Config
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Gemini Configuration
VITE_GEMINI_API_KEY=your_gemini_api_key
VITE_GEMINI_MODEL=gemini-2.5-pro  # Primary model

# Admin Credentials
VITE_ADMIN_EMAIL=admin@example.com
VITE_ADMIN_UID=your_admin_uid_from_firebase
```

### 3. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5173` and sign in with your admin account.

---

## Build & Deployment

### Production Build

```bash
npm run build
```

Output is in the `dist/` folder.

### Deploy to Firebase Hosting

```bash
# Login to Firebase
firebase login

# Deploy only the admin dashboard
firebase deploy --only hosting:admin-dashboard
```

### Deploy to Alternative Providers

The `dist/` folder can be deployed to:
- **Vercel:** `vercel deploy dist/`
- **Netlify:** Drag `dist/` to Netlify or connect GitHub
- **AWS S3 + CloudFront:** Upload `dist/` to your bucket
- **Google Cloud Storage:** Upload `dist/` with Firebase CLI

---

## Firestore Rules

The dashboard relies on Firestore Rules for authorization. Deploy the root project rules:

```bash
# From project root
firebase deploy --only firestore:rules
```

### Key Authorization Rules

```
# FAQs
- Users can submit new FAQs
- Only admin (by UID) can answer/flag/reopen
- Users can only view their own FAQ documents

# Missions
- Only admin can create/update missions
- App users can only read active missions

# Rewards & Ranks
- Only admin can create/update
- Users can read their own rankings

# News & Announcements
- Only admin can publish
- Users can read all announcements
```

---

## Project Structure

```
src/
├── App.tsx                    # Root component
├── firebase.ts                # Firebase SDK initialization
├── components/
│   ├── AdminAnalytics.tsx     # Analytics dashboard
│   ├── CatalogSection.tsx     # Mission management
│   ├── FaqCommandCenter.tsx   # FAQ moderation
│   ├── ControlsSection.tsx    # Control panel
│   ├── TopNavbar.tsx          # Navigation
│   └── modals/
│       ├── AIMissionModal.tsx # Gemini mission editor
│       ├── RankModal.tsx      # Rank management
│       └── ...
├── hooks/
│   ├── useAuth.ts             # Authentication
│   ├── useAnalytics.ts        # Metrics fetching
│   ├── useMissionEditor.ts    # Mission drafting
│   └── ...
├── admin/
│   ├── types.ts               # TypeScript definitions
│   ├── constants.ts           # Config & constants
│   └── utils.ts               # Utility functions
└── index.css                  # Global styles
```

---

## Development

### Available Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run preview      # Preview production build locally
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
```

### Environment Variables

See `.env.example` for all required variables. Never commit `.env` to git.

### Type Checking

The project uses TypeScript for full type safety. Check types with:

```bash
npx tsc --noEmit
```

---

## Authentication Flow

1. User visits dashboard
2. Firebase Auth login prompt appears
3. Email/password authentication
4. Upon successful login:
   - Check if user UID/email matches configured admin
   - If yes: Grant access to all features
   - If no: Immediately sign out and show error
5. Session persists until admin manually signs out

---

## FAQ Moderation Workflow

1. **Learner submits question** → FAQ document created in Firestore
2. **Admin sees queue** → Appears in FAQ Command Center
3. **Admin answers** → Firestore document updated with answer + timestamp
4. **Learner sees answer** → App displays answered FAQs in dedicated section
5. **Admin can reopen** → Reset status for follow-up editing
6. **Admin can flag** → Mark for manual review or escalation

---

## Mission Authoring Workflow

1. **Admin selects topic** (Health, Wellness, Cyber)
2. **Calls Gemini API** with Spark Plan-compatible prompt
3. **Receives initial mission** (quiz, text, scenario)
4. **Edits round-by-round**:
   - Refine questions
   - Adjust difficulty
   - Add context
   - Customize rewards
5. **Saves to Firestore** → Available to app learners immediately
6. **App rotates missions** to ensure variety

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| **"Sign-in failed"** | Check Firestore Rules and admin UID in `.env` |
| **Cannot see FAQs** | Verify Firestore database exists and rules are deployed |
| **Gemini calls fail** | Ensure API key is valid and model name is correct |
| **Styling looks broken** | Clear cache: `rm -rf node_modules .vite && npm install` |
| **Port 5173 in use** | Vite will use next available port or run `npm run dev -- --port 3000` |

---

## Performance Tips

- Use React DevTools to profile components
- Enable Vite's code splitting in production build
- Lazy-load heavy components (modals, charts)
- Optimize images and assets
- Monitor Firestore read/write costs

---

## Security Best Practices

✅ **Do:**
- Keep `.env` files local only (gitignored)
- Rotate API keys regularly
- Use Firestore Rules, not client-side checks
- Enable HTTPS in production
- Monitor admin account for unauthorized access

❌ **Don't:**
- Commit credentials to git
- Rely solely on client-side auth checks
- Use test/demo API keys in production
- Share admin credentials
- Log sensitive data to console

---

## Contributing

See the [root project README](../README.md) for contribution guidelines.

---

## License

This project is licensed under the MIT License. See the [LICENSE](../LICENSE) file for details.

---

**Admins:** For learner app documentation, see [../README.md](../README.md)

