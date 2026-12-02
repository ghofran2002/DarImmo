# DarImmo audit and integration status

Audit date: 2026-11-22

## Architecture

| Component | Existing functionality | Missing or incorrect | Status |
|---|---|---|---|
| Backend | Express/Mongoose MVC, JWT, validation, property CRUD, favorites, messages, notifications, admin moderation | No automated test suite; Cloudinary requires deployment secrets; image upload cannot be verified without Cloudinary | PARTIAL |
| Flutter | Existing screens, Riverpod store, Dio client, secure token storage, property/favorite/auth services | Home, favorites, messaging, admin and profile screens still read local mock state; API response models need broader coverage | PARTIAL |
| React Native | Expo Router UI and centralized API module now using backend auth, properties, favorites, messages, notifications and admin endpoints | Most screens still import `data.ts`/mock stores directly; no E2E suite; profile persistence is still local in some screens | PARTIAL |
| MongoDB | Mongoose schemas and indexes for users, properties, favorites, messages and notifications | Requires a valid `MONGODB_URI`; live data and index creation were not verifiable in this environment | BLOCKED |
| Integration | Both clients target the same `/api` contract; Android emulator and LAN host defaults are documented | Cross-client verification requires a running backend and MongoDB with test credentials | BLOCKED |

## Implemented in this batch

- Added centralized Expo API base URL selection with `EXPO_PUBLIC_API_URL` override.
- Added Expo SecureStore JWT persistence.
- Connected Expo registration and login to `/api/auth`.
- Connected Expo favorite mutations to `/api/favorites` with optimistic rollback on failure.
- Connected Expo home, search results, favorites, and property details to live property endpoints.
- Connected Flutter login and home listings to the backend services; remote listing images now decode correctly.
- Added backend `HOST` configuration and default `0.0.0.0` binding for device testing.
- Removed Firebase Admin support; push notifications use the Expo Push API.
- Added persisted French/English/Arabic language preference, localized server push messages, and an exact unread-message count endpoint.
- Added secure environment configuration guidance.

## Backend endpoint coverage

| Area | Routes present | Verification |
|---|---|---|
| Authentication | register, login, current user | Source inspection; runtime blocked by MongoDB |
| Profile | read/update profile, change password | Source inspection; runtime blocked by MongoDB |
| Properties | list, nearby, details, create/update/delete, image upload/delete | Source inspection; runtime blocked by MongoDB/Cloudinary |
| Search | keyword, city, type, transaction, price, bedrooms, sorting, pagination | Source inspection |
| Favorites | list/add/remove, unique compound index | Source inspection |
| Messaging | conversations, history, send | Source inspection |
| Notifications | list, read one/all, Expo device token | Source inspection; push delivery uses the Expo Push API |
| Admin | pending, approve/reject, users | Source inspection |

## Jira acceptance status

The following statuses reflect source evidence only; `DONE` is not assigned where runtime tests or the required client integration are missing.

| Stories | Status | Evidence |
|---|---|---|
| US-08 to US-12 | PARTIAL | Backend middleware/auth/profile code exists; no automated API tests |
| US-13 | PARTIAL | Flutter auth service exists, but the app store/auth screens still use mock state |
| US-14 | PARTIAL | Expo auth screens now call backend auth; protected navigation and profile hydration remain |
| US-15 to US-17 | PARTIAL | Backend property CRUD exists; client screens are not fully API-backed |
| US-18 to US-22 | PARTIAL | Flutter service and backend search exist; both mobile UIs still contain mock listing paths |
| US-23 to US-25 | PARTIAL | Backend nearby query and Flutter map exist; React map and live data are not connected |
| US-26 to US-28 | PARTIAL | Backend messaging exists; both clients still use mock conversation stores |
| US-29 to US-32 | PARTIAL | Backend favorites exists; Expo mutations are connected, Flutter UI remains store-backed |
| US-30, US-33, US-34 | PARTIAL | Backend notification routes exist; client notification flows are incomplete |
| US-35 to US-38 | NOT IMPLEMENTED | No backend/API or mobile E2E test suites were found |
| US-39 | PARTIAL | Backend README exists; client and full integration documentation remain |
| US-40 to US-41 | BLOCKED | Builds and presentation artifacts require configured services and signing credentials |

## Blockers and safety notes

- Existing backend environment files may contain deployment-sensitive material. They were not copied into client code. Rotate any credentials that have ever been shared outside the deployment environment.
- A live audit requires valid MongoDB and Cloudinary configuration.
- The project directory is currently under an incorrectly scoped parent Git repository with no project commit history; changes should be reviewed before initializing or re-scoping Git.
