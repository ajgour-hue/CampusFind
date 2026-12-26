import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import { apiLimiter } from "./middleware/rateLimitMiddleware.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import { UPLOADS_DIR } from "./middleware/uploadMiddleware.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Trust proxy in production (Render / Vercel / reverse proxies)
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Security headers (allow cross-origin images served from /uploads or Cloudinary)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS configuration
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parsers & cookies
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());

// Prevent MongoDB operator injection ($gt, $ne, etc.)
app.use(mongoSanitize());

// Global API rate limiter
app.use("/api", apiLimiter);

// Serve locally uploaded fallback images (used only when Cloudinary creds are unset)
app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    dotfiles: "ignore",
    index: false,
    maxAge: "7d",
  })
);

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/contact", contactRoutes);

// 404 & centralized error handler
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`CampusFind API server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

startServer();
