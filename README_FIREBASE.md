# Firebase integration (without Authentication)

This branch initializes the Firebase Web SDK and Firestore only. Authentication is intentionally not included so each teammate can retain their own authentication implementation and merge it later.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local`.
3. Add the Firebase Web App configuration values from Firebase Console.
4. In Firebase Console, create a Firestore database.
5. Start the app:

   ```bash
   npm run dev
   ```

## Firestore service

`src/services/firestoreService.ts` provides:

- `createCaseRecord(record)`
- `saveCaseRecord(caseId, record)`
- `getCaseRecord(caseId)`
- `listRecentCases(maximum)`

The default collection is `cases`. Coordinate the final collection/security-rule design with the team before production use.

## Important

This code does not initialize Firebase Authentication and does not bypass Firestore Security Rules. Before storing real patient data, the team must define authenticated access and restrictive Firestore rules.
