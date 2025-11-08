const express = require("express");
const { body } = require("express-validator");
const {
  register,
  login,
  getProfile,
  sendOtp,
  resetPassword,
} = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const User = require("../models/User");

const router = express.Router();

// ✅ Register route
router.post(
  "/register",
  [
    body("name").isLength({ min: 2 }).withMessage("Name is too short"),
    body("email").isEmail().withMessage("Invalid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  register
);

// ✅ Login route
router.post(
  "/login",
  [body("email").isEmail(), body("password").exists()],
  login
);

// ✅ Get user profile
router.get("/profile", authMiddleware, getProfile);

// ✅ Update profile (optional)
router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const user = await User.findById(req.userId);

    if (!user) return res.status(404).json({ message: "User not found" });

    if (name) user.name = name;
    if (email) user.email = email;
    if (password) {
      const bcrypt = require("bcryptjs");
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
    }

    await user.save();
    res.json({
      message: "Profile updated successfully",
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Profile update error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Forgot Password → Send OTP
router.post("/send-otp", sendOtp);

// ✅ Reset Password (after OTP verification)
router.post("/reset-password", resetPassword);

module.exports = router;
