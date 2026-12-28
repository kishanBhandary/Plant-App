# Verdant — Offline-First Plant Care Mobile App

Native Android and iOS plant care reminder application built with **React Native (Expo)**, **Expo Router**, **Zustand**, **expo-sqlite**, **expo-notifications**, **expo-file-system**, and **React Hook Form + Zod**, paired with an optional **Node.js + Express + TypeScript + Prisma** companion backend.

> **100% Offline Core:** All plants, categories, local photos, reminder schedules, care history, completed activities, notification records, and local accounts are stored on-device in SQLite (`verdant_garden.db`). The companion backend is optional.

---

## Project Structure

```text
.
├── backend/   # Optional Express + TypeScript + Prisma (SQLite) companion API
└── mobile/    # React Native + Expo Router native mobile application
```

---

## Prerequisites

- **Node.js 20+** and **npm**
- **Expo Go** installed on your Android/iOS phone (or Android Studio / Xcode simulator)
- For USB debugging on Android: **Android Platform Tools (`adb`)**

---

## 1. Installation

### Backend setup (`backend/`)

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
```

Edit `backend/.env` if needed and set a long random `JWT_SECRET`:

```env
PORT=5100
DATABASE_URL="file:./dev.db"
CORS_ORIGIN="*"
JWT_SECRET="replace-with-a-long-random-secret"
```

### Mobile app setup (`mobile/`)

```bash
cd mobile
npm install
```

---

## 2. Running Backend & Mobile in Separate Terminals

### Terminal 1 — Start the Companion Backend

```bash
cd backend
npm run dev
```

The API listens on `http://localhost:5100` (health check: `GET http://localhost:5100/health`).

### Terminal 2 — Start the Mobile App (New Terminal)

Open a **new terminal** and run:

```bash
cd mobile
npx expo start -c
```

From the Expo CLI menu:
- Press **`a`** to open on an Android emulator
- Press **`i`** to open on an iOS simulator
- Or scan the **QR code** with **Expo Go** on your physical phone

---

## 3. Running on a Physical Android Phone via USB Debugging

1. **Enable USB Debugging on your Android phone:**
   - Open **Settings → About phone** and tap **Build number** 7 times to enable **Developer options**.
   - Open **Settings → System → Developer options** and turn on **USB debugging**.
2. **Connect your phone via USB** and accept the *"Allow USB debugging?"* prompt on the phone.
3. **Verify the device is detected:**
   ```bash
   adb devices
   ```
   You should see your device ID listed as `device` (not `unauthorized`).
4. **Forward Metro & Backend ports over USB** (so the phone can reach your computer's `localhost` without Wi-Fi issues):
   ```bash
   adb reverse tcp:8081 tcp:8081
   adb reverse tcp:5100 tcp:5100
   ```
5. **Start Expo in Terminal 2** and press **`a`**:
   ```bash
   cd mobile
   npx expo start -c
   ```
   In the app's **Settings → Companion API URL**, you can then use `http://localhost:5100` over the USB tunnel.

---

## 4. Connecting to the Optional Backend by Environment

| Target | Companion API URL in App Settings |
| --- | --- |
| **Android USB Debugging (`adb reverse tcp:5100 tcp:5100`)** | `http://localhost:5100` |
| **Android Emulator** | `http://10.0.2.2:5100` |
| **iOS Simulator** | `http://localhost:5100` |
| **Physical Device on Same Wi-Fi** | `http://<your-computer-local-ip>:5100` |

---

## 5. Typechecking, Building & Tests

### Mobile (`mobile/`)
```bash
cd mobile
npm run typecheck   # tsc --noEmit
npm test            # Recurrence & Zod validation unit tests
```

### Backend (`backend/`)
```bash
cd backend
npm run build       # Compile TypeScript to dist/
npm test            # Weather & service unit tests
```
