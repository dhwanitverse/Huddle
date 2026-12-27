# Huddle · Community Social Platform

A full-stack social media application built with React, Material UI, Node.js, Express, and MongoDB.

Huddle is the final application name. Signing up opens the dedicated sign-in page. The demo button signs into the explicitly seeded local account in one step.

## Routes
- `/` — Landing page
- `/login` — Dedicated sign-in page
- `/signup` — Dedicated registration page
- `/feed` — Three-column community feed
- `/my-posts` — Authenticated user's own posts
- `/profile` & `/u/:username` — User profile & activity

## Demo Data & Seeding
Seed realistic demo users, posts (text, image, video, document), likes, and comments:
```bash
cd backend
npm run seed
```
Seeding is explicit, repeatable, and restricted to loopback MongoDB outside production. A fresh seed creates 18 fictional members and 45 posts (15 text, 20 images, five original silent motion studies, five PDFs). Likes and contextual comments are embedded in those posts. Media is bundled for offline use. Existing demo installations can run `npm run seed -- --refresh-demo` to update attachments and add the new discussion material in place.

Safely remove only demo data (`isDemo: true`):
```bash
cd backend
npm run seed:clear
```
Demo account: `demo@huddle.app` / `DemoPass123!`

---


A public feed for text, photos, short videos and documents for the **3W Full Stack Developer Internship, Round 1**. Visitors can read immediately. Members publish, like and reply from the feed. The local preview includes a labeled demo dataset. Fresh installations start empty until the seed command runs.

