# Cypher Quest 🚀

> **An AI-powered learning platform for Rwandan youth** combining a mobile app for learners with an admin dashboard for content moderation, unified through Firestore and Google Gemini.

[![Kotlin](https://img.shields.io/badge/Kotlin-1.9.0-blue.svg?logo=kotlin)](http://kotlinlang.org)
[![Jetpack Compose](https://img.shields.io/badge/Jetpack%20Compose-Ready-green.svg)](https://developer.android.com/jetpack/compose)
[![Firebase](https://img.shields.io/badge/Firebase-Integrated-orange.svg)](https://firebase.google.com/)
[![Gemini API](https://img.shields.io/badge/AI-Google%20Gemini%202.5-blueviolet)](https://deepmind.google/technologies/gemini/)
[![React](https://img.shields.io/badge/React-18+-61dafb?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178c6?logo=typescript)](https://www.typescriptlang.org/)

---

## Overview

Cypher Quest is a two-part learning platform for Rwandan youth:

1. **Android App** – A mobile learner interface with AI-guided learning, quizzes, missions, rewards, chat, news, and profile management.
2. **Admin Dashboard** – A React web interface for content moderation, FAQ management, rewards, ranks, and live analytics.

Both components sync in real-time via Firestore.

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Running Locally](#running-locally)
- [Firestore Rules](#firestore-security-rules)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

## What The System Does

### Android App

The mobile app is the learner-facing side of the project. It centers on AI-generated learning missions and keeps each user’s progress synced to Firestore.

* **AI tutor and mission flow:** Gemini powers the conversational tutor and generates quiz or mission content dynamically instead of relying on a static question bank.
* **Topic-based learning:** Users move through Health, Wellness, and Cyber topics, with active Firestore missions selected per topic and rotated so completed missions are not always repeated.
* **Live progression:** Quiz outcomes update points, rank, and reward state in Firestore in real time.
* **Rewards and leaderboard:** Rewards are initialized from a fixed badge set, and ranks update from the user’s current score.
* **News and awareness:** The app surfaces cyber-crime awareness content with a Rwanda-first focus and a global fallback.
* **Account and profile:** Firebase authentication, profile updates, chat history, FAQs, and answered questions are all backed by Firestore.

### Admin Dashboard

The admin dashboard is a separate React + TypeScript app in [admin-dashboard](admin-dashboard) that is protected by a fixed admin identity gate.

* **Admin gate:** Only the configured admin email and UID can stay signed in.
* **FAQ moderation:** Admins can answer, reopen, flag, and manage incoming FAQ records in real time.
* **Analytics:** The dashboard shows live operational metrics for users and FAQ activity.
* **Content control:** Admins can manage mission mode, mission catalog entries, news, notifications, and expiry controls.
* **Rewards and ranks:** Rewards and ranks can be created and maintained from the dashboard.
* **Mission authoring:** Mission drafts can be generated with Gemini, edited round by round, and saved back to Firestore.

---

## Tech Stack

### Android App
- **UI:** Jetpack Compose with Material Design 3
- **Architecture:** MVVM with Kotlin Coroutines and StateFlow
- **Backend:** Firebase Authentication and Cloud Firestore
- **Networking:** Retrofit, Gson, and Gemini API integration
- **Image Loading:** Coil

### Admin Dashboard
- **Frontend:** React 18+ with TypeScript
- **Build Tool:** Vite
- **Backend Integration:** Firebase Auth and Firestore
- **Charts:** Recharts
- **AI Integration:** Gemini API

---

## Project Structure

```
AIQuizApp/
├── app/                          # Android app module
│   ├── src/main/
│   │   ├── AndroidManifest.xml
│   │   ├── java/com/...          # Kotlin source code
│   │   └── res/                  # Resources, layouts
│   ├── build.gradle.kts          # Gradle config
│   └── google-services.json      # Firebase config (gitignored)
├── admin-dashboard/              # React admin web app
│   ├── src/
│   │   ├── App.tsx               # Main component
│   │   ├── firebase.ts           # Firebase init
│   │   ├── components/           # React components
│   │   ├── hooks/                # Custom hooks
│   │   └── admin/                # Admin utilities
│   ├── package.json
│   └── .env.example              # Env template
├── functions/                    # Cloud Functions (Firebase)
│   ├── src/
│   └── package.json
├── firestore.rules               # Firestore security rules
├── firebase.json                 # Firebase config
├── build.gradle.kts              # Root Gradle config
└── README.md                     # This file
```

---

## Setup Instructions

### Prerequisites
- **Android Development:** Android Studio, JDK 11+, Android SDK 31+
- **Admin Dashboard:** Node.js 16+, npm or yarn
- **Firebase Project:** Create a Firebase project at [firebase.google.com](https://firebase.google.com)
- **Gemini API Key:** Get key from [Google Cloud Console](https://console.cloud.google.com)

### 1. Firebase Setup
1. Create a Firebase project
2. Enable Firestore Database (Start in test mode, then configure rules)
3. Enable Firebase Authentication (Email/Password)
4. Download your Firebase configuration file

### 2. Android App Setup
1. Open the project in Android Studio
2. Sync Gradle files
3. Place `google-services.json` in the `app/` directory
4. Configure Firebase credentials in the app code
5. Add Gemini API key to your Android app configuration

### 3. Admin Dashboard Setup
1. Navigate to `admin-dashboard/` folder:
   ```bash
   cd admin-dashboard
   ```

2. Copy the environment template:
   ```bash
   cp .env.example .env
   ```

3. Fill in your Firebase and Gemini configuration in `.env`:
   ```env
   VITE_FIREBASE_API_KEY=your_key_here
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_GEMINI_API_KEY=your_gemini_key
   VITE_ADMIN_EMAIL=admin@example.com
   VITE_ADMIN_UID=admin_uid_from_firebase
   ```

4. Install dependencies:
   ```bash
   npm install
   ```

---

## Running Locally

### Android App
1. Open in Android Studio
2. Select your target device/emulator
3. Click **Run** (Shift + F10 on Windows)
4. Log in with a test account and explore the app

### Admin Dashboard
```bash
cd admin-dashboard
npm run dev
```

Visit `http://localhost:5173` (or shown in terminal) and sign in with your configured admin account.

---

## Firestore Security Rules

Deploy the security rules from `firestore.rules`:

```bash
firebase deploy --only firestore:rules
```

### Key Rules
- Users can only read/write their own documents
- Admin (by UID/email) can manage FAQs, rewards, and missions
- Answers to FAQs are publicly readable but admin-moderated

---

## Deployment

### Android App
1. Build a release APK or AAB in Android Studio
2. Sign with your release keystore
3. Upload to Google Play Store

### Admin Dashboard
1. Build for production:
   ```bash
   npm run build
   ```

2. Deploy to Firebase Hosting:
   ```bash
   firebase deploy --only hosting:admin-dashboard
   ```

Or deploy to your hosting provider of choice (Vercel, Netlify, etc.).

---

## Important Notes

⚠️ **Security:**
- Never commit `.env` files or `google-services.json` to the repository
- Always use Firestore Rules to enforce authentication and authorization
- Rotate API keys regularly
- The admin dashboard is for the configured admin account only

⚠️ **Data:**
- Firestore is the single source of truth for all data
- Completed missions are archived (not deleted) to maintain variety
- FAQ history is preserved for analytics and moderation

---

## Contributing

We welcome contributions! Please:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m "Add my feature"`
4. Push to branch: `git push origin feature/my-feature`
5. Open a Pull Request

### Development Guidelines
- Follow existing code style and naming conventions
- Write clear commit messages
- Test your changes before submitting a PR
- Update documentation as needed

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

**Built with ❤️ for Rwandan youth**
