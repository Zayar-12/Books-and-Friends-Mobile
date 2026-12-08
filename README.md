# Books & Friends — Expo Mobile

Native React Native app for iOS and Android, using the Books & Friends Supabase project.

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Apply the SQL files in the [web app migrations](https://github.com/Zayar-12/Books-and-Friends/tree/main/supabase/migrations) in filename order if they have not already been applied.
4. Configure the `avatars` bucket and owner-scoped Storage policies as documented in the [web app README](https://github.com/Zayar-12/Books-and-Friends/blob/main/README.md).
5. In Supabase Auth URL configuration, allow `booksandfriends://password-recovery` for installed builds. For Expo Go, also allow the redirect URL printed by `Linking.createURL` for the development session.
6. Start Expo with `npm start` and open the project in Expo Go, an iOS simulator, or an Android emulator.

The mobile app uses Supabase Auth with AsyncStorage-backed sessions and the same Postgres/RLS policies and `avatars` Storage bucket as the web app. Never place the service-role key in the mobile environment; `EXPO_PUBLIC_` values are included in the app bundle.

## Validation

- `npm run typecheck` — TypeScript check
- `npx expo-doctor` — Expo project and dependency diagnostics
