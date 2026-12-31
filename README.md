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
5. [Daily Commands](#daily-commands)
6. [Trying the App Flows Locally](#trying-the-app-flows-locally)
7. [Environment Variables](#environment-variables)
8. [Connecting to the Backend](#connecting-to-the-backend)
9. [Scripts](#scripts)
10. [Coding Conventions](#coding-conventions)
11. [Building the APK (EAS)](#building-the-apk-eas)
12. [Team Workflow](#team-workflow)
13. [Troubleshooting](#troubleshooting)
14. [Team](#team)

---

## Tech Stack

| Area | Tool |
| --- | --- |
| Framework | React Native with Expo (SDK 58) |
| Language | TypeScript (strict mode) |
| Navigation | Expo Router (file-based routes in `src/app/`) |
| Styling | NativeWind 4 (Tailwind CSS classes in `className`); colors in `src/lib/colors.js` |
| Fonts and icons | Manrope (`@expo-google-fonts/manrope`), `@expo/vector-icons` |
| Server data | `@tanstack/react-query` (loading, caching and refreshing API data) |
| Secure storage | `expo-secure-store` (login token) |
| QR scanning | `expo-camera` (scan the landlord's room QR code) |
| Camera / gallery | `expo-image-picker` (proof of payment, fallback meter photo) |
| Charts and logo | `react-native-svg` |
| Animation | `react-native-reanimated` |
| Lint and types | ESLint (`eslint-config-expo`), TypeScript |
| Push notifications | `expo-notifications` with Firebase Cloud Messaging (planned) |
| Builds | EAS Build |

> **Expo changes often.** Before using an Expo API, read the docs for **SDK 58**: https://docs.expo.dev/versions/v58.0.0/ (see `AGENTS.md`).

---

## Project Structure

```
EleConSulit-Frontend/
├── src/
│   ├── app/                        # Screens. Every file here is a route.
│   │   ├── _layout.tsx             # Root layout: fonts, react-query, session provider
│   │   ├── index.tsx               # Decides where each user goes (see below)
│   │   ├── verify-email.tsx        # Enter the 6-digit code sent to the email
│   │   ├── recovery-mobile.tsx     # Confirm the recovery mobile number with a texted code
│   │   ├── (auth)/                 # Signed-out screens
│   │   │   ├── welcome.tsx         # First screen: I'm a tenant / I'm a landlord / Log in
│   │   │   ├── login.tsx
│   │   │   ├── landlord-signup.tsx
│   │   │   ├── forgot-password.tsx # Request a reset code
│   │   │   ├── reset-password.tsx  # Enter the code and a new password
│   │   │   └── join/               # Tenant joins a room
│   │   │       ├── index.tsx       # Choose: scan QR or type the code
│   │   │       ├── scan.tsx        # Scan the room QR code with the camera
│   │   │       ├── enter-code.tsx  # Type the code (ABCD-2345)
│   │   │       ├── found.tsx       # Shows the room and property it belongs to
│   │   │       └── create-account.tsx
│   │   ├── landlord/               # Landlord home, join requests, device pairing
│   │   ├── tenant/                 # Tenant home
│   │   └── admin/                  # Admin home
│   ├── components/
│   │   ├── RoleGuard.tsx           # Keeps each role inside its own screens
│   │   ├── RoleHome.tsx
│   │   ├── SignUpScreen.tsx        # Shared sign-up form (tenant and landlord)
│   │   └── ui/                     # Design-system pieces: AppText, Button, TextField,
│   │                               #   CodeInput, Checkbox, Screen, Logo, StepProgress, ...
│   └── lib/                        # Non-UI code
│       ├── api.ts                  # fetch wrapper that calls the backend
│       ├── auth.ts                 # token storage with expo-secure-store
│       ├── session.tsx             # signed-in user, sign-in notices, sign-out
│       ├── forms.ts                # form validation helpers
│       ├── phone.ts                # Philippine mobile number checks (09XX / +639XX)
│       ├── joinCode.ts             # room code format and QR parsing
│       ├── roomPreview.ts          # look up a room before joining
│       ├── joinRequests.ts         # landlord approves or rejects tenants
│       ├── useCountdown.ts         # "Resend code in 0:30" timers
│       ├── tabs.ts                 # bottom tab settings
│       ├── colors.js               # color palette (shared with Tailwind)
│       └── fonts.ts                # Manrope font loading
├── assets/                         # Icons and splash images
├── app.json                        # Expo configuration (name, package, permissions)
├── eas.json                        # EAS build profiles: development, preview, production
├── tailwind.config.js, global.css  # NativeWind / Tailwind setup
├── babel.config.js, metro.config.js
├── eslint.config.js, tsconfig.json
├── AGENTS.md                       # Notes for AI coding tools (read the SDK 58 docs)
├── .env.example                    # Template for your local .env
└── package.json
```

`src/app/index.tsx` is the one place that routes users:

| State | Goes to |
| --- | --- |
| Signed out | `/welcome` (or `/login` with a notice if the session ended) |
| Email not verified | `/verify-email` |
| Recovery mobile waiting for its code | `/recovery-mobile` |
| Landlord, tenant or admin | `/landlord`, `/tenant` or `/admin` |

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

The app should open on the **welcome screen**. Tap **Log in**.

### Step 11: Sign in with a demo account

| Role | Email | Password |
| --- | --- | --- |
| Landlord | `landlord@demo.local` | `demo12345` |
| Tenant | `tenant@demo.local` | `demo12345` |

These accounts exist only on your local backend, created by the seed step in Step 3. The admin account uses the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the **backend's** `.env`.

### Step 12: Check your setup

```powershell
npm run typecheck
npm run lint
```

Both should finish without errors. If they do, you're set up.

### Using the Android emulator instead (optional)

If you have Android Studio with an emulator:

1. Start the emulator from Android Studio's **Device Manager**.
2. In `.env`, set `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000`.
3. Run `npx expo start --go` and press `a`.

---

## Daily Commands

### Start of the day

You need **two terminals**: one for the backend, one for the app.

**Terminal 1: backend** (in the `EleConSulit-Backend` folder)

```powershell
.venv\Scripts\Activate.ps1
git pull
docker compose up -d          # start the database and API in the background
alembic upgrade head          # in case someone added a migration
docker compose logs -f api    # watch the API; sign-up and reset codes are printed here
```

**Terminal 2: app** (in this folder)

```powershell
git switch dev                # or the branch you're working on
git pull
npm install                   # in case someone added a package
ipconfig                      # check your Wi-Fi IPv4 is still the one in .env
npx expo start --go           # add --clear if you changed .env or pulled package changes
```

Scan the QR code with Expo Go, or open the project from **Recently opened** in Expo Go.

### While you work

| Task | Command or key |
| --- | --- |
| Reload the app | Saving a file reloads it. Otherwise press `r` in the terminal, or shake the phone and tap **Reload**. |
| Open the developer menu | Press `m` in the terminal, or shake the phone |
| Restart with a clean cache | `Ctrl+C`, then `npx expo start --go --clear` |
| Check types | `npm run typecheck` |
| Check code style | `npm run lint` |
| Add a package | `npx expo install <package-name>` (never plain `npm install <package>`) |
| Check package versions | `npx expo-doctor`, then `npx expo install --fix` if it reports problems |
| New room QR code to test joining | In the backend folder: `python -m app.devtools.make_room_qr` |
| Reset demo data | In the backend folder: `python -m app.devtools.seed` |

### Before you push

```powershell
npm run typecheck
npm run lint
git status                    # make sure .env is NOT in the list
```

Then test your change on a real phone.

### End of the day

- App: press `Ctrl+C` in Terminal 2.
- Backend: `docker compose down` in Terminal 1. Your data is kept for next time.

If Expo and Docker run on the same computer, set `EXPO_PUBLIC_API_URL=expo-lan` to follow its Wi-Fi address automatically. After an address change, restart Expo and scan the new QR code. If you use a fixed API address in `.env`, update that address too. Check any firewall rule scoped to the old phone or computer address.

---

## Trying the App Flows Locally

On your local backend, email and SMS are set to `console`. **No real email or text is sent.** Every code is printed in the backend logs. Keep `docker compose logs -f api` open in the backend folder and copy the code from there.

### Sign in

On the welcome screen tap **Log in**, then use a demo account from [Step 11](#step-11-sign-in-with-a-demo-account).

### Tenant joins a room

1. In the backend folder, make a room code:
   ```powershell
   pip install "qrcode[pil]"              # once
   python -m app.devtools.make_room_qr
   ```
   It prints a code like `ABCD-2345` and saves `dev-room-qr.png`.
2. In the app, on the welcome screen, tap **I'm a tenant**.
3. Tap **Scan QR code** and point the phone at `dev-room-qr.png` on your computer screen (tap **Allow camera** the first time), or tap **Enter room code instead** and type it.
4. On **Room found**, check the room and property, tap **Continue to sign up**, and fill in the form.
5. On **Check your inbox**, enter the 6-digit code from the backend logs and tap **Verify email**.
6. Log in as `landlord@demo.local`, open the **Requests** tab and tap **Approve**. The tenant's home stops showing "Waiting for your landlord".

Each `make_room_qr` run makes a new code, and the old one stops working.

### Landlord signs up

On the welcome screen tap **I'm a landlord**, fill in the form, then enter the email code from the logs. If you gave a recovery mobile number, its code is in the logs too.

### Forgot password

On the log-in screen tap **Forgot password?**, enter the email, tap **Send code**, then use the reset code from the logs on the next screen.

---

## Environment Variables

Copy `.env.example` to `.env`. `.env` is gitignored.

| Variable | Example | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `http://192.168.1.10:8000` | Base URL of the backend API. **Required.** It is the only variable the app uses. |

**Anything starting with `EXPO_PUBLIC_` is built into the app and can be read by anyone who has the APK.** Never put passwords, database URLs, or secret keys here. Secrets belong only in the backend.

`http://` is accepted only in development (Expo Go or a development build). Preview and production builds refuse it, so they must point to an `https://` backend, such as the deployed one on Render.

After changing `.env`, restart the dev server with `npx expo start --go --clear`.

---

## Connecting to the Backend

| Where the app runs | Value of `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Physical phone with Expo Go and Docker on the Expo computer | `expo-lan` follows Expo's private IPv4 address on port 8000 during development. Use LAN mode. |
| Physical phone with a separate API computer | `http://<api-computer-LAN-IP>:8000` (find it with `ipconfig`, under "IPv4 Address") |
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
| `npm run web` | Start in a web browser (limited; the camera and secure storage are phone features) |
| `npm run typecheck` | Check TypeScript types (`tsc --noEmit`) |
| `npm run lint` | Run ESLint (`expo lint`) |
| `npx expo-doctor` | Check the project for dependency and config problems |
| `npx expo install --fix` | Fix package versions that do not match the Expo SDK |

Run `npm run typecheck` and `npm run lint` before opening a pull request.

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
npx eas-cli@latest build --platform android --profile preview       # APK for pilot testers
npx eas-cli@latest build --platform android --profile development   # development build (needed for native packages)
```

The profiles are already set up in `eas.json`:

| Profile | Use |
| --- | --- |
| `development` | Development build you install once; then run `npx expo start` (without `--go`) |
| `preview` | Installable build for pilot testers, shared by link |
| `production` | Store release; the version number goes up automatically |

`preview` and `production` builds need an `https://` `EXPO_PUBLIC_API_URL` (see [Environment Variables](#environment-variables)). Set it for the build in the EAS dashboard's environment variables, because your local `.env` points at your computer.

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
| Verification or reset code never arrives | On a local backend it is only printed. Run `docker compose logs -f api` in the backend folder. |
| Room code says it is invalid | Codes change each time `make_room_qr` runs. Use the latest one, and check the backend is the one in `.env`. |
| QR scanner shows a black screen or no permission | Allow camera access for Expo Go in the phone's Settings, then reopen the scan screen. |
| `EXPO_PUBLIC_API_URL must use https://` | You are running a preview or production build with an `http://` URL. Use an `https://` backend for those builds. |
| VS Code shows TypeScript errors that `npm run typecheck` doesn't | Run **TypeScript: Restart TS Server** from the command palette (`Ctrl+Shift+P`). |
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
