# Paytm Mobile Clone (React Native + Expo)

A high-fidelity, interactive mobile replica inspired by the official **Paytm** app, built with **React Native**, **Expo Router**, **TypeScript**, **Zustand**, and **React Native Reanimated** for hackathon demonstration.

> **Disclaimer:** This project is a visual and interactive UI/UX prototype. All balances, bank accounts, contacts, QR codes, bills, recharge plans, and transactions are **100% simulated mock data** stored locally on your device. No real financial APIs or money transfers are executed.

---

## Features

- **Paytm Home Screen**: Centered Paytm header with live unread notification badge, search bar, UPI quick actions above the fold, Recharge & Bills grid, promotional carousel, Financial Services carousel, Travel & Bookings, and Recent Transactions.
- **Payments & UPI Flows**: Full-screen `expo-camera` Scan & Pay (with mock scanner fallback + **Demo Scan QR**), Merchant Payment with calculator-style numeric keypad, To Mobile / Contact directory, Send Money across 4 mock banks (HDFC, ICICI, SBI, Axis), To Bank & Self Account Transfer Hub (IFSC validation & self-transfer), confirmation bottom sheet (including a **Simulate Bank Decline** demo toggle), animated processing state, and Success / Failure screens.
- **Recharges & BBPS Bill Payments**: Mobile Recharge (prefix-based operator auto-detection + demo plans), FASTag Recharge, DTH Recharge, Electricity Bill (state/board selection + simulated Fetch Bill), Credit Card Bill (full/minimum/custom payment), and reusable Utility Bills (Gas, Water, Broadband, Landline).
- **Travel Hub & Services Directory**: Searchable All Services directory across 5 categories, plus Paytm Travel (Flights, Trains, Buses, Hotels, Metro) with mock search results and demo booking.
- **Profile, Balance Dashboard, Notifications, Rewards & Settings**: Editable mock profile, Total & per-bank Mock Balance Dashboard with show/hide & PDF statement export, filterable Transaction History & Receipt Details (with Hide Transaction demo control), categorized Notifications, redeemable Rewards & copyable Coupons, Universal Search, and live **Dark Mode** & **Haptics** toggles.

---

## Tech Stack

- **Framework**: React Native `0.88`, Expo SDK `58`, Expo Router, TypeScript
- **State & Persistence**: Zustand + `@react-native-async-storage/async-storage`
- **Animations & Gestures**: `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`
- **Forms & Validation**: `react-hook-form`, `zod`, `@hookform/resolvers`
- **UI & Native Modules**: `lucide-react-native`, `expo-linear-gradient`, `expo-haptics`, `expo-camera`, `react-native-safe-area-context`

---

## Prerequisites

- **Node.js** (v18 or higher; v20+ recommended)
- **npm** (bundled with Node.js)
- **Expo Go** app installed on your Android or iOS phone (or Android Studio Emulator / Xcode Simulator)

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Jia2005/Simple.git
cd Simple
```

### 2. Install Dependencies

```bash
npm install
```

*(On Windows PowerShell if `.ps1` scripts are restricted, use `npm.cmd install`.)*

### 3. Start the Expo Development Server

```bash
npx expo start --clear
```

*(On Windows PowerShell with script execution restricted:)*

```powershell
npx.cmd expo start --clear
```

### 4. Open the App

- **Expo Go (Phone on same Wi-Fi):** Scan the QR code shown in your terminal with the **Expo Go** app.
- **Expo Go (Different Wi-Fi / Firewall blocked):** Run with a tunnel:
  ```bash
  npx expo start --tunnel --clear
  ```
- **Android Emulator:** Press `a` in the terminal after starting Expo.
- **iOS Simulator (macOS):** Press `i` in the terminal after starting Expo.
- **Web Browser:** Press `w` in the terminal (or run `npm run web`).

---

## Useful Commands

| Command | Description |
| --- | --- |
| `npx expo start --clear` | Start Metro bundler with a fresh cache |
| `npx expo start --tunnel --clear` | Start Expo using a public tunnel URL for Expo Go |
| `npx tsc --noEmit` | Run TypeScript typecheck |
| `npx expo-doctor` | Verify Expo SDK & peer dependency health |
| `npm run android` | Start targeting Android |
| `npm run ios` | Start targeting iOS (macOS only) |
| `npm run web` | Start targeting Web |

---

## Demo Walkthroughs

- **Scan & Pay Flow:** `Home → Scan & Pay → Demo Scan QR → Enter Amount → Confirm & Pay → Payment Success → Transaction History`
- **Send to Contact:** `Home → To Mobile / Contact → Select Contact → Enter Amount → Confirm → Success`
- **Simulate Failed Payment:** In any payment confirmation sheet, turn on **Demo: Simulate Bank Decline** before confirming.
- **Mobile Recharge:** `Home → Mobile Recharge → Select Plan → Confirm → Success`
- **Electricity Bill:** `Home → Electricity Bill → Fetch Bill → Pay Bill → Confirm → Success`
- **Dark Mode:** `Profile Tab → Settings (top right) → Toggle Dark Mode`

---

## Project Structure

```text
app/
  _layout.tsx          # Root Stack, SafeAreaProvider, Toast & ConfirmationDialog
  (tabs)/              # Bottom navigation tabs (Home, Search, Offers, Profile)
  payments/            # Scan & Pay, Merchant, Contacts, Send, Bank Transfer, Success, Failure
  recharge/            # Mobile, FASTag, DTH
  bills/               # Electricity, Credit Card, Utility (Gas/Water/Broadband/Landline)
  history/             # Balance Dashboard, Transaction History, [id] Receipt Detail
  services/            # Complete categorized services directory
  travel/              # Flights, Trains, Buses, Hotels, Metro
  bank/, gold/, postpaid/, insurance/, notifications/, settings/
src/
  components/          # Reusable design system & payment components
  constants/           # Service definitions & routes
  data/                # Mock data & service catalog
  hooks/               # Custom hooks
  store/               # Persisted Zustand store
  theme/               # Light/Dark color tokens, typography, spacing
  types/               # TypeScript interfaces
  utils/               # Currency formatters & haptic feedback wrapper
```
