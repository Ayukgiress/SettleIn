# SettleIn — Task Board

## Legend
- `[ ]` Not started
- `[~]` In progress
- `[x]` Done
- Priority: 🔴 Critical · 🟠 High · 🟡 Medium · 🟢 Nice to have

---

## 🐛 Bug Fixes

- [ ] 🔴 **Fix settings edit form — FieldRow picker is broken**
  - `FieldRow` calls `onChange(value)` passing the current value back instead of a new selection
  - Replace with a proper bottom sheet or modal picker per field (region, status, permit type)
  - File: `apps/mobile/app/(tabs)/settings.tsx`

- [ ] 🔴 **Profile name not stored or displayed**
  - `UserProfile` type has no persistent `name` field — settings hero shows email in both name and email slots
  - Auth register collects name but it's lost after onboarding
  - Fix: add `name` to `UserProfile`, persist through auth store, display correctly in settings and timeline greeting
  - Files: `src/store/profile.store.ts`, `app/(tabs)/settings.tsx`, `app/(tabs)/index.tsx`

- [ ] 🟠 **Community has no replies or upvotes**
  - `QuestionCard` renders questions only — no way to answer or vote
  - It's a posting board, not a Q&A
  - Fix: add reply thread + upvote to `QuestionCard` and wire to backend community endpoints
  - Files: `src/components/community/QuestionCard.tsx`, `src/api/community.ts`

---

## 🔌 Integrations

- [ ] 🔴 **Wire up real LLM provider for chat**
  - `LLM_PROVIDER=mock` in server `.env` — chat returns nothing real
  - RAG pipeline, guardrails, and prompt infrastructure already exist on the server
  - Fix: set `LLM_PROVIDER=openai` (or `anthropic`), add `LLM_API_KEY` to server `.env`
  - File: `settlein-serveer/apps/api/.env`

- [ ] 🟠 **Configure APNs / FCM for real push delivery**
  - Push tokens are registered but there are no APNs/FCM credentials in the server config
  - Reminders only fire as local notifications right now
  - Fix: add credentials to EAS secrets and server notification service

- [ ] 🟠 **Build dev client (replace Expo Go)**
  - `expo-notifications`, `expo-application`, and other native modules crash in Expo Go
  - Run: `npx expo run:android` or `eas build --profile development`

---

## 📦 Content — BC Pack Expansion

> Current pack has 6 items. A real 90-day timeline needs ~30–40.

- [ ] 🔴 **Add missing first-30-days items**
  - [ ] Driver's licence conversion (ICBC)
  - [ ] IRCC portal account setup (secure.canada.ca)
  - [ ] Address change notification to IRCC
  - [ ] BC Hydro / utility setup
  - [ ] Find a family doctor / walk-in clinic registration

- [ ] 🔴 **Add first-60-days items**
  - [ ] First tax return prep (T1 General)
  - [ ] TFSA account opening
  - [ ] Credit card application for credit history building
  - [ ] Employment Insurance (EI) registration if applicable
  - [ ] Language assessment booking (IELTS / CELPIP / TEF)

- [ ] 🟠 **Add first-90-days items**
  - [ ] Credential recognition application (NNAS, NCAS, etc.)
  - [ ] School enrollment for children (if applicable)
  - [ ] RRSP account opening
  - [ ] Newcomer benefits review (CCB, GST/HST credit)
  - [ ] PR card renewal reminder (if applicable)

---

## 🌍 New Country / Region Packs

- [ ] 🟠 **Add Ontario pack (CA-ON)**
  - Largest newcomer destination in Canada
  - Key differences: OHIP (health), ServiceOntario ID, Ontario Works vs BC equivalents
  - Add region options to onboarding for ON

- [ ] 🟡 **Add Alberta pack (CA-AB)**
  - AHCIP health coverage, Alberta ID, AHS registration

- [ ] 🟢 **Add UK pack**
  - Onboarding already shows UK as an option — needs a real pack
  - NHS registration, NI number, biometric residence permit

- [ ] 🟢 **Add Australia pack**
  - Onboarding already shows Australia as an option
  - Medicare, TFN, myGov account

---

## ✨ New Features

- [ ] 🟠 **Documents vault screen**
  - Users attach photos to individual checklist items but there's no central place to view all uploaded docs
  - Add a "My Documents" tab or section in settings listing all attachments grouped by item
  - Files: new screen + `src/store/timeline.store.ts` (documentAttachments already stored)

- [ ] 🟠 **Community replies / answer threads**
  - Each question should support threaded replies
  - Add upvote on questions and answers
  - Backend: add `answers` table and endpoints in `community` module

- [ ] 🟡 **Progress milestones / celebrations**
  - Show a celebration moment when user hits day 30, day 60, day 90, or completes all high-priority items
  - Simple modal with confetti animation

- [ ] 🟡 **"What's next" home widget**
  - Surface the single most urgent incomplete task on the home screen header
  - Already have overdue/dueSoon groups — just pin the top item more prominently

- [x] 🟡 **Nearby offices map**
  - Show Service BC / Service Canada / ICBC office locations on a map
  - Use `expo-location` + a static offices dataset per region

- [ ] 🟡 **Appointment reminder with calendar integration**
  - Let users set a specific appointment date/time for a checklist item
  - Add to device calendar via `expo-calendar`

- [ ] 🟢 **Progress sharing**
  - Let users share a "Day X in Canada" card as an image
  - Use `react-native-view-shot` to capture and share

- [ ] 🟢 **Dark mode**
  - Theme tokens are already in `src/theme/colors.ts` — add a dark variant and respect system preference

---

## 🏗️ Technical Debt

- [ ] 🟠 **Inline color palette in `index.tsx` should use theme tokens**
  - `app/(tabs)/index.tsx` defines its own `P` color object instead of importing from `src/theme/colors.ts`
  - Causes inconsistency if theme changes

- [ ] 🟡 **`sendMessage` duplicate in `src/api/chat.ts`**
  - `sendMessage` and `askChat` are identical functions — remove `sendMessage`
  - File: `src/api/chat.ts`

- [ ] 🟡 **Arrival date input in settings needs a date picker**
  - Currently a raw `TextInput` with `YYYY-MM-DD` placeholder — error-prone on mobile
  - Replace with `@react-native-community/datetimepicker` via `npx expo install`

- [ ] 🟡 **Add remaining country packs to onboarding gate**
  - Onboarding shows UK/Australia/USA but selecting them does nothing
  - Either hide unbuilt options or show a "coming soon" state

- [ ] 🟢 **Add E2E tests for critical flows**
  - Onboarding → timeline load
  - Item status change → outbox sync
  - Chat send → response render
