# Sprint 2 - Endorse button wired to the atomic counter

## API client: `endorseReel(reelId, { signal })`

- Sends `PATCH {VITE_API_URL}/api/v2/reels/{encodeURIComponent(reelId)}/endorse`, no body.
- Passes `signal` to `fetch` so the request can be aborted.
- Resolves with the `endorsements` number returned by the server (a non-negative integer).
- Rejects with an Error whose message contains the HTTP status when `response.ok` is false.
- Rejects when the JSON body has no valid `endorsements` number.
- Never logs or exposes anything except the status code.

## Component: `<EndorseButton reelId initialCount />`

- Shows a button named "Ung ho" and a polite live region "{count} luot ung ho".
- On click it calls `endorseReel` once and disables the button while pending (`aria-busy`).
- On success the displayed count is the number returned by the server, never `count + 1`.
- On failure the count is unchanged, `role="alert"` says "Khong the ung ho, thu lai" and the button is enabled again.
- On unmount the pending request is aborted and no state is updated afterwards.
- An aborted request is not reported as an error.

## Out of scope

- Authentication and per-voter idempotency (Homework 1, HTTP 409).
- Optimistic updates.