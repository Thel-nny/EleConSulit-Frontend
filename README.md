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
│   │   ├── (auth)/             # Login screen
│   │   ├── landlord/           # Landlord home, device pairing
│   │   ├── tenant/             # Tenant home
│   │   └── admin/              # Admin home
│   ├── components/             # Reusable UI pieces (RoleGuard, RoleHome)
│   └── lib/                    # Non-UI code
│       ├── api.ts              # fetch wrapper that calls the backend
│       ├── auth.ts             # token storage with expo-secure-store
│       └── session.tsx         # logged-in user and sign-out handling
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

Follow these steps in order the first time you set up the app. The commands are for **PowerShell** on Windows.

### Step 1: Install the tools on your computer

1. Install **Node.js (LTS)** from https://nodejs.org/. Use the default options.
2. Install **Git** from https://git-scm.com/.
3. Close and reopen your terminal, then check that both work:
   ```powershell
   node -v
   npm -v
   git --version
   ```
   Each command should print a version number.

### Step 2: Install Expo Go on your phone

1. On your Android phone, open the **Play Store** and install **Expo Go**.
2. If it is already installed, **update it**. Expo Go must support **SDK 58**, the version this project uses.

### Step 3: Start the backend

The app needs the API to log in and load data.

1. Follow the backend setup guide ([EleConSulit-Backend/docs/SETUP.md](https://github.com/Thel-nny/EleConSulit-Backend/blob/main/docs/SETUP.md)) until `docker compose up` shows `Uvicorn running on http://0.0.0.0:8000`.
2. Make sure you ran the seed step (`python -m app.devtools.seed`) so the demo accounts exist.
3. Open http://localhost:8000/health on your computer. It should show `{"status":"ok"}`.

Leave the backend running in its own terminal.

### Step 4: Clone the repository

Open a **new terminal** in the folder where you keep your projects:

```powershell
git clone https://github.com/Thel-nny/EleConSulit-Frontend.git
cd EleConSulit-Frontend
```

### Step 5: Install dependencies

```powershell
npm install
```

This creates the `node_modules` folder. It can take a few minutes the first time.

### Step 6: Find your computer's IP address

Your phone reaches the backend through your computer's address on the Wi-Fi network, not `localhost`.

1. Run:
   ```powershell
   ipconfig
   ```
2. Under your **Wi-Fi** adapter, copy the **IPv4 Address**, for example `192.168.1.10`.

### Step 7: Create your `.env` file

1. Copy the template:
   ```powershell
   copy .env.example .env
   ```
2. Open `.env` and replace `YOUR-LAN-IP` with the address from Step 6:
   ```
   EXPO_PUBLIC_API_URL=http://192.168.1.10:8000
   ```
3. Check it from your **phone's browser**: open `http://192.168.1.10:8000/health` (with your own IP). If it shows `{"status":"ok"}`, the phone can reach the backend. If it does not load, see [Connecting to the Backend](#connecting-to-the-backend) before going on.

`.env` is gitignored. Never commit it.

### Step 8: Connect to the same Wi-Fi

Your phone and your computer must be on the **same Wi-Fi network**. Phone hotspots and school networks that block devices from seeing each other may not work; see [Troubleshooting](#troubleshooting).

### Step 9: Start the app in Expo Go

```powershell
npx expo start --go
```

`--go` matters. This project includes `expo-dev-client`, so plain `npx expo start` opens in **development build** mode, which Expo Go cannot load. If you started without `--go`, press `s` in the terminal to switch to Expo Go. The terminal should say **"Using Expo Go"** above the QR code.

### Step 10: Open the app on your phone

1. Open **Expo Go** on your phone.
2. Tap **Scan QR code** and scan the QR code shown in the terminal.
3. Wait for the JavaScript bundle to load. The first load takes longer than later ones.

The app should open on the login screen.

### Step 11: Log in with a demo account

| Role | Email | Password |
| --- | --- | --- |
| Landlord | `landlord@demo.local` | `demo12345` |
| Tenant | `tenant@demo.local` | `demo12345` |

These accounts exist only on your local backend, created by the seed step in Step 3.

### Everyday use

After the first setup, you only need to:

1. Start the backend (`docker compose up` in the backend folder).
2. Run `npx expo start --go` in this folder.
3. Scan the QR code with Expo Go, or open the project from the **Recently opened** list in Expo Go.

Saving a file reloads the app on your phone automatically. To reload by hand, press `r` in the terminal, or shake the phone and tap **Reload**.

If your IP address changed (for example, you joined a different Wi-Fi), update `.env` and restart with `npx expo start --go --clear`.

### Using the Android emulator instead (optional)

If you have Android Studio with an emulator:

1. Start the emulator from Android Studio's **Device Manager**.
2. In `.env`, set `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000`.
3. Run `npx expo start --go` and press `a`.

---

## Environment Variables

Copy `.env.example` to `.env`. `.env` is gitignored.

| Variable | Example | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `http://192.168.1.10:8000` | Base URL of the backend API |

**Anything starting with `EXPO_PUBLIC_` is built into the app and can be read by anyone who has the APK.** Never put passwords, database URLs, or secret keys here. Secrets belong only in the backend.

After changing `.env`, restart the dev server with `npx expo start --go --clear`.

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
| `npx expo start --go` | Start the development server for Expo Go |
| `npx expo start` | Start the development server for a development build |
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
| Expo Go shows "No development build installed" or won't open the project | You started in development build mode. Stop the server and run `npx expo start --go`, or press `s` in the terminal. |
| Expo Go keeps loading or can't find the server after scanning | Phone and computer are on different networks, or the network blocks devices from seeing each other. Try `npx expo start --go --tunnel`. Note that the tunnel only helps load the app; the phone still needs to reach the backend at `EXPO_PUBLIC_API_URL`. |
| `EXPO_PUBLIC_API_URL is not set` | You have no `.env` file. Do Step 7 of [Getting Started](#getting-started), then restart with `--clear`. |
| Phone browser can't open `http://<your-IP>:8000/health` | The backend isn't running, the IP is wrong, or Windows Defender Firewall is blocking port 8000. |
| Login says the email or password is wrong | Run the seed step in the backend (`python -m app.devtools.seed`). |
| `.env` change has no effect | Restart with `npx expo start --go --clear`. |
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
