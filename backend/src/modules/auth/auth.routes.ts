import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { authenticate } from "../../middleware/authenticate";
import {
  acceptInvitationController,
  forgotPasswordController,
  loginController,
  logoutController,
  meController,
  refreshController,
  resetPasswordController,
} from "./auth.controller";

const router = Router();
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many login attempts. Try again later." },
});
const recoveryRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many account recovery attempts. Try again later." },
});
const invitationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many invitation attempts. Try again later." },
});

router.post("/login", loginRateLimit, loginController);
router.post("/refresh", loginRateLimit, refreshController);
router.post("/logout", logoutController);
router.post("/forgot-password", recoveryRateLimit, forgotPasswordController);
router.post("/reset-password", recoveryRateLimit, resetPasswordController);
router.post("/invitations/accept", invitationRateLimit, acceptInvitationController);
router.get("/me", authenticate, meController);
export default router;
