const express = require("express");
const path = require("path");
const fs = require("fs");

const cors = require("cors");
const app = express();
const frontendRoot = path.join(__dirname, "../../frontend");
const frontendDist = path.join(frontendRoot, "dist");
const frontendIndex = path.join(frontendDist, "index.html");
const hasReactBuild = fs.existsSync(frontendIndex);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/frontend", express.static(hasReactBuild ? frontendDist : frontendRoot));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));


app.get("/health", (req, res) => res.json({ ok: true }));

const authRoutes = require("./routes/auth.routes");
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
