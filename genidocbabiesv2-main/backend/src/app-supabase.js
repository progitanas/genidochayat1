const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
require("dotenv").config();

const app = express();
const frontendRoot = path.join(__dirname, "../../frontend");
const frontendDist = path.join(frontendRoot, "dist");
const frontendIndex = path.join(frontendDist, "index.html");
const hasReactBuild = fs.existsSync(frontendIndex);

// CORS Configuration - Allow frontend domains in production
const corsOptions = {
  origin: [
    "https://www.genidochayat.ma",
    "https://genidochayat.ma",
    "http://localhost:3000",
    "http://localhost:5000",
  ],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  optionsSuccessStatus: 200,
};

// Middleware - Don't use cors here, handled by Vercel serverless
// app.use(cors(corsOptions)); // Disabled - CORS handled in api/index.js
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use("/frontend", express.static(hasReactBuild ? frontendDist : frontendRoot));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Health check
app.get("/health", (req, res) =>
  res.json({ ok: true, message: "GeniDoc API running" }),
);

// Routes - Use Supabase auth controller
const authRoutes = require("./routes/auth-supabase.routes");
const adminRoutes = require("./routes/admin.routes");
const pediatreRoutes = require("./routes/pediatre.routes");
const tuteurRoutes = require("./routes/tuteur.routes");
const cardRoutes = require("./routes/card.routes");

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/pediatre", pediatreRoutes);
app.use("/api/tuteur", tuteurRoutes);
app.use("/api/cards", cardRoutes);

if (hasReactBuild) {
  app.get(/^\/frontend(?:\/.*)?$/, (req, res) => {
    res.sendFile(frontendIndex);
  });
}

module.exports = app;
