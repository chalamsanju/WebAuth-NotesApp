import { useForm } from "react-hook-form";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import Link from "next/link";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiEye, FiEyeOff } from "react-icons/fi"; // Eye icons

// Strong Password Validation
const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>])(?=.*\d).{6,}$/;

export default function Login() {
  const { register, handleSubmit } = useForm();
  const { login, sendOtp, resetPassword } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("login"); // login | forgot | otp
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [info, setInfo] = useState("");
  const [showPassword, setShowPassword] = useState(false); // toggle eye icon

  // 🔹 Automatically clear messages after 2 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(""), 2000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  useEffect(() => {
    if (info) {
      const timer = setTimeout(() => setInfo(""), 2000);
      return () => clearTimeout(timer);
    }
  }, [info]);

  // 🔹 LOGIN HANDLER
  const onSubmit = async (data) => {
    setLoading(true);
    setError("");
    try {
      await login(data.email, data.password);
      router.push("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 SEND OTP HANDLER
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email) return setError("Please enter your email");
    setLoading(true);
    setError("");
    try {
      const res = await sendOtp(email);
      setInfo(res.message || "OTP sent successfully!");
      setMode("otp");
    } catch (err) {
      setError("Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 RESET PASSWORD HANDLER
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!otp || !newPassword)
      return setError("Please enter OTP and new password");

    // Validate strong password
    if (!passwordRegex.test(newPassword)) {
      return setError(
        "Password must contain 1 uppercase, 1 special character, and 1 number"
      );
    }

    setLoading(true);
    setError("");
    try {
      const res = await resetPassword(email, otp, newPassword);
      setInfo(res.message || "Password updated successfully!");
      setTimeout(() => setMode("login"), 2000);
    } catch (err) {
      setError("Invalid OTP or error resetting password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-indigo-200 to-purple-200 text-gray-800 overflow-hidden p-6">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="bg-white/30 backdrop-blur-lg shadow-2xl rounded-3xl p-10 max-w-md w-full flex flex-col items-center border border-white/50"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 100 }}
          className="w-20 h-20 mb-6 bg-gradient-to-br from-blue-600 to-indigo-500 rounded-2xl flex items-center justify-center text-white text-4xl font-bold shadow-md"
        >
          🔐
        </motion.div>

        {/* Title */}
        <h2 className="text-3xl font-extrabold text-center text-gray-800 mb-2">
          {mode === "login"
            ? "Welcome Back"
            : mode === "forgot"
            ? "Forgot Password?"
            : "Verify & Update Password"}
        </h2>
        <p className="text-center text-gray-600 mb-6">
          {mode === "login"
            ? "Log in to access your dashboard"
            : mode === "forgot"
            ? "Enter your email to receive an OTP"
            : "Enter the OTP and new password"}
        </p>

        {/* Alerts */}
        {error && (
          <p className="text-red-500 text-center mb-4 bg-red-50/70 py-2 px-3 rounded-md border border-red-200">
            {error}
          </p>
        )}
        {info && (
          <p className="text-green-600 text-center mb-4 bg-green-50/70 py-2 px-3 rounded-md border border-green-200">
            {info}
          </p>
        )}

        {/* Animated Forms */}
        <AnimatePresence mode="wait">
          {/* LOGIN FORM */}
          {mode === "login" && (
            <motion.form
              key="login"
              onSubmit={handleSubmit(onSubmit)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="w-full"
            >
              <input
                {...register("email")}
                type="email"
                placeholder="Email"
                className="w-full mb-4 p-3 border border-gray-300/50 rounded-lg bg-white/40 focus:ring-2 focus:ring-blue-400 outline-none placeholder-gray-500"
                required
              />
              <input
                {...register("password")}
                type="password"
                placeholder="Password"
                className="w-full mb-6 p-3 border border-gray-300/50 rounded-lg bg-white/40 focus:ring-2 focus:ring-blue-400 outline-none placeholder-gray-500"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-xl text-white font-semibold text-lg transition-all ${
                  loading
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 shadow-lg"
                }`}
              >
                {loading ? "Logging in..." : "Login"}
              </button>

              <div className="flex justify-between items-center mt-4 text-sm">
                <button
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="text-blue-700 hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <p className="text-center text-gray-700 mt-5">
                Don’t have an account?{" "}
                <Link
                  href="/register"
                  className="text-blue-700 hover:underline font-medium"
                >
                  Register here
                </Link>
              </p>
            </motion.form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {mode === "forgot" && (
            <motion.form
              key="forgot"
              onSubmit={handleSendOtp}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="w-full"
            >
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full mb-4 p-3 border border-gray-300/50 rounded-lg bg-white/40 focus:ring-2 focus:ring-blue-400 outline-none placeholder-gray-500"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-xl text-white font-semibold text-lg transition-all ${
                  loading
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 shadow-lg"
                }`}
              >
                {loading ? "Sending..." : "Send OTP"}
              </button>

              <button
                type="button"
                onClick={() => setMode("login")}
                className="w-full mt-4 text-blue-700 hover:underline text-center"
              >
                Back to Login
              </button>
            </motion.form>
          )}

          {/* OTP RESET FORM */}
          {mode === "otp" && (
            <motion.form
              key="otp"
              onSubmit={handleResetPassword}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="w-full"
            >
              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full mb-4 p-3 border border-gray-300/50 rounded-lg bg-white/40 focus:ring-2 focus:ring-blue-400 outline-none placeholder-gray-500"
                required
              />

              <div className="relative mb-6">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full p-3 border border-gray-300/50 rounded-lg bg-white/40 focus:ring-2 focus:ring-blue-400 outline-none placeholder-gray-500 pr-10"
                  required
                />
                <div
                  className="absolute right-3 top-3 text-gray-500 cursor-pointer"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <FiEye /> : <FiEyeOff />}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Must include 1 uppercase, 1 special character, and 1 number
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-xl text-white font-semibold text-lg transition-all ${
                  loading
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 shadow-lg"
                }`}
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
