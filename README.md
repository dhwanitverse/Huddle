# Huddle. · Community Social Platform

A full-stack community social media application built with **React, Material UI, Node.js, Express, and MongoDB** for the **3W Full Stack Developer Internship, Round 1**.

Visitors can browse the public feed, explore topics, and inspect member profiles immediately. Signed-in members can publish text, photos, videos, and PDF/Office documents; like, repost, bookmark, and comment; chat directly with other members; customize their profile with a cropped 3:1 cover banner; and manage their account in a 14-category settings console.

**Developer:** Dhwanit Prajapati · [Portfolio](https://dhwanit-dev.vercel.app) · [LinkedIn](https://www.linkedin.com/in/dhwanitprajapati)  
**Repository:** [github.com/dhwanitverse/Huddle](https://github.com/dhwanitverse/Huddle)

![Huddle demo community feed](docs/screenshots/demo-feed.png)

## Key Features

- **Public Feed & Draggable Topic Bar** — Three-column desktop layout with a sticky left sidebar (collapsible to an icon rail), a flat square-edged draggable 21-topic filter navbar (`+` jumps to Explore), and a sticky right sidebar with a pinned Search bar, sliding `What's happening`, `Who to follow` / `You might like`, and compact footer links.
- **Rich Post Composer** — Post text, one attachment (photo, video, or document), or both with drag-and-drop upload, emoji picker, character counter, removable preview, and live upload progress.
- **Interactive Post Cards** — Verified badges, clickable `#hashtags` and `@mentions`, inline edit/delete menu for authors, and a `Comment · Repost · Like · Bookmark · Share` action bar with optimistic updates and rollback on error.
- **Smart Media Rendering** — Lightbox viewer for photos, native scroll-autoplay (at ≥60% visibility) for MP4/WebM videos, crisp YouTube thumbnail links, and a cross-device LinkedIn-style HTML slide carousel for PDFs (`/api/posts/:id/slides`) plus original-filename downloads for PDF, DOCX, and PPTX.
- **Dedicated Pages** — Explore, Notifications (`All / Likes / Comments`), Bookmarks, My posts, public member profiles (`/u/:username`), and a wide two-pane Chat workspace that automatically collapses the left sidebar and hides the right rail for maximum focus.
- **Twitter/X-Style Profiles** — Cover banner, overlapping avatar, bio/location/website, `Posts / Media / Documents` tabs, and an **Edit profile** modal with an interactive drag-to-pan and zoom 3:1 canvas banner cropper (`1200×400`).
- **14-Category Settings Console** — Two-pane independently scrollable settings page with Day/Night theme toggle, language selector, real password rotation (`POST /api/auth/change-password`), account deletion (`DELETE /api/users/me`), and a **complete paginated JSON account archive export**.
- **Responsive Across Devices** — Hamburger slide-in drawer and fixed bottom navigation on mobile, plus fluid breakpoints verified at `1440px`, `1024px`, `768px`, `390px`, and `360px` with no horizontal overflow.
- **Dedicated Auth Pages** — Split-card `/login` and `/signup` views with password visibility toggle, validation, loading states, Day/Night toggle, and a one-click **Use Demo Account** button for the seeded local account.

## Screenshots & Feature Showcase

### Landing & Authentication

| Landing (`/`) | Sign in (`/login`) | Sign up (`/signup`) |
| :---: | :---: | :---: |
| ![Landing page](docs/screenshots/landing-desktop.png) | ![Login page desktop](docs/screenshots/login-1440.png) | ![Signup page desktop](docs/screenshots/signup-1440.png) |

| Login Mobile (`390px`) | Signup Mobile (`390px`) |
| :---: | :---: |
| ![Login page mobile](docs/screenshots/login-390.png) | ![Signup page mobile](docs/screenshots/signup-390.png) |

### Feed, Composer, Explore & Notifications

| Composer (`1440px`) | Explore (`/explore`) | Notifications (`/notifications`) |
| :---: | :---: | :---: |
| ![Post composer](docs/screenshots/composer-1440.png) | ![Explore page](docs/screenshots/demo-explore.png) | ![Notifications page](docs/screenshots/demo-notifications.png) |

### Messaging, Bookmarks & Profiles

| Direct Chat (`/chat`) | Bookmarks (`/saved`) | My Posts (`/my-posts`) |
| :---: | :---: | :---: |
| ![Chat workspace](docs/screenshots/demo-chat.png) | ![Saved bookmarks](docs/screenshots/demo-saved.png) | ![My posts](docs/screenshots/demo-my-posts.png) |

| Profile (`/profile`) | Public Member (`/u/maya_lin`) | Settings (`/settings`) |
| :---: | :---: | :---: |
| ![User profile](docs/screenshots/demo-profile.png) | ![Public member profile](docs/screenshots/demo-u-maya_lin.png) | ![Settings console](docs/screenshots/demo-settings.png) |

### Responsive Layouts

| Mobile Feed (`390px`) | Small Mobile (`360px`) | Tablet (`768px`) | Laptop (`1024px`) |
| :---: | :---: | :---: | :---: |
| ![Demo mobile feed](docs/screenshots/demo-feed-mobile.png) | ![Feed at 360px](docs/screenshots/feed-360.png) | ![Feed at 768px](docs/screenshots/feed-768.png) | ![Feed at 1024px](docs/screenshots/feed-1024.png) |

## Routes

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Landing page introducing Huddle |
| `/login` | Public | Dedicated sign-in page with demo account shortcut and `Forgot Password?` link |
| `/signup` | Public | Dedicated registration page |
| `/forgot-password` | Public | Request a 15-minute password reset link via email |
| `/reset-password` | Public | Reset password using emailed token with live strength meter |
| `/feed` | Public (read) / Auth (write) | Three-column community feed with topic tabs and composer |
| `/explore` | Public | Curated discovery, trends, and category browsing |
| `/notifications` | Protected | Dedicated activity feed with `All / Likes / Comments` tabs |
| `/chat` | Protected | Two-pane direct messaging workspace (auto-collapses sidebar) |
| `/saved` | Protected | Paginated bookmarked posts |
| `/my-posts` | Protected | Authenticated user's own authored posts |
| `/profile` | Protected | Current user's profile with edit modal and 3:1 banner cropper |
| `/u/:username` | Public | Any member's public profile and activity tabs |
| `/settings` | Public / Auth actions | Wide two-pane 14-category settings console, theme toggle, password change, archive export, and account deletion |

## Demo Data & Seeding

Seed realistic fictional demo users, posts (text, image, video, document), likes, and comments:

```powershell
cd backend
npm run seed
```

Seeding is explicit, idempotent (safe to re-run without creating duplicates), and restricted to loopback MongoDB outside production. A fresh seed creates **18 fictional members** and **45 posts** (15 text, 20 images, 5 original silent motion studies, and 5 PDFs) with embedded likes and contextual comments. Existing demo installations can run `npm run seed -- --refresh-demo` to update attachments and add new discussion material in place.

Safely remove only demo data (`isDemo: true`):

```powershell
cd backend
npm run seed:clear
```

**Local Demo Account:** `demo@huddle.app` / `DemoPass123!`  
*(Development fixture only — never automatically seed or reset a production database.)*

## Run locally

Use **Node 22.15** or a newer supported Node 22/24 release and npm. Run each block from the project root in a separate PowerShell terminal. Use `npm.cmd` if Windows execution policy blocks `npm.ps1`.

**1. Install and start local MongoDB**

```powershell
cd backend
npm ci
npm run local-db
```

The helper downloads a real MongoDB server on its first run, binds to loopback on port `27018`, and persists data under `backend/.local-db`. Wait for the local MongoDB URL before starting the API. An existing local MongoDB server also works if you set its URI in `.env`.

**2. Configure and start Express**

On a fresh checkout, copy `.env.example` to `.env` and generate a private random signing secret:

```powershell
cd backend
Copy-Item .env.example .env
node --input-type=module -e "import fs from 'node:fs';import crypto from 'node:crypto';fs.writeFileSync('.env',fs.readFileSync('.env','utf8').replace('JWT_SECRET=','JWT_SECRET='+crypto.randomBytes(48).toString('hex')))"
```

From `backend`, run `npm start`. The readiness endpoint is `http://localhost:4000/api/health`.

**3. Start the frontend**

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Use this exact hostname for the default origin configuration. Vite proxies API calls and local media to Express. Local development needs no Atlas account or Cloudinary credentials.

## Application structure

| Path | Responsibility |
| --- | --- |
| `frontend/src/pages` | Landing, Login, Signup, Feed, Explore, Notifications, Chat, and Settings |
| `frontend/src/components` | Identity/Brand, Composer, PostCard, Attachment (carousel/video/lightbox), RightSidebar, EditProfileModal |
| `frontend/src/context` | Authentication bootstrap, dynamic light/dark MUI theme, expired-session handling, and feedback |
| `frontend/src/services` | Axios transport, relative timestamps, and media URLs |
| `frontend/src/styles` | Responsive custom CSS alongside Material UI (**zero Tailwind CSS**) |
| `backend/src/routes` | Authentication, public reads, publishing, interactions, chat, notifications, and media streaming |
| `backend/src/models` | Two explicit Mongoose collection mappings (`users`, `posts`) and indexes |
| `backend/src/middleware` | JWT cookies, public user projection, CSRF header checks, and protected routes |
| `backend/src/services` | Decode, resize, WebP encode, PDF/Office checks, storage, and failure cleanup |
| `backend/tests` and `frontend/tests` | Supertest API suite and Playwright end-to-end browser tests |

## Database

Exactly **two MongoDB collections** are used:

- **`users`** — Normalized lowercase username and email, bcrypt password hash, session version, avatar/banner URLs, bio/location/website, saved post IDs, and timestamps. Separate unique indexes enforce username and email uniqueness under concurrency.
- **`posts`** — `authorId`, `authorUsername`, `text`, optional legacy `imageUrl`/`imagePublicId`, embedded `attachment` (kind, original name, MIME type, byte size, storage URL, public ID), `likes`, `reposts`, `comments`, and timestamps. Conditional atomic pushes prevent duplicate likes and reposts; unlikes/unreposts use `$pull`. Because interactions live inside the post document, updates do not require cross-collection transactions. Authentication uses signed HttpOnly JWT cookies without a session collection.

Feed pages use an indexed descending `createdAt` + `_id` tiebreaker and fetch at most 11 documents to return 10 plus a continuation cursor. Author feeds use a compound `authorId / createdAt / _id` index. Aggregation returns counts and viewer-specific states without transferring entire interaction arrays.

## HTTP API

Successful responses wrap values in `data`. Feed responses include `nextCursor`. Errors use `{"error":"message"}`. All mutations require the `X-Huddle-Request: 1` header. Browser clients include credentialed cookies. Publishing accepts `multipart/form-data` with optional `text` and one `attachment` (legacy `image` field still accepted).

| Method and route | Auth | Result |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Validate username, email, and password; create account; return `201` |
| `POST /api/auth/login` | Public | Verify credentials and issue 7-day HttpOnly JWT cookie |
| `POST /api/auth/logout` | Public | Clear session cookie |
| `GET /api/auth/me` | Required | Current user identity, or `401` |
| `POST /api/auth/change-password` | Required | Verify current password, rotate session version, and renew cookie |
| `POST /api/auth/forgot-password` | Public | Rate-limited email reset request (no enumeration, 15-min hashed token via Brevo) |
| `POST /api/auth/reset-password` | Public | Verify single-use hashed token, enforce strong password, revoke old sessions |
| `GET /api/posts?cursor=…` | Public | Paginated public feed, newest first |
| `GET /api/posts/saved` | Required | Paginated bookmarks for the signed-in user |
| `GET /api/posts/:id` | Public | Single post summary |
| `POST /api/posts` | Required | Publish text, one supported attachment, or both; return `201` |
| `PATCH /api/posts/:id` | Required | Edit authored post text |
| `DELETE /api/posts/:id` | Required | Delete authored post and clean up stored attachment |
| `PUT` / `DELETE /api/posts/:id/like` | Required | Set or clear current user's like |
| `PUT` / `DELETE /api/posts/:id/repost` | Required | Set or clear current user's repost |
| `PUT` / `DELETE /api/posts/:id/save` | Required | Add or remove a bookmark |
| `GET /api/posts/:id/comments` | Public | Post discussion with authors and timestamps |
| `POST /api/posts/:id/comments` | Required | Append a nonempty comment up to 500 characters |
| `GET /api/posts/:id/slides` | Public | Extract text slides from PDF attachments for the HTML slide carousel |
| `GET /api/posts/:id/preview` | Public | Inline attachment preview stream |
| `GET /api/posts/:id/download` | Public | Download a document with its original filename |
| `GET /api/users/:username` | Public | Profile with real post and received-like counts |
| `GET /api/users/:username/posts?cursor=…` | Public | Author's paginated posts |
| `PATCH` / `DELETE /api/users/me` | Required | Edit public profile fields or delete the signed-in account |
| `POST` / `DELETE /api/users/me/avatar` | Required | Upload or remove profile avatar |
| `POST` / `DELETE /api/users/me/banner` | Required | Upload or remove 3:1 cropped profile banner |
| `GET /api/chat/users` | Required | List conversation partners and suggested members |
| `GET` / `POST /api/chat/:username` | Required | Read or send messages within the caller's conversation |
| `GET /api/notifications` | Required | List recent likes and comments on the caller's posts |
| `GET /api/community/stats` | Public | Live community statistics and topic/trend counts |
| `GET /api/health` | Public | Database readiness (`200` or `503`) |

### Media support

Each post accepts one file, optionally accompanied by text. Photo, Video, and Document controls open separate pickers. The draft shows a removable preview and upload progress. After transfer reaches 100%, the composer waits for server validation and storage before inserting the post into the feed.

| Category | Accepted formats | Maximum | Storage and presentation |
| --- | --- | --- | --- |
| Photo | JPG, JPEG, PNG, WebP | 5 MiB | Decoded, resized (up to 1,600 px), and encoded as WebP via Sharp. Lazy-loaded with lightbox. |
| Video | MP4, WebM | 25 MiB | Container and track inspected with MediaInfo (AVC, VP8, VP9, AV1). Scroll-autoplay muted when ≥60% visible; pauses below threshold or when hidden. |
| Document | PDF, DOCX, PPTX | 10 MiB | PDFs render as an HTML slide carousel; all documents support original-filename downloads via HTTP attachment disposition. |

Cloudinary uses `image`, `video`, and `raw` resource types respectively. Local storage supports HTTP range requests for video. Document checks parse PDF objects and Office package structure, restrict active features and embedded files, and bound Office archive expansion.

## Configuration

| Variable | Where | Value or purpose |
| --- | --- | --- |
| `PORT` | Backend | Local default `4000`, hosting platform's assigned port in production |
| `NODE_ENV` | Backend | `development` or `production` |
| `MONGODB_URI` | Backend | Local connection string or Atlas URI with explicit Huddle database name |
| `JWT_SECRET` | Backend | High-entropy secret, minimum 32 characters |
| `CLIENT_URL` | Backend | Exact frontend origin, including scheme, without a trailing slash |
| `COOKIE_SAME_SITE` | Backend | `lax` for same-site, `none` for cross-site HTTPS |
| `TRUST_PROXY` | Backend | `1` behind a trusted single proxy, `0` locally |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Backend | All three required in production |
| `CLOUDINARY_MEDIA_FOLDER` | Backend | Cloudinary folder for new assets, default `huddle` |
| `BREVO_API_KEY` | Backend | Brevo API key required for sending real password reset emails |
| `BREVO_SENDER_EMAIL` | Backend | Verified sender email address in Brevo (or set `EMAIL_FROM`) |
| `BREVO_SENDER_NAME` | Backend | Sender display name in reset emails, default `Huddle` |
| `UPLOAD_DIR` | Backend | Optional local development media directory |
| `VITE_API_URL` | Frontend build | `/api` locally, absolute HTTPS backend URL ending in `/api` for split deployment |

## Security

- React renders user strings as text to prevent XSS.
- Express uses Helmet, a fixed credentialed CORS origin, `X-Huddle-Request: 1` and `Origin` checks, request size limits, and authentication rate limiting.
- Password hashes are excluded by default; API responses explicitly select public identity fields.
- Cookies are `HttpOnly`, `SameSite`-configured, and `Secure` in production. Changing a password rotates the session version to invalidate prior tokens.
- Keep real credentials strictly in ignored `.env` files or provider secret stores.

## Testing

Both suites spin up an isolated loopback MongoDB instance with disposable data and temporary uploads, independent of the development database and cloud credentials.

```powershell
# Backend API & security suite (Supertest)
cd backend
npm test

# Frontend E2E browser suite (Playwright — Chrome by default; set PLAYWRIGHT_CHANNEL=msedge for Edge)
$env:NO_PROXY="127.0.0.1,localhost"
cd frontend
npm test

# Production build
npm run build
```

Verified local results:
- **Backend API tests:** `8 / 8` passed (`0` failed) — registration, duplicates, invalid inputs, password hashing, cookie login/logout, guest restrictions, post types, file decoding, embedded identities, concurrent likes, unlike, comment counts, profile totals, pagination, and verifying exactly two collections (`users`, `posts`).
- **Playwright E2E tests:** `8 / 8` passed (`2.5m`) — forms, uploads, previews, inline interactions, persistence, failure rollback, retry, keyboard focus, navigation routes, and five viewport widths (`1440`, `1024`, `768`, `390`, `360`), refreshing all screenshots in `docs/screenshots/`.
- **Production build:** `vite build` succeeded cleanly.

## Deployment handoff

1. **MongoDB Atlas** — Create a cluster and an application database user scoped to the Huddle database, allow outbound network access from the backend host, and place the connection URI (including database name) in Render's secret store. The app initializes its two collections and indexes on startup.
2. **Cloudinary** — Supply `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Production startup requires these values. Enable PDF delivery in your Cloudinary account settings and verify image, video, and raw-document delivery.
3. **Render (Backend)** — Use the root [blueprint](render.yaml) or select `backend` as the service root. Build with `npm ci --omit=dev`, start with `npm start`, set Node 22.15+, and configure the environment table above. Health path: `/api/health`. Set `CLIENT_URL` to the exact frontend origin.
4. **Vercel (Frontend)** — Select `frontend` as root and Vite as framework, install with `npm ci`, build with `npm run build`, and publish `dist`. Set `VITE_API_URL` before building. The included `vercel.json` handles SPA refreshes.
5. **Authentication Domains** — Prefer same-site HTTPS custom domains (e.g., `app.` and `api.` subdomains) with `COOKIE_SAME_SITE=lax`. Separate provider domains require `COOKIE_SAME_SITE=none`. Verify login, refresh, logout, and credentialed mutations in your target browser after deployment.

## Assignment checklist

- [x] Separate React/Vite frontend and Node/Express backend.
- [x] Material UI and custom CSS — **strictly no Tailwind CSS** (verified in both package trees).
- [x] Signup, normalized unique identities, hashed passwords, login, logout, and protected actions.
- [x] Text-only, image-only, video, document, and combined publishing with server-side validation.
- [x] Public feed, pagination, empty/loading/error states, and retry.
- [x] Atomic likes, reposts, and unlikes; optimistic UI with rollback; comment threads and totals.
- [x] User IDs and usernames stored in embedded likes and comments.
- [x] Exactly two application collections: `users` and `posts`.
- [x] Public profiles, real statistics, editable profile with 3:1 banner cropper, desktop and mobile navigation.
- [x] Chat, Notifications, Bookmarks, Explore, and 14-category Settings console with full paginated archive export.
- [x] Frontend production build, local API, deployment configs, and environment examples.
- [x] Automated backend and Playwright browser tests passing on isolated MongoDB.
- [ ] Owner verification against live Atlas, Cloudinary, and production domains after deployment.

## Limits and credits

Embedded discussions grow toward MongoDB's 16 MiB per-document limit. Login throttling uses process memory and targets single-instance operation. Logout clears the browser cookie; a previously copied token remains valid until expiration, password change, account deletion, or secret rotation. The Settings export includes the public profile and every page of authored posts (private messages are excluded). The application does not implement email-based password recovery, moderation, or real-time WebSocket push updates.

The TaskPlanet listing informed the initial social-page scope. Huddle uses an original layout, brand, and demo avatars. See [third-party notices](THIRD_PARTY_NOTICES.md) for component and library credits.
