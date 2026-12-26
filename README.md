# CampusFind – Lost & Found Portal (MERN Stack)

A full-stack college Lost & Found portal converted from HTML/CSS/Vanilla JS into a complete **MERN Stack** application (**MongoDB, Express.js, React + Vite, Node.js**) while preserving the original CampusFind design, color scheme, typography, dark/light theme, modals, toast notifications, and responsive layouts.

> Original files (`index.html`, `style.css`, `script.js`) are preserved inside [`legacy/`](./legacy/) for reference.

---

## Tech Stack

**Frontend**
- React 18 with Vite
- React Router DOM v6
- Axios (cookie-based sessions with `withCredentials: true`)
- Preserved original CSS design system (`Poppins`, Font Awesome 6.5.1, light/dark themes)

**Backend**
- Node.js & Express.js
- MongoDB & Mongoose ODM
- JWT Authentication stored in HTTP-only cookies
- bcryptjs password hashing
- Cryptographically secure 6-digit OTP verification (HMAC-SHA256 hashed, 2-min expiry, 30s resend cooldown)
- Nodemailer SMTP support (with safe dev-only OTP mode when SMTP is unset)
- Multer image uploads with magic-byte validation & 5 MB size limit
- Cloudinary integration (with safe local disk `/uploads` fallback when Cloudinary credentials are unset)
- Security middleware: Helmet, CORS allowlist, `express-rate-limit`, `express-mongo-sanitize`, `express-validator`, centralized error handler

---

## Project Structure

```text
CampusFind/
├── legacy/                    # Preserved original HTML, CSS, and Vanilla JS
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── components/
│       │   ├── AuthLayout.jsx
│       │   ├── Footer.jsx
│       │   ├── ItemCard.jsx
│       │   ├── ItemModal.jsx
│       │   ├── Loader.jsx
│       │   ├── Navbar.jsx
│       │   ├── OtpInput.jsx
│       │   ├── ProtectedRoute.jsx
│       │   └── Toast.jsx
│       ├── constants/
│       │   └── campus.js
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   ├── ThemeContext.jsx
│       │   └── ToastContext.jsx
│       ├── hooks/
│       │   └── useReports.js
│       ├── pages/
│       │   ├── Contact.jsx
│       │   ├── Dashboard.jsx
│       │   ├── ForgotPassword.jsx
│       │   ├── Gallery.jsx
│       │   ├── Home.jsx
│       │   ├── Items.jsx
│       │   ├── Location.jsx
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   └── ReportItem.jsx
│       ├── services/
│       │   └── api.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── contactController.js
│   │   └── reportController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimitMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── Message.js
│   │   ├── OtpVerification.js
│   │   ├── Report.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── contactRoutes.js
│   │   └── reportRoutes.js
│   ├── utils/
│   │   ├── emailService.js
│   │   ├── otpService.js
│   │   └── tokenService.js
│   ├── uploads/               # Fallback local image storage (gitignored)
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## Local Setup & Running

### Prerequisites
- Node.js 18+ (tested on Node 22)
- MongoDB running locally (`mongodb://127.0.0.1:27017/campusfind`) **or** a MongoDB Atlas connection string

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB URI and a strong random `JWT_SECRET` (at least 32 characters).

Start the backend server:

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

The API runs on `http://localhost:5000` (health check: `GET /api/health`).

### 2. Frontend Setup

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` requests to `http://localhost:5000` automatically in development.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Server port (default: `5000`) |
| `MONGO_URI` | **Yes** | MongoDB local or Atlas connection string |
| `JWT_SECRET` | **Yes** | Long random signing secret (min 16 chars, recommend 32+) |
| `JWT_EXPIRES_IN` | No | Standard session duration (default: `1d`) |
| `JWT_REMEMBER_EXPIRES_IN` | No | Remember-me session duration (default: `30d`) |
| `CLIENT_URL` | **Yes** | Allowed frontend origin(s), comma-separated (e.g. `http://localhost:5173`) |
| `NODE_ENV` | No | `development` or `production` |
| `DEV_EXPOSE_OTP` | No | Development-only flag (`true` returns `devOtp` in API response for testing). **Never enable in production.** |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` | Optional | SMTP credentials for sending real email OTPs (Gmail App Password, Brevo, SendGrid, etc.) |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_FOLDER` | Optional | Cloudinary image storage. When omitted, images safely save to `backend/uploads/` and are served from `/uploads/*`. |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Prod only | Leave empty in local dev to use Vite proxy. In production, set to `https://your-backend.onrender.com/api`. |

---

## API Documentation

### Health
- `GET /api/health` – Server status check

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Validate fields, check duplicates, save pending registration + send 6-digit OTP (no active `User` created yet) |
| `POST` | `/api/auth/verify-otp` | Public | Verify 6-digit OTP (`purpose: "register"` creates verified user; `purpose: "reset"` returns single-use `resetToken`) |
| `POST` | `/api/auth/resend-otp` | Public | Resend OTP after 30-second cooldown |
| `POST` | `/api/auth/login` | Public | Login with email or mobile number + password; sets HTTP-only cookie (`campusfind_token`) |
| `POST` | `/api/auth/logout` | Public | Clear HTTP-only authentication cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user |
| `POST` | `/api/auth/forgot-password` | Public | Verify account exists and send password-reset OTP |
| `POST` | `/api/auth/reset-password` | Public | Reset password with verified `resetToken`; increments `tokenVersion` to invalidate existing sessions |

### Reports (`/api/reports`) — All Protected
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/reports` | Paginated list with query filters: `search`, `type`, `category`, `status`, `mine`, `sort` (`date_desc`/`date_asc`), `page`, `limit` |
| `GET` | `/api/reports/stats` | Dynamic MongoDB counts: `totalLost`, `totalFound`, `totalReturned`, `totalReports`, `myReports` |
| `GET` | `/api/reports/:id` | Single report details |
| `POST` | `/api/reports` | Create report (`multipart/form-data`, optional `photo` max 5 MB) |
| `PATCH` | `/api/reports/:id` | Update report (owner only; optional photo replacement or `removePhoto=true`) |
| `PATCH` | `/api/reports/:id/returned` | Mark report as `returned` (owner only) |
| `DELETE` | `/api/reports/:id` | Delete report and its stored image (owner only) |

### Contact (`/api/contact`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/contact` | Public | Validate and save contact message in MongoDB |

---

## Deploying to Render (Backend) & Vercel (Frontend)

### Backend on Render
1. Push your repository to GitHub (confirm `.env` is ignored by `.gitignore`).
2. Create a new **Web Service** on Render pointing to the `backend` root directory.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add Environment Variables:
   - `NODE_ENV=production`
   - `DEV_EXPOSE_OTP=false`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-random-32+-char-secret>`
   - `CLIENT_URL=https://your-app.vercel.app`
   - `SMTP_*` and `CLOUDINARY_*` (recommended for production)
6. Note: Render's ephemeral disk resets on redeploy, so configure **Cloudinary** in production for persistent report photos.

### Frontend on Vercel
1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework preset: **Vite** (`npm run build`, output directory `dist`).
4. Add Environment Variable:
   - `VITE_API_URL=https://your-render-service.onrender.com/api`
5. Deploy, then add the deployed Vercel domain to `CLIENT_URL` in Render so CORS and cross-site HTTP-only cookies (`SameSite=None; Secure`) work cleanly.

---

## Optional Campus Photos
To show your own JNCT campus photos instead of fallback demo photos, place `jnct1.jpg` through `jnct6.jpg` inside `frontend/public/images/`.
#   C a m p u s F i n d  
 