import express from "express";
import apiRouter from "./routes/index.js";
import authRouter from "./routes/auth.js";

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
app.use("/api", apiRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan " });
});

app.use((err, req, res, next) => {
  console.error("ERROR:", err.message);
  res.status(500).json({ error: "Terjadi kesalahan di server" });
});

export default app;