**Developer:** Dhwanit Prajapati · [Portfolio](https://dhwanit-dev.vercel.app) · [LinkedIn](https://www.linkedin.com/in/dhwanitprajapati)

![Demo community feed](docs/screenshots/demo-feed.png)

[Landing](docs/screenshots/landing-desktop.png) · [Login](docs/screenshots/login-1440.png) · [Registration](docs/screenshots/signup-390.png) · [Demo mobile feed](docs/screenshots/demo-feed-mobile.png)

[Small mobile](docs/screenshots/feed-360.png) · [Mobile](docs/screenshots/feed-390.png) · [Tablet](docs/screenshots/feed-768.png) · [Laptop](docs/screenshots/feed-1024.png)

## Run locally

Use Node 22.15 or a newer supported Node 22/24 release and npm. Run each block from the project root in a separate PowerShell terminal. Use `npm.cmd` if Windows execution policy blocks `npm.ps1`.

**1. Install and start local MongoDB**

```powershell
cd backend
npm ci
npm run local-db
```

The helper downloads a real MongoDB server on its first run. It binds to loopback, uses port 27018 and persists data under `backend/.local-db`. Wait for the local MongoDB URL before starting the API. An existing local MongoDB server also works if you set its URI below.

**2. Configure and start Express**

The current workspace already has a local, ignored backend environment file. On a fresh checkout, initialize it once with the following two commands. They generate a private random signing secret on your machine.

```powershell
cd backend
Copy-Item .env.example .env
node --input-type=module -e "import fs from 'node:fs';import crypto from 'node:crypto';fs.writeFileSync('.env',fs.readFileSync('.env','utf8').replace('JWT_SECRET=','JWT_SECRET='+crypto.randomBytes(48).toString('hex')))"
```

From `backend`, run `npm start`. The readiness endpoint is [local API health](http://localhost:4000/api/health).

**3. Start the frontend**

```powershell
cd frontend
npm ci
npm run dev
```

Open [Huddle locally](http://localhost:5173). Use this exact hostname for the default origin configuration. Vite proxies API calls and local photos to Express. Local development needs no Atlas account or Cloudinary credentials.

## Application structure

| Path | Responsibility |
| --- | --- |
| frontend/src/pages | Public feed, member views, login and registration |
| frontend/src/components | Identity, composer, post actions and expandable discussion |
| frontend/src/context | Authentication bootstrap, expired-session handling and feedback |
| frontend/src/services | Axios transport, relative timestamps and image URLs |
| frontend/src/styles | Responsive custom CSS alongside Material UI |
| backend/src/routes | Authentication, public reads, publishing and interaction handlers |
| backend/src/models | Two explicit Mongoose collection mappings and indexes |
| backend/src/middleware | JWT cookies, public user projection and protected routes |
| backend/src/services | Decode, resize, WebP encode, storage and failure cleanup |
| backend/tests and frontend/tests | Supertest API coverage and Playwright browser journey |

React Router and Context manage views and identity. Axios sends credentialed requests to Express 5. Components apply interaction responses directly to local state. Likes update optimistically and roll back on failure. Comments appear on successful submission. Other open clients see changes on their next request.

## Database

**users** stores the normalized lowercase username and email, bcrypt password hash and timestamps. Separate unique indexes enforce both uniqueness rules under concurrency. Public profiles expose username, ID, join date and aggregate activity counts.

**posts** stores authorId, authorUsername, text, optional legacy imageUrl/imagePublicId fields, an embedded attachment (kind, original name, MIME type, byte size, storage URL and public ID), timestamps, likes and comments. Each like stores userId, username and createdAt. Each comment also stores an ID and text. Conditional atomic pushes prevent duplicate likes. Unlikes use a pull, and comments use a single push. Interactions live inside the post, so updating one post does not require a transaction across collections. Authentication uses signed cookies without a session collection.

Feed pages use the indexed descending publication time with an ObjectId tiebreaker and fetch at most 11 documents to return 10 plus a continuation cursor. Author feeds use a compound authorId / createdAt / _id index. Aggregation returns counts and viewer-specific like state without sending entire interaction arrays. The comment endpoint reads one post's complete discussion on demand.

## HTTP API

Successful responses wrap values in `data`. Feed responses include `nextCursor`. Errors use `{"error":"message"}`. All writes require the `X-Huddle-Request: 1` header. Browser clients include cookies. Registration and login accept JSON. Publishing accepts multipart form data with optional `text` and one `attachment`. Existing image clients can still send the `image` field.

| Method and route | Result |
| --- | --- |
| POST /api/auth/register | Validate username, email and password, create account, return 201 |
| POST /api/auth/login | Verify credentials and issue seven-day HttpOnly JWT cookie |
| POST /api/auth/logout | Clear cookie |
| GET /api/auth/me | Current identity, or 401 |
| GET /api/posts?cursor=… | Public feed, newest submissions first |
| GET /api/posts/:id | Single post summary |
| POST /api/posts | Publish text, one supported attachment, or both, return 201 |
| GET /api/posts/:id/download | Download a document with its original filename |
| PUT or DELETE /api/posts/:id/like | Set or clear current user's like |
| GET /api/posts/:id/comments | Public discussion with authors and timestamps |
| POST /api/posts/:id/comments | Append a nonempty comment up to 500 characters |
| GET /api/users/:username | Profile with real post and received-like counts |
| GET /api/users/:username/posts?cursor=… | Author's paginated posts |
| GET /api/health | Database readiness, 200 or 503 |

Publishing, likes and comment writes require authentication. The API validates types, identifier syntax, lengths and image content. Post text is limited to 2,000 characters. Photos have a 5 MiB and 32-megapixel limit. Sharp decodes JPEG, PNG or WebP before re-encoding the image at up to 1,600 pixels per side. The database is written only after storage succeeds. A failed database insert triggers attachment cleanup.

### Media support

Each post accepts one file, optionally accompanied by text. Photo, Video and Document controls open separate pickers. The draft shows a removable preview and upload progress. After transfer reaches 100%, the composer waits for server validation and storage before inserting the post into the feed.

| Category | Accepted formats | Maximum | Storage and presentation |
| --- | --- | --- | --- |
| Photo | JPG, JPEG, PNG, WebP | 5 MiB | Decoded, resized and encoded as WebP. Compact draft thumbnail and lazy-loaded feed photo. |
| Video | MP4, WebM | 25 MiB | Container and video track inspected with MediaInfo. AVC, VP8, VP9 and AV1 accepted. Original bytes stored. Feed videos start muted when at least 60% of the player is visible and pause below that threshold or when the tab is hidden. Native playback and volume controls remain available. Draft previews play on request. Codec availability depends on the browser. |
| Document | PDF, DOCX, PPTX | 10 MiB | Download card includes the original filename, format and size. HTTP attachment disposition preserves the filename. |

Cloudinary uses image, video and raw resource types respectively. Local storage supports HTTP range requests for video. Existing image-only documents render through their original image URL. Files remain outside MongoDB. Document checks parse PDF objects and Office package structure, restrict active features and embedded files, and bound Office archive expansion. Some complex, encrypted or embedded-content documents are intentionally unsupported. These checks do not provide antivirus scanning.

## Configuration

| Variable | Where | Value or purpose |
| --- | --- | --- |
| PORT | Backend | Local default 4000, hosting platform's assigned port in production |
| NODE_ENV | Backend | development or production |
| MONGODB_URI | Backend | Local connection string or Atlas URI with explicit Huddle database name |
| JWT_SECRET | Backend | High-entropy secret, minimum 32 characters |
| CLIENT_URL | Backend | Exact frontend origin, including scheme, without a trailing slash |
| COOKIE_SAME_SITE | Backend | lax for same-site, none for cross-site HTTPS |
| TRUST_PROXY | Backend | 1 behind a trusted single proxy, 0 locally |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | Backend | All three required in production |
| CLOUDINARY_MEDIA_FOLDER | Backend | Cloudinary folder for new assets, default huddle |
| UPLOAD_DIR | Backend | Optional local development media directory |
| VITE_API_URL | Frontend build | /api locally, absolute HTTPS backend URL ending in /api for split deployment |

React renders user strings as text. Express uses Helmet, a fixed credentialed CORS origin, custom-header and Origin checks, request size limits and authentication rate limiting. Password hashes are excluded by default and API responses explicitly select public identity fields. Cookies use Secure in production. Keep real credentials in ignored environment files or provider secret stores.

## Testing

Install both dependency trees before running browser tests. From `backend`, run `npm test`. From `frontend`, run `npm test` and `npm run build`. Playwright defaults to an installed Chrome browser. Set `PLAYWRIGHT_CHANNEL=msedge` to use Edge. The test runner starts its own API on 4001 and Vite on 5174. Both suites create a new loopback MongoDB instance with disposable data and temporary uploads, independent of the development database and cloud credentials. First use needs network access to download MongoDB. If the binary is preinstalled, set `MONGOMS_SYSTEM_BINARY` to its executable path.

The API suite checks registration, duplicates, invalid inputs, hashes, cookie login/logout, guest restrictions, post types, file decoding, embedded identities, concurrent like requests, unlike, comment counts, profile totals, pagination and actual collection names. The browser suite exercises forms, uploads, previews, inline interactions, persistence, failure rollback, retry, keyboard focus and five viewport widths.

## Deployment handoff

1. **Atlas.** Choose your cluster, create an application database user scoped to the Huddle database, allow the backend's outbound network addresses and place the connection URI (including database name) in Render's secret store. The app initializes its two collections and indexes on startup.
2. **Cloudinary.** Supply your cloud name and server-side API credentials. Production startup requires these values. Verify image, video and raw-document delivery after you configure the account. The account must permit PDF delivery. Point the browser directly at the backend API, and configure the host request-size limit above 25 MiB plus multipart overhead.
3. **Render.** Use the root [blueprint](render.yaml) or select `backend` as the service root. Build with `npm ci --omit=dev`, start with `npm start`, set Node 22.15+ and configure the table above. The health path is `/api/health`. Set `CLIENT_URL` to the final frontend origin. [Render Blueprint reference](https://render.com/docs/blueprint-spec)
4. **Vercel.** Select `frontend` as root and Vite as framework, install with `npm ci`, build with `npm run build`, and publish `dist`. Set `VITE_API_URL` before building. The provided vercel.json handles SPA refreshes. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
5. **Authentication.** Prefer same-site HTTPS custom domains such as app and api subdomains of your own domain with SameSite=lax. Separate provider domains require SameSite=none and browsers can block third-party cookies. Verify login, refresh, logout and a credentialed mutation in the target browser after configuring domains.

## GitHub handoff

Create your own empty repository when ready. From the workspace root, initialize Git if needed, review the staged file list, then substitute your repository URL in the final commands.

```sh
git init -b main
git add .
git diff --cached --stat
git status --short
git commit -m "Build Huddle mini social application"
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

The ignore file excludes secrets, uploads, local databases, build output, dependencies and temporary test output. Screenshots and lockfiles belong in the submission.

## Assignment checklist

- [x] Separate React/Vite frontend and Node/Express backend.
- [x] Material UI and custom CSS, with an attributed CSS-only Uiverse component.
- [x] Both package lockfiles checked for Tailwind CSS. Neither contains it.
- [x] Signup, normalized unique identities, hashed passwords, login, logout and private actions.
- [x] Text-only, image-only and combined publishing with server-side validation.
- [x] Public feed, pagination, empty/loading/error states and retry.
- [x] Atomic likes and unlikes, optimistic UI with rollback, comment threads and totals.
- [x] User IDs and usernames stored in embedded likes and comments.
- [x] Exactly two application collections, users and posts.
- [x] Public profiles, real statistics, desktop navigation and mobile navigation.
- [x] Frontend build, local API, deployment settings and environment examples.
- [x] Automated tests using real isolated MongoDB and a browser.
- [ ] Owner verification against live Atlas, Cloudinary and production domains following deployment.

## Limits and credits

Embedded discussions grow toward MongoDB's 16 MiB per-document limit. Large threads would need a bounded interaction model or a revised collection requirement. Login throttling uses process memory and targets single-instance operation. Logout clears the browser cookie. A previously copied token remains valid until expiration, a password change, account deletion or secret rotation. The application does not implement account recovery, moderation or push updates between clients.

The TaskPlanet listing informed the social-page scope. Huddle uses an original layout, brand and test illustration. See [third-party notices](THIRD_PARTY_NOTICES.md) for the Uiverse component and library credits.



## Account and community API

All mutations require the `X-Huddle-Request: 1` header. Private routes also require the Huddle session cookie.

| Route under /api | Purpose |
| --- | --- |
| POST /auth/change-password | Verify the current password, rotate the session version and renew the caller's cookie |
| PATCH or DELETE /users/me | Edit public profile fields or delete the signed-in account |
| POST or DELETE /users/me/avatar and /users/me/banner | Upload or remove profile imagery |
| GET /chat/users | List conversation partners and suggested members |
| GET or POST /chat/:username | Read or send messages within the caller's conversation |
| PUT or DELETE /posts/:id/save | Add or remove a bookmark |
| GET /posts/saved | Page through the caller's bookmarks |
| GET /notifications | List recent engagement with the caller's posts |

Settings exports a JSON file containing the public profile and every page of authored posts. Embedded private messages are outside the scope of this profile-and-post export. Demo avatars are original monograms. Demo login details are public development fixtures. Keep production data and credentials separate from the local demo.
