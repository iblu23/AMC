# Flows

## Page Render (Marketing)
1. Request enters `middleware.ts`.
2. Locale is resolved (`pl/en/de`) and request id is attached.
3. Root + locale layouts load providers.
4. Marketing layout renders shell and lazy client modules.

## Data Fetch (Client -> API)
1. Client component/hook requests `/api/*`.
2. Handler performs validation/auth checks.
3. DB/services execute and return envelope payload.
4. UI updates via React Query/local state.

## Admin Content Update
1. Admin manager submits PATCH/POST/DELETE to domain endpoint.
2. API mutates DB rows and optional media links.
3. Client refreshes local list/cache.

## Chatbot
1. `ChatWidget` checks `/api/chatbot/status`.
2. On user message, POST to `/api/chatbot/message`.
3. UI appends assistant reply or fallback contact guidance.
