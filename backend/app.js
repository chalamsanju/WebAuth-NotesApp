const express = require("express");
require("express-async-errors");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth");
const notesRoutes = require("./routes/notes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Enable CORS for frontend
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000", // frontend URL
    methods: ["GET", "POST", "PUT", "DELETE"], // allow all necessary methods
    allowedHeaders: ["Content-Type", "Authorization"], // allow headers sent by frontend
    credentials: true, // enable cookies if needed
  })
);

app.use(express.json());
app.use(cookieParser());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/notes", notesRoutes);

// Test route (optional)
app.get("/", (req, res) => {
  res.send("API is running!");
});

// Error handler
app.use(errorHandler);

module.exports = app;
