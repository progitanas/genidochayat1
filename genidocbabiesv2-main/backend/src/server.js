const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const localEnvPath = path.resolve(__dirname, "../.env");
const productionEnvPath = path.resolve(__dirname, "../.env.production");

if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
} else if (fs.existsSync(productionEnvPath)) {
  dotenv.config({ path: productionEnvPath });
} else {
  dotenv.config();
}

const useSupabase = process.env.USE_SUPABASE === "1";
const app = useSupabase ? require("./app-supabase") : require("./app");

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log("==========================================");
  console.log(`GeniDoc backend running on http://localhost:${PORT}`);
  console.log(`Mode: ${useSupabase ? "supabase" : "legacy"}`);
  console.log(`Health: http://localhost:${PORT}/health`);
  console.log("==========================================");
});

server.on("error", (error) => {
  console.error("Server error:", error);
  process.exit(1);
});
