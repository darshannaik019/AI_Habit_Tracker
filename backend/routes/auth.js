import express from "express";
import {
  register,
  login,
  me,
  updateProfile,
  refresh,
} from "../controllers/authController.js";

import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.get("/me", protect, me);
router.put("/profile", protect, updateProfile);

export default router;