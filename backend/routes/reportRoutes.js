import { Router } from "express";
import { body } from "express-validator";
import {
  createReport,
  deleteReport,
  getReportById,
  getReports,
  getStats,
  markReportReturned,
  updateReport,
} from "../controllers/reportController.js";
import { CATEGORIES, PLACES } from "../models/Report.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadPhoto } from "../middleware/uploadMiddleware.js";
import { handleValidation } from "../middleware/validateMiddleware.js";

const router = Router();

// All report endpoints require authentication
router.use(protect);

// Must be registered before /:id
router.get("/stats", getStats);

router.get("/", getReports);

router.get("/:id", getReportById);

router.post(
  "/",
  uploadPhoto.single("photo"),
  [
    body("type").isIn(["lost", "found"]).withMessage("Report type must be lost or found."),
    body("title")
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Item name must be between 2 and 100 characters."),
    body("category").isIn(CATEGORIES).withMessage("Please select a valid category."),
    body("place").isIn(PLACES).withMessage("Please select a valid campus place."),
    body("landmark")
      .optional({ values: "falsy" })
      .trim()
      .isLength({ max: 120 })
      .withMessage("Landmark cannot exceed 120 characters."),
    body("date")
      .notEmpty()
      .withMessage("Date is required.")
      .isISO8601()
      .withMessage("Please provide a valid date."),
    body("phone")
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage("Please enter a valid 10-digit contact number."),
    body("description")
      .trim()
      .isLength({ min: 5, max: 1000 })
      .withMessage("Description must be between 5 and 1000 characters."),
    body("latitude")
      .optional({ values: "falsy" })
      .isFloat({ min: -90, max: 90 })
      .withMessage("Invalid latitude."),
    body("longitude")
      .optional({ values: "falsy" })
      .isFloat({ min: -180, max: 180 })
      .withMessage("Invalid longitude."),
  ],
  handleValidation,
  createReport
);

router.patch(
  "/:id",
  uploadPhoto.single("photo"),
  [
    body("type")
      .optional()
      .isIn(["lost", "found"])
      .withMessage("Report type must be lost or found."),
    body("title")
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Item name must be between 2 and 100 characters."),
    body("category").optional().isIn(CATEGORIES).withMessage("Please select a valid category."),
    body("place").optional().isIn(PLACES).withMessage("Please select a valid campus place."),
    body("landmark")
      .optional({ values: "falsy" })
      .trim()
      .isLength({ max: 120 })
      .withMessage("Landmark cannot exceed 120 characters."),
    body("date").optional().isISO8601().withMessage("Please provide a valid date."),
    body("phone")
      .optional()
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage("Please enter a valid 10-digit contact number."),
    body("description")
      .optional()
      .trim()
      .isLength({ min: 5, max: 1000 })
      .withMessage("Description must be between 5 and 1000 characters."),
    body("status")
      .optional()
      .isIn(["open", "returned"])
      .withMessage("Status must be open or returned."),
  ],
  handleValidation,
  updateReport
);

router.patch("/:id/returned", markReportReturned);

router.delete("/:id", deleteReport);

export default router;
