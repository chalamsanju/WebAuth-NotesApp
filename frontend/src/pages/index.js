import Link from "next/link";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-100 via-indigo-200 to-purple-200 text-gray-800 overflow-hidden">
      {/* Floating Header */}
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="absolute top-0 w-full flex justify-between items-center px-8 py-4 backdrop-blur-md bg-white/30 border-b border-white/40 shadow-sm"
      >
        <h1 className="text-2xl font-bold text-blue-700 tracking-tight">
          📝 Notes App
        </h1>
        <nav className="flex items-center gap-4 text-sm font-medium">
          {user ? (
            <>
              <Link href="/dashboard" className="text-blue-700 hover:underline">
                Dashboard
              </Link>
              <Link href="/profile" className="text-blue-700 hover:underline">
                Profile
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-blue-700">
                Login
              </Link>
              <Link href="/register" className="hover:text-blue-700">
                Register
              </Link>
            </>
          )}
        </nav>
      </motion.header>

      {/* Glass Card */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="bg-white/40 backdrop-blur-lg shadow-2xl rounded-3xl p-10 max-w-md w-full text-center border border-white/50 mt-20"
      >
        <div className="mb-5">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 100 }}
            className="w-20 h-20 mx-auto bg-gradient-to-br from-blue-600 to-indigo-500 rounded-2xl flex items-center justify-center text-white text-5xl font-bold shadow-md"
          >
            🗒️
          </motion.div>
        </div>

        <h1 className="text-4xl font-extrabold text-gray-800 mb-3 tracking-tight">
          Welcome to <span className="text-blue-600">Notes App</span>
        </h1>
        <p className="text-gray-600 mb-6">
          Save your thoughts, ideas, and reminders — all in one simple
          dashboard.
        </p>

        {user ? (
          <>
            <p className="text-lg mb-6">
              👋 Welcome back,{" "}
              <span className="font-semibold text-blue-700">{user.name}</span>!
            </p>
            <Link
              href="/dashboard"
              className="inline-block w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-xl hover:opacity-90 transition-all duration-200"
            >
              Go to Dashboard
            </Link>
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <Link
              href="/login"
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-xl hover:opacity-90 transition-all duration-200"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="w-full border-2 border-blue-600 text-blue-700 font-semibold py-3 rounded-xl hover:bg-blue-50 transition-all duration-200"
            >
              Register
            </Link>
          </div>
        )}
      </motion.div>

      {/* Footer */}
      <footer className="mt-10 text-gray-500 text-sm text-center flex flex-col items-center gap-2">
        <div className="w-24 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full" />
        <p>
          © {new Date().getFullYear()} Notes App — Built by ❤️
          <a
            href="https://github.com/chalamsanju"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 hover:underline font-medium"
          >
            Chalam Sanjay
          </a>
        </p>
      </footer>
    </div>
  );
}
