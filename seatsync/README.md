# SeatSync — Real-Time Event & Seat Booking Platform

A full-stack MERN seat reservation platform engineered to eliminate **double-booking race conditions** under high concurrency using MongoDB atomic operations, Socket.io real-time room synchronization, and automatic lock-expiry recovery.

## Engineering Highlights

- **Zero Double-Booking Concurrency Control:** Uses MongoDB's document-level atomic `findOneAndUpdate` with `$elemMatch` filters to ensure a seat can only be locked if it is `available` or its previous lock has expired—returning `409 Conflict` to losing concurrent requests without requiring external lock services.
- **Atomic Multi-Seat Checkout:** Verifies ownership and lock validity for every selected seat in a single `findOneAndUpdate` (`$and` + `$elemMatch` + `arrayFilters`) before transitioning seats to `booked` and generating a unique ticket code (`SS-YYYY-XXXXXXXX`).
- **Real-Time Seat Map (Socket.io):** Clients subscribe to event-scoped rooms (`event:<eventId>`) and receive instant `seat_updated` broadcasts whenever a seat is locked, released, booked, or expires.
- **Self-Healing Expiry Cleanup:** A server-side background job runs every 15 seconds to atomically reclaim expired 5-minute seat locks and broadcast updated availability to connected clients.
- **Instant Two-Tab Testing:** Auto-seeds 3 events (6×8 seat grids) and 2 demo accounts (`Alice` & `Bob`) on startup, using per-tab `sessionStorage` so reviewers can open two browser tabs side-by-side and test live seat contention in seconds.

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, Axios, `socket.io-client`, React Router, Lucide Icons
- **Backend:** Node.js, Express.js, MongoDB + Mongoose, `socket.io`, JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`

## Quick Start

### Prerequisites
- Node.js 18+
- Local MongoDB instance or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Backend Setup
```bash
cd server
cp .env.example .env
# Update MONGO_URI and JWT_SECRET in server/.env if needed
npm install
npm run dev
```
On first startup, the server automatically seeds 3 upcoming events and 2 demo users (`alice@demo.com` and `bob@demo.com`, password `demo1234`).

### 2. Frontend Setup
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Try Live Concurrency in Two Tabs
1. Open `http://localhost:5173` in **Tab 1** and click **Login as Alice**.
2. Open `http://localhost:5173` in **Tab 2** and click **Login as Bob**.
3. Navigate both tabs to the same event and click Seat `A1` in Tab 1—Tab 2 turns `A1` gray instantly.

## Concurrency Benchmark Proof

With the backend server running, fire **50 simultaneous lock requests** for Seat `A1` from 50 distinct authenticated users:

```bash
cd server
npm run test:concurrency
```

### Observed Output
```text
==============================================================
 SeatSync Concurrency Test — Event: "Interstellar: 70mm IMAX Premiere"
 Firing 50 simultaneous lock requests for Seat A1...
==============================================================
Elapsed Time : 2089 ms
Winner       : LoadTest User 2 (6b2ead08cdbcea970bb45179)
DB Verified  : PASS (Seat locked by exact winner)
--------------------------------------------------------------
Succeeded: 1 | Rejected (409 Conflict): 49 | Zero Double-Bookings
==============================================================
```

## API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | No | Register a new user |
| `POST` | `/api/auth/login` | No | Authenticate and receive JWT |
| `POST` | `/api/auth/demo` | No | 1-click demo login (`alice@demo.com` / `bob@demo.com`) |
| `GET` | `/api/auth/me` | Yes | Return currently authenticated user |
| `GET` | `/api/events` | No | List all events with live seat counts |
| `GET` | `/api/events/:id` | No | Fetch event details and full 6×8 seat map |
| `POST` | `/api/events/:id/seats/lock` | Yes | Atomically lock a seat for 5 minutes (`409` on conflict) |
| `POST` | `/api/events/:id/seats/release` | Yes | Release a seat currently locked by the user |
| `POST` | `/api/bookings/confirm` | Yes | Atomically confirm locked seats and issue a ticket |
| `GET` | `/api/bookings/me` | Yes | List the authenticated user's confirmed bookings |
