# EleConSulit Mobile App

Android app for **EleConSulit**, an ESP32-S3-CAM and OCR-based system for submeter reading, bill forecasting, and automated tenant billing in Iloilo City rental properties.

The app has two kinds of users:

- **Landlords** register properties, rooms, and submeters; invite tenants with a code or QR code; see every submeter in one dashboard; enter the main-meter bill; review and send bills; and confirm payments.
- **Tenants** join a room with the landlord's code or QR code; see daily consumption and a month-end bill estimate; receive itemized bills with the meter image; and upload proof of payment.

The API lives in a separate repository: [EleConSulit-Backend](https://github.com/Thel-nny/EleConSulit-Backend).

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Getting Started](#getting-started)
5. [Environment Variables](#environment-variables)
6. [Connecting to the Backend](#connecting-to-the-backend)
7. [Scripts](#scripts)
8. [Coding Conventions](#coding-conventions)
9. [Building the APK (EAS)](#building-the-apk-eas)
10. [Team Workflow](#team-workflow)
11. [Troubleshooting](#troubleshooting)
12. [Team](#team)

---

## Tech Stack

| Area | Tool |
| --- | --- |
| Framework | React Native with Expo (SDK 58) |
| Language | TypeScript (strict mode) |
| Navigation | Expo Router (file-based routes in `src/app/`) |
| Secure storage | `expo-secure-store` (login token) |
| Camera / gallery | `expo-image-picker` (proof of payment, fallback meter photo) |
| Charts | `react-native-svg` |
| Push notifications | `expo-notifications` with Firebase Cloud Messaging (planned) |
| Builds | EAS Build |

> **Expo changes often.** Before using an Expo API, read the docs for **SDK 58**: https://docs.expo.dev/versions/v58.0.0/ (see `AGENTS.md`).

---

## Project Structure

```
EleConSulit-Frontend/
├── src/
│   ├── app/                    # Screens. Every file here is a route.
│   │   ├── _layout.tsx         # Root layout (navigator, providers)
│   │   ├── index.tsx           # Entry screen: redirects to login or the user's home
│   │   ├── (auth)/             # Login, register, join-room screens
│   │   ├── (landlord)/         # Landlord dashboard, properties, bills, payments
│   │   └── (tenant)/           # Tenant consumption, forecast, bills, payments
│   ├── components/             # Reusable UI pieces (cards, buttons, charts)
│   ├── lib/                    # Non-UI code
│   │   ├── api.ts              # fetch wrapper that calls the backend
│   │   ├── auth.ts             # token storage with expo-secure-store
│   │   └── format.ts           # peso, kWh, and date formatting
│   ├── hooks/                  # Custom React hooks
│   └── types/                  # TypeScript types shared across screens
├── assets/                     # Icons and splash images
├── app.json                    # Expo configuration
├── .env.example                # Template for your local .env
└── package.json
```

Rules:

- Only screens go in `src/app/`. Components, hooks, and helpers go outside it.
- Folders in parentheses, like `(landlord)`, group screens without changing the URL.
- Do not create or edit `android/` or `ios/` by hand. They are generated from `app.json`.

---

## Prerequisites

- [Node.js](https://nodejs.org/) (current LTS version)
- [Git](https://git-scm.com/)
- An **Android phone** with the **Expo Go** app from the Play Store, or Android Studio with an emulator
- The backend running locally or on Render (see the backend README)

---

## Getting Started

```powershell
# 1. Clone the repository
git clone https://github.com/Thel-nny/EleConSulit-Frontend.git
cd EleConSulit-Frontend

# 2. Install dependencies
npm install

# 3. Create your local environment file and set the API URL
copy .env.example .env

# 4. Start the development server
npx expo start
```

Then scan the QR code in the terminal with **Expo Go** on your phone, or press `a` to open the Android emulator.

Your phone and your computer must be on the **same Wi-Fi network**.

---

## Environment Variables

Copy `.env.example` to `.env`. `.env` is gitignored.

| Variable | Example | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `http://192.168.1.10:8000` | Base URL of the backend API |

**Anything starting with `EXPO_PUBLIC_` is built into the app and can be read by anyone who has the APK.** Never put passwords, database URLs, or secret keys here. Secrets belong only in the backend.

After changing `.env`, restart the dev server with `npx expo start --clear`.

---

## Connecting to the Backend

| Where the app runs | Value of `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Physical phone (Expo Go) | `http://<your-computer-LAN-IP>:8000` (find it with `ipconfig`, under "IPv4 Address") |
| Android emulator | `http://10.0.2.2:8000` |
| Deployed backend | `https://<your-render-service>.onrender.com` |

`localhost` does **not** work on a phone, because `localhost` on the phone is the phone itself.

If the phone still cannot connect, allow port 8000 through Windows Defender Firewall on the computer running the backend.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npx expo start` | Start the development server |
| `npm run android` | Start and open on Android |
| `npm run typecheck` | Check TypeScript types (`tsc --noEmit`) |
| `npx expo lint` | Run ESLint (sets it up the first time) |
| `npx expo-doctor` | Check the project for dependency and config problems |
| `npx expo install --fix` | Fix package versions that do not match the Expo SDK |

Run `npm run typecheck` and `npx expo lint` before opening a pull request.

### Adding a package

Always use:

```powershell
npx expo install <package-name>
```

not `npm install`. `expo install` picks the version that works with our Expo SDK.

Packages with native code may not work in Expo Go and need a development build (see below).

---

## Coding Conventions

- TypeScript strict mode is on. Avoid `any`.
- All API calls go through `src/lib/api.ts`. Screens do not call `fetch` directly.
- Store the login token only with `expo-secure-store`, never in plain storage.
- Show amounts as pesos with two decimals (₱1,234.56) and consumption in kWh with up to three decimals.
- Forecasts are always shown as an **estimated range**, never as the final bill.
- When a reading is old or still being checked, say so on screen with the time of the last valid reading.
- Component files use PascalCase (`BillCard.tsx`); helpers use camelCase (`formatPeso.ts`).

---

## Building the APK (EAS)

We build in the cloud with EAS, so Android Studio is not required.

```powershell
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview       # APK for pilot testers
npx eas-cli@latest build --platform android --profile development   # development build (needed for native packages)
```

The Android package name is set in `app.json` under `expo.android.package`.

---

## Team Workflow

We use Scrum with two-week sprints (see Section 3.1 of the manuscript).

### Branches

- `main` is protected. All changes go through a pull request with at least one review.
- One branch per task: `feature/<short-name>`, `fix/<short-name>`, or `chore/<short-name>`.
  Example: `feature/tenant-consumption-screen`.

### Commit messages

```
[Type] [Name] Short description
```

Examples:

```
[Feature] [Sean] Add tenant consumption screen
[Fix] [Regine] Correct peso formatting on bill card
```

### Definition of Done

A task is done when its acceptance criteria are met, another member approved the pull request, it is merged into `main`, and it was tested on a real Android phone.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Network request failed` | Wrong `EXPO_PUBLIC_API_URL`, phone on a different Wi-Fi, or firewall blocking port 8000. See [Connecting to the Backend](#connecting-to-the-backend). |
| `.env` change has no effect | Restart with `npx expo start --clear`. |
| Expo Go says the project is incompatible | Update Expo Go from the Play Store; it must support SDK 58. |
| A package crashes in Expo Go | It has native code. Make a development build with EAS. |
| Version mismatch warnings | Run `npx expo install --fix`. |
| Strange cache errors | `npx expo start --clear` |

---

## Team

| Member | Scrum Role | Area |
| --- | --- | --- |
| Regine Therese Barte | Product Owner | Requirements, UI design, user acceptance testing |
| Thelanny Maguillano | Scrum Master | Server, database, billing logic |
| Prince Cedrik Herrera | Developer | ESP32-S3-CAM hardware, firmware, OCR |
| Sean Ashton Regalado | Developer | Mobile application |

Central Philippine University, Department of Software Engineering, Capstone 2026–2027.
