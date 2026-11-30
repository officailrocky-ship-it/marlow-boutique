# Marlow Boutique Store Management

An Expo React Native clothing-store management MVP for Android and iOS, with a Node.js, Express, and PostgreSQL API.

## Run on Android

1. Install [Expo Go](https://expo.dev/go) on an Android phone.
2. From this project directory, run:

   ```powershell
   npm install
   npm start -- --tunnel
   ```

3. Scan the QR code shown by Expo using Expo Go.

The Android emulator workflow (`npm run android`) requires Android Studio, an Android SDK, and `adb`. A physical phone with Expo Go does not require those tools.

## Demo mode

Demo mode is enabled by default. Choose **Continue in demo**; no account or database is needed. The app includes sample products and customers, and lets you create demo suppliers, purchases, customers, products, and sales. Demo changes are stored in memory and reset when the app reloads. Recording a demo sale does **not** charge a payment method.

## Connect the API

The API uses PostgreSQL. Configure `server/.env` from `server/.env.example`, set a local `DATABASE_URL`, and start the API in a separate terminal:

```powershell
npm run server
```

In the Expo terminal, switch to API preview mode. Use your computer's LAN IP when testing on a physical Android phone:

```powershell
$env:EXPO_PUBLIC_DEMO_MODE = "false"
$env:EXPO_PUBLIC_API_URL = "http://<computer-lan-ip>:4000/api"
npm start -- --tunnel
```

The API preview is unauthenticated and is intended for local development only. Do not expose it publicly. Real user authentication and payment processing require separate integrations.

## Validation

```powershell
npm run typecheck
npm test
npx expo install --check
npx expo-doctor
```
