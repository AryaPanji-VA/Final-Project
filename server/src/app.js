import express from "express";

import apiRouter from "./routes/index.js";
import authRouter from "./routes/auth.js";
import meRouter from "./routes/me.js";
import storiesRouter from "./routes/stories.js";
import universesRouter from "./routes/universes.js";
import chaptersRouter from "./routes/chapters.js";
import loreRouter from "./routes/lore.js";
import timelineRouter from "./routes/timeline.js";
import creatorsRouter from "./routes/creators.js";
import dashboardRouter from "./routes/dashboard.js";
import libraryRouter from "./routes/library.js";
import campaignsRouter from "./routes/campaigns.js";

const app = express();

app.use(express.json());

app.use((req, res, next) => {
  const startedAt = Date.now();

  res.on("finish", () => {
    const ms = Date.now() - startedAt;
    console.log(
      `${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`,
    );
  });

  next();
});

app.use("/api/auth", authRouter);
app.use("/api/me", meRouter);
app.use("/api/stories", storiesRouter);
app.use("/api/universes", universesRouter);
app.use("/api/chapters", chaptersRouter);
app.use("/api/lore", loreRouter);
app.use("/api/timeline", timelineRouter);
app.use("/api/creators", creatorsRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/library", libraryRouter);
app.use("/api/campaigns", campaignsRouter);
app.use("/api", apiRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan " });
});

app.use((err, req, res, next) => {
  void next;
  console.error("ERROR:", err.message);
  res.status(500).json({ error: "Terjadi kesalahan di server" });
});

export default app;
