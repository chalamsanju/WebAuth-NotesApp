import React, { useState, useEffect } from "react";
import axios from "axios";

function ResetPassword() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  // 🕐 Auto-hide messages for 2 seconds
  useEffect(() => {
    let timer;
    if (message) {
      timer = setTimeout(() => {
        setMessage("");
        setIsSuccess(false);
      }, 2000);
    }
    return () => clearTimeout(timer);
  }, [message]);

  // ✅ Send OTP
  const handleSendOtp = async () => {
    try {
      const res = await axios.post("http://localhost:5000/api/auth/send-otp", {
        email,
      });
      setMessage(res.data.message);
      setIsSuccess(true);
    } catch (err) {
      setMessage(
        err.response?.data?.message || "Failed to send OTP. Try again."
      );
      setIsSuccess(false);
    }
  };

  // ✅ Reset Password
  const handleResetPassword = async () => {
    try {
      const res = await axios.post(
        "http://localhost:5000/api/auth/reset-password",
        {
          email,
          otp,
          newPassword,
        }
      );
      setMessage(res.data.message);
      setIsSuccess(true);
    } catch (err) {
      setMessage(err.response?.data?.message || "Error resetting password.");
      setIsSuccess(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: "400px",
        margin: "auto",
        textAlign: "center",
        marginTop: "50px",
      }}
    >
      <h2>Reset Password</h2>
      <input
        type="email"
        placeholder="Enter your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ display: "block", margin: "10px auto", padding: "8px" }}
      />
      <button onClick={handleSendOtp} style={{ marginBottom: "15px" }}>
        Send OTP
      </button>
      <input
        type="text"
        placeholder="Enter OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        style={{ display: "block", margin: "10px auto", padding: "8px" }}
      />
      <input
        type="password"
        placeholder="Enter new password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        style={{ display: "block", margin: "10px auto", padding: "8px" }}
      />
      <button onClick={handleResetPassword}>Reset Password</button>
      {message && (
        <p
          style={{
            marginTop: "12px",
            color: isSuccess ? "green" : "red",
            fontWeight: "bold",
            transition: "opacity 0.5s ease-in-out",
          }}
        >
          {message}
        </p>
      )}
    </div>
  );
}

export default ResetPassword;
