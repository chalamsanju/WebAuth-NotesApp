import { useForm } from "react-hook-form";
import { useRouter } from "next/router";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "../context/AuthContext";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { FiEye, FiEyeOff } from "react-icons/fi"; // Make sure react-icons is installed

// Strong Password Validation
const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>])(?=.*\d).{6,}$/;

const schema = z.object({
  name: z.string().min(2, "Name must have at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .regex(
      passwordRegex,
      "Password must contain 1 uppercase, 1 special character, and 1 number"
    ),
});

export default function Register() {
  const {
    register: registerField,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const { register } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false); // toggle password visibility

  const onSubmit = async (data) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await register(data.name, data.email, data.password);
      setSuccess("🎉 Registration successful! Redirecting to login...");
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err) {
      setError(err?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-indigo-200 to-purple-200 p-6 text-gray-800 overflow-hidden">
      <motion.form
        onSubmit={handleSubmit(onSubmit)}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="bg-white/30 backdrop-blur-lg shadow-2xl rounded-3xl p-10 max-w-md w-full flex flex-col items-center border border-white/50 transition-transform hover:scale-105"
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: "spring", stiffness: 100 }}
          className="w-20 h-20 mb-6 bg-gradient-to-br from-blue-600 to-indigo-500 rounded-2xl flex items-center justify-center text-white text-4xl font-bold shadow-md"
        >
          📝
        </motion.div>

        <h2 className="text-3xl font-extrabold text-center text-gray-800 mb-2">
          Create Account
        </h2>
        <p className="text-center text-gray-600 mb-6">
          Sign up to start creating notes
        </p>

        {success && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-green-600 text-center mb-4 bg-green-50/70 py-2 px-3 rounded-md border border-green-200"
          >
            {success}
          </motion.p>
        )}

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red-500 text-center mb-4 bg-red-50/70 py-2 px-3 rounded-md border border-red-200"
          >
            {error}
          </motion.p>
        )}

        {/* Name */}
        <div className="mb-3 w-full">
          <input
            {...registerField("name")}
            placeholder="Full Name"
            className="w-full p-3 border border-gray-300/50 rounded-lg bg-white/40 backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all placeholder-gray-500"
          />
          {errors.name && (
            <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
          )}
        </div>

        {/* Email */}
        <div className="mb-3 w-full">
          <input
            {...registerField("email")}
            placeholder="Email Address"
            type="email"
            className="w-full p-3 border border-gray-300/50 rounded-lg bg-white/40 backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all placeholder-gray-500"
          />
          {errors.email && (
            <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div className="mb-6 w-full relative">
          <input
            {...registerField("password")}
            type={showPassword ? "text" : "password"} // toggle password visibility
            placeholder="Password"
            className="w-full p-3 border border-gray-300/50 rounded-lg bg-white/40 backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all placeholder-gray-500 pr-10"
          />
          <div
            className="absolute right-3 top-3 text-gray-500 cursor-pointer"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? <FiEye /> : <FiEyeOff />} {/* swapped */}
          </div>
          {errors.password ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-red-500 text-sm mt-1"
            >
              {errors.password.message}
            </motion.p>
          ) : (
            <p className="text-xs text-gray-500 mt-1">
              Must include 1 uppercase, 1 special character, and 1 number.
            </p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className={`w-full py-3 rounded-xl text-white font-semibold text-lg transition-all ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 shadow-lg"
          }`}
        >
          {loading ? "Creating Account..." : "Register"}
        </button>

        {/* Login Link */}
        <p className="text-center text-gray-700 mt-5">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-blue-700 hover:underline font-medium"
          >
            Login here
          </Link>
        </p>
      </motion.form>
    </div>
  );
}
