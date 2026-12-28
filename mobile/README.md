# Verdant Mobile (React Native + Expo)

Offline-first native Android & iOS plant care application powered by on-device SQLite (`expo-sqlite`), `expo-notifications`, `expo-file-system`, Zustand, React Hook Form, and Zod.

## Architecture

- **100% Offline Core**: All plants, categories, local photos, reminder schedules, care history, completed activities, notification records, and user preferences live in `verdant_garden.db` on the user's device.
- **Optional Companion Backend** (`../backend`): Independent Node.js + Express + TypeScript + Prisma service for optional plant care guide auto-fill and weather-based watering tips.

## Setup

```bash
cd mobile
npm install
npm run typecheck
npm test
npx expo start
```
