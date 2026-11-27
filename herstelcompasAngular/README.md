# Herstelkompas — Angular + Directus

The Angular recreation of the Herstelkompas client app. It includes a responsive dashboard, daily activity bingo, a four-question recovery check-in, before/after scan uploads, treatment history and treatment details.

## Run locally

From this directory:

```bash
npm install
npm start
```

Open the local URL printed by Angular CLI. Without Directus configured, the app runs in demo mode with sample questions and activities; submitted check-ins are kept in this browser's local storage.

Build for production with `npm run build`. Run the unit tests with `npm test`.

## Connect Directus

Open the Directus control in the top-right of the app and enter the base URL for your Directus project, for example `https://your-project.directus.app`. Do not enter a password, static token, or other secret in the browser app. The URL is kept in local storage on this device.

The current Angular client uses the Directus REST API directly, so the Directus role/API permissions and CORS policy must allow the required operations. Configure only the minimum public permissions needed for the app:

- Read `activiteit` fields `id`, `label`, `state`.
- Read `vraag` fields `id`, `stofje`, `vraag`.
- Read, create, and update `behandeling` fields `id`, `datum`, `omschrijving`, `bingokaart`, and `vragenlijst`.
- Create `scans` records and upload files through `/files`; allow read access to linked scan records and `/assets/{id}`.

The data field names above match the original app's Directus API calls. The original model describes `bingokaart` and `vragenlijst` as relations while some source code writes arrays of objects; verify the live collection field types and adjust the payload in `src/app/directus.service.ts` if your Directus schema expects relation IDs instead. This client-side integration is intended for a single-user public-permission setup. Do not expose private client records this way in a multi-user deployment; add a trusted server-side API and authentication/authorization first.

If Directus is unavailable or a request is denied, reads fall back to demo content and saved entries remain on this device. That allows the interface to be explored without credentials, but local fallback records are not synchronized to Directus.

## App routes

- `/` — welcome dashboard
- `/bingokaart` — activity states and daily save
- `/vragenlijst` — one question from each of four categories
- `/scans` — paired scan upload and descriptions
- `/behandelingen` — history, period filter and sorting
- `/behandelingen/:id` — treatment detail
