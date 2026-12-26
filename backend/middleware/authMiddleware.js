import User from "../models/User.js";
import { verifyAuthToken } from "../utils/tokenService.js";

export const COOKIE_NAME = "campusfind_token";

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    const decoded = verifyAuthToken(token);
    const user = await User.findById(decoded.sub);

    if (!user || !user.isVerified) {
      return res.status(401).json({
        success: false,
        message: "Session is no longer valid. Please log in again.",
      });
    }

    if ((user.tokenVersion || 0) !== (decoded.tv || 0)) {
      return res.status(401).json({
        success: false,
        message: "Session expired due to password change. Please log in again.",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session. Please log in again.",
    });
  }
};
