# QuickDine

> A premium restaurant reservation platform built with the MERN stack — connecting diners with fine dining experiences through real-time table availability and a curated booking flow.

**Live demo:** [quickdine-7d7i.vercel.app](https://quickdine-7d7i.vercel.app/)

---

## About

QuickDine is a full-stack restaurant reservation platform inspired by premium booking products (think Resy / OpenTable), built end-to-end as a portfolio project — from schema design and API to a polished, responsive UI.

It supports three distinct roles with dedicated flows:

- **Guests** — browse, filter, and book tables at approved restaurants
- **Restaurant Owners** — register a restaurant, manage its profile, and track incoming bookings
- **Admins** — review and approve/reject restaurant submissions, and monitor platform-wide stats

## Tech Stack

**Frontend**
- React + TypeScript (Vite)
- Tailwind CSS
- React Router
- Axios
- React Hot Toast

**Backend**
- Node.js + Express + TypeScript
- MongoDB + Mongoose
- JWT authentication (bcrypt password hashing)
- Multer + Cloudinary (image uploads)

**Deployment**
- Vercel (both client and server)
- MongoDB Atlas

## Features

### Guest
- Browse restaurants with search, cuisine, price range, and sort filters
- View restaurant detail pages with real-time slot availability by date
- Book a table with party size, occasion, and special requests
- Manage bookings (upcoming / history) and cancel reservations

### Restaurant Owner
- Register a restaurant profile (pending admin approval)
- Upload a restaurant image via Cloudinary
- Edit restaurant details after approval
- View and manage incoming bookings, update booking status

### Admin
- Review all restaurants (any status) and approve/reject submissions
- View platform-wide stats: total users, owners, restaurants, bookings
- Monitor latest bookings across the platform

## Architecture Notes

A few deliberate design decisions worth calling out:

- **Availability model (current):** availability is calculated per restaurant/time-slot by summing confirmed bookings' guest counts against a flat `totalSeats` value. This is a simplified stand-in for the planned table-level system (see [Known Limitations](#known-limitations) below).
- **Role security:** `role` is never trusted from client input on public registration — it's whitelisted server-side (`user`/`owner` only). Promotion to `admin` is a manual, database-level operation, never exposed via API.
- **Slug generation:** restaurant slugs are generated server-side from the name (with accent normalization), checked for uniqueness, and regenerated on rename — with the original document excluded from the uniqueness check to avoid false positives.
- **Timezone-safe date handling:** booking dates are compared using UTC day-range queries (`$gte`/`$lt`) rather than exact equality, to avoid off-by-one-day bugs across timezones. The same care was applied on the frontend when parsing `YYYY-MM-DD` strings into local `Date` objects.

## Known Limitations

This project intentionally documents its own tradeoffs — decisions made consciously for a portfolio-scope project, not oversights:

- **No table-level availability.** Availability is currently tracked as an aggregate seat count per restaurant/slot, not per individual table. A `tables[]` model (with per-table capacity) is planned as a follow-up migration touching the `Restaurant` model, `Booking` logic, and the frontend booking UI.
- **No database transactions on booking creation.** Concurrent booking requests for the same slot are not protected by a MongoDB transaction, so a race condition (two simultaneous bookings both passing the capacity check) is theoretically possible. Given the single-user nature of this portfolio deployment, this was a conscious tradeoff — the fix would use `mongoose.startSession()` with a replica-set-backed MongoDB instance (Atlas already supports this).
- **No rate limiting** on `/auth/login` and `/auth/register` yet.

## Getting Started

### Prerequisites
- Node.js 18+
- A MongoDB connection string (local or Atlas)
- A Cloudinary account (for image uploads)

### Clone & Install

```bash
git clone https://github.com/<your-github-username>/quickdine.git
cd quickdine

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Environment Variables

**`server/.env`**
```
PORT=3000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
```

**`client/.env`**
```
VITE_API_URL=http://localhost:3000/api
```

### Run Locally

```bash
# Terminal 1 — backend
cd server
npm run dev

# Terminal 2 — frontend
cd client
npm run dev
```

## API Overview

| Area | Endpoint | Description |
|---|---|---|
| Auth | `POST /api/auth/register` | Create account (role whitelisted server-side) |
| Auth | `POST /api/auth/login` | Login, returns JWT |
| Auth | `GET /api/auth/me` | Get current authenticated user |
| Restaurants | `GET /api/restaurants` | List approved restaurants (search/filter/sort) |
| Restaurants | `GET /api/restaurants/featured` | Featured/exclusive restaurants |
| Restaurants | `GET /api/restaurants/:slug` | Restaurant detail (owner/admin can view pending) |
| Restaurants | `GET /api/restaurants/:id/availability` | Slot availability for a given date |
| Bookings | `POST /api/bookings` | Create a booking (capacity validated server-side) |
| Bookings | `GET /api/bookings/my` | Current user's bookings |
| Bookings | `PATCH /api/bookings/:id/cancel` | Cancel own booking |
| Owner | `GET /api/owner/restaurant` | Get own restaurant profile |
| Owner | `POST /api/owner/restaurant` | Create restaurant (status: pending) |
| Owner | `PUT /api/owner/restaurant` | Update restaurant |
| Owner | `GET /api/owner/bookings` | Bookings for own restaurant |
| Owner | `PUT /api/owner/bookings/:id/status` | Update a booking's status |
| Admin | `GET /api/admin/restaurants` | All restaurants (any status) |
| Admin | `PUT /api/admin/restaurants/:id/approve` | Approve/reject a restaurant |
| Admin | `GET /api/admin/stats` | Platform-wide stats |

## Roadmap

- [ ] Table-level availability (`tables[]` model + full-stack migration)
- [ ] Rate limiting on auth endpoints
- [ ] Database transactions for booking creation
- [ ] Restaurant review/rating system

## License

This project is licensed under the [MIT License](./LICENSE).