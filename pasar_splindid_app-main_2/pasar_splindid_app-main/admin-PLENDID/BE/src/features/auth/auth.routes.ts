import { Router } from "express";
import { requireAdmin, requireSuperAdmin } from "../../middleware/auth.middleware";
import { loginRateLimit } from "../../middleware/login-rate-limit.middleware";
import { authController } from "./auth.controller";

const router = Router();

router.post("/login", loginRateLimit, authController.login);
router.get("/admins", requireAdmin, authController.listAdmins);
router.post("/register", requireAdmin, requireSuperAdmin, authController.register);
router.delete("/admins/:id", requireAdmin, requireSuperAdmin, authController.deleteAdmin);
router.get("/me", requireAdmin, authController.me);
router.post("/logout", requireAdmin, authController.logout);
router.post("/change-password", requireAdmin, authController.changePassword);

export const authRouter = router;
