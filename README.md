# OptIn Admin

A local-first administration application for managing schools, events, participants, and attendance status.

## Requirements

- Node.js 22 or later
- A MongoDB deployment and connection URI (MongoDB Atlas works well)

## Local setup

1. Copy `.env.local.example` to `.env.local`.
2. Replace the example `MONGODB_URI` value with your MongoDB connection string.
3. If required, update `MONGODB_DB` (the default database name is `optin`).
4. Run `npm install`.
5. Run `npm run dev`.
6. Open `http://localhost:3000`.

Keep `.env.local` private. It is ignored by Git and should never be committed.

The application intentionally has no authentication because it is designed for local, single-admin use.
