# Retalors Mobile

Bare React Native mobile app for Retalors shop registration and user authentication. Expo is not used.

## Ready Screens

- Login
- Signup
- Shop registration
- Forgot password OTP
- Reset password
- Home dashboard

## Integrated APIs

The API client is in `src/api/client.ts`, and auth/shop calls are in `src/api/auth.ts`.

- `POST /api/login`
- `POST /api/register`
- `POST /api/shops/register`
- `POST /api/forgot-password`
- `POST /api/reset-password`
- `POST /api/logout`

## Base URL config

Only one env value is needed:

```env
APP_BASE_URL=http://retalors.test
```

The app derives API requests as `/api` and assets as `/storage` from the same base URL. For Android emulator development, the fallback base is:

```ts
APP_BASE_URL = 'http://10.0.2.2:8000'
```

## Run

Free disk space first. The last `npm install` failed because drive `E:` had no free space.

```powershell
cd E:\laragon\www\retalor_mobile
npm install
npm run android
```

Start Laravel API:

```powershell
cd E:\laragon\www\retalors
php artisan serve --host=127.0.0.1 --port=8000
```
