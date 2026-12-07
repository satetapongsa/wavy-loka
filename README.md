# WAVYLOKA — Find Your Stay. Find Your Way.
Full-Scale Accommodation Discovery, Smart Search, Location & Transit Intelligence Platform.

## Architecture Overview
- **Frontend & Backend**: Next.js (App Router, TypeScript, Tailwind CSS)
- **Database & ORM**: Prisma ORM (SQLite for zero-config local dev; PostgreSQL + PostGIS via `docker-compose.yml` for production)
- **Maps & Geocoding**: OpenStreetMap + Leaflet + Nominatim (with Google Maps / Mapbox env config hooks)
- **Routing & Transit**: OSRM (`router.project-osrm.org`) + Open Transit Topology (BTS Sukhumvit, BTS Silom, MRT Blue, Airport Rail Link, SRT Dark Red)
- **Authentication & Security**: `bcryptjs` password hashing, `jose` HS256 JWT in HTTP-only cookies, Zod input validation, RBAC (`USER`, `OWNER`, `ADMIN`, `EDITOR`, `MODERATOR`, `SUPPORT`), PDPA location consent & deletion.

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   Copy `.env.example` to `.env` and set `JWT_SECRET`.

3. **Run database migrations & seed**:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. **Provision Admin account securely** (never hardcoded):
   ```powershell
   $env:ADMIN_SETUP_EMAIL="admin@wavyloka.local"
   $env:ADMIN_SETUP_PASSWORD="YourStrongPassword123!"
   npm run setup:admin
   ```

5. **Run development server**:
   ```bash
   npm run dev
   ```

6. **Run tests & production build**:
   ```bash
   npm test
   npm run build
   ```

## Data Integrity & Provider Status
- **Connected out-of-the-box**: `OpenStreetMap Overpass API` (ODbL Open Data) & `WAVYLOKA Owner Portal`.
- **Partner APIs** (`Agoda`, `Booking.com`, `Expedia`, `Airbnb`, `Traveloka`, `Thai Real Estate Feed`): Ready via `ProviderAdapter` interface; display `NOT_CONFIGURED` until valid API keys are provided in `.env`.
- **Demo Sandbox**: Sample listings seeded for testing monthly/daily filters are strictly flagged `isDemo = true` and badged `"ข้อมูลตัวอย่าง (Demo)"`.

## Key API Endpoints
- `GET /api/health` — System & DB health check
- `GET /api/accommodations` — Multi-filter, category, geospatial radius, and sorted search
- `GET /api/accommodations/[id]` — Full detail, nearest 5 transit stations, multi-provider price comparison
- `GET /api/geocode?q=...` — Thailand place & transit station autocomplete
- `POST /api/routes/plan` — Multimodal route planner (OSRM + Rail Transit Graph)
- `GET /api/transit` — Transit lines & stations
- `GET /api/recommendations` — Smart recommendation engine with transparent reasons
- `POST /api/auth/register | login | logout` — Session management
- `GET/POST/PATCH /api/owner/listings` — Owner listing management
- `GET/POST/PATCH /api/admin/*` — Admin dashboard, provider sync, moderation, user & report management
