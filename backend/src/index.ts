import express from "express";
import snowRouter from "./routes/snow";
import resortsRouter from "./routes/resorts";
import { warmCache } from "./services/cacheWarmer";

const app = express();
const port = process.env.PORT || 3000;

const CACHE_WARM_INTERVAL_MS = 23 * 60 * 60 * 1000;

app.get("/", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/snow", snowRouter);
app.use("/api/resorts", resortsRouter);

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  warmCache();
  setInterval(warmCache, CACHE_WARM_INTERVAL_MS);
});
