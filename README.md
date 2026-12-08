# SwiftParcel – Courier Booking and Tracking System

A full-stack MERN application built for the **ITUE301 Advanced Web Development Frameworks** practical exam. Customers can register, log in, book parcels from operational hubs with live charge estimation, track bookings, and cancel booked parcels. Agents have a lazy-loaded dashboard and protected endpoints to toggle hub availability and progress parcel delivery statuses.

---

## 1. Technology Stack

- **Frontend:** React 18, Vite, React Router DOM v6, React Context API, Hooks, CSS, Fetch API
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `EventEmitter`
- **Database:** MongoDB, Mongoose

---

## 2. Folder Structure

```text
SwiftParcel-Courier-Booking-Tracking-System/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── scripts/
│   │   └── seed.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## 3. MongoDB Setup

1. Start a local MongoDB instance (`mongodb://127.0.0.1:27017/swiftparcel`) or create a free cluster on MongoDB Atlas and copy its connection string.
2. Three collections are managed via Mongoose: `customers`, `hubs`, and `parcels`.
3. Run the seed script (after configuring `backend/.env`) to create 3 hubs (2 operational, 1 non-operational), 1 agent account, and 1 demo customer account:
   - **Agent:** `agent@swiftparcel.in` / `Agent@123`
   - **Customer:** `customer@swiftparcel.in` / `Customer@123`

---

## 4. Environment Variable Setup

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=your_long_random_jwt_secret
CORS_ORIGIN=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 5. Setup & How to Run

### Backend Setup

```bash
cd backend
npm install
npm run seed
npm run dev
```

The Express API runs at `http://localhost:5000`.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The React app runs at `http://localhost:5173`.

---

## 6. API Endpoint Documentation

| Method | Endpoint | Access | Description | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (forces `customer` role, hashes password with `bcrypt`) | `201`, `400`, `409`, `500` |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1-hour JWT token | `200`, `400`, `401`, `500` |
| `GET` | `/api/v1/hubs` | Public | Fetch all hubs (cached in `node-cache` under `hubs:all` for 60s with `X-Cache` header) | `200`, `500` |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle hub `isOperational` flag and invalidate `hubs:all` cache | `200`, `400`, `401`, `403`, `404`, `500` |
| `POST` | `/api/v1/parcels` | Customer | Validate input & operational hub, calculate charge server-side, save parcel, emit `parcel-booked` | `201`, `400`, `401`, `403`, `500` |
| `GET` | `/api/v1/parcels/my` | Customer | Get logged-in customer's parcels sorted newest first, populated with hub `name` and `city` | `200`, `401`, `403`, `500` |
| `GET` | `/api/v1/parcels` | Agent | List all parcels sorted newest first, populated with customer and origin hub details | `200`, `401`, `403`, `500` |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Customer | Cancel own parcel if status is `booked` | `200`, `400`, `401`, `403`, `404`, `500` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance parcel status along `booked -> in-transit -> out-for-delivery -> delivered` | `200`, `400`, `401`, `403`, `404`, `500` |

### Business Rules Summary
- **Charge Formula:** Standard = `Math.round(50 + 20 * weightKg)`; Express = `Math.round((50 + 20 * weightKg) * 1.5)`.
- **Status Progression:** Strict sequential flow `booked → in-transit → out-for-delivery → delivered`. Cancelled parcels cannot progress.
- **Async Notification:** `POST /api/v1/parcels` emits `parcel-booked` and immediately returns `201`; the listener logs `[NOTIFY] start` and `[NOTIFY] done` after a 2-second simulated SMS delay.

---

## 7. Richardson Maturity Model Assessment

**Level:** **Level 2 (HTTP Verbs & Status Codes over Resource URIs)**

The API exposes distinct resource-oriented endpoints (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/auth`) and uses appropriate HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement HATEOAS hypermedia links in JSON responses, so it stops at Level 2 rather than Level 3.

---

## 8. Before/After Bundle-Size Measurement (Task 2 – Lazy Loading)

Measured using `npm run build` (`vite build`) inside `frontend/`:

| Build Configuration | Main JS Bundle (`index-*.js`) | Main JS Gzip | Separate `AgentPanel` Chunk |
| :--- | :--- | :--- | :--- |
| **Before `React.lazy`** (static import) | `181.85 kB` | `58.22 kB` | None |
| **After `React.lazy` + `Suspense`** | `189.13 kB` (`index-CiRHjcNY.js`) | `60.43 kB` | `AgentPanel-DfrAso7Y.js` (`8.03 kB`, gzip `2.77 kB`) |

---

## 9. Cache MISS / HIT Response-Time Table (Task 5 – `node-cache`)

Measured against the live Express server + MongoDB Atlas (`GET /api/v1/hubs`, with `PATCH /api/v1/hubs/:id` invalidation between MISS cycles; re-verify in Postman when capturing your report screenshot):

| Request # | Cache Status (`X-Cache`) | Response Time (ms) |
| :--- | :--- | :--- |
| 1 (Initial cold request) | `MISS` | `67.64 ms` |
| 2 (After `PATCH /api/v1/hubs/:id`) | `MISS` | `59.14 ms` |
| 3 (After `PATCH /api/v1/hubs/:id`) | `MISS` | `85.95 ms` |
| **Average MISS Time** | — | **`70.91 ms`** |
| 1 (Cached repeat request) | `HIT` | `4.09 ms` |
| 2 (Cached repeat request) | `HIT` | `5.36 ms` |
| 3 (Cached repeat request) | `HIT` | `2.15 ms` |
| **Average HIT Time** | — | **`3.87 ms`** |

---

## 10. Scaling Analysis (Multi-Instance Deployment)

If the SwiftParcel backend runs as three instances behind a load balancer, each instance's in-memory `node-cache` holds independent state and a `PATCH /api/v1/hubs/:id` invalidation on one instance will not clear the cache on the other two instances. Similarly, an in-process Node.js `EventEmitter` only invokes listeners inside the single process that emitted `parcel-booked`, risking lost or uneven notification processing. To scale horizontally, replace `node-cache` with a centralized Redis cache so all instances share cached data and invalidations, and replace in-process events with a shared message broker such as RabbitMQ or Redis Streams. Moving cache and event state out of process keeps every Express instance stateless and interchangeable behind the load balancer.
