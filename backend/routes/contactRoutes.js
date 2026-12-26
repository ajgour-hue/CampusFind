import { Router } from "express";
import { body } from "express-validator";
import { submitContactMessage } from "../controllers/contactController.js";
import { contactLimiter } from "../middleware/rateLimitMiddleware.js";
import { handleValidation } from "../middleware/validateMiddleware.js";

const router = Router();

router.post(
  "/",
  contactLimiter,
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage("Please enter your name (2-80 characters)."),
    body("email").trim().isEmail().withMessage("Please enter a valid email address."),
    body("message")
      .trim()
      .isLength({ min: 5, max: 2000 })
      .withMessage("Message must be between 5 and 2000 characters."),
  ],
  handleValidation,
  submitContactMessage
);

export default router;
