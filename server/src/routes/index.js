import { Router } from "express";

import { query } from "../db.js";

const router = Router();

router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "lorekeeper-api",
    time: new Date().toISOString(),
  });
});

router.get("/health/db", async (req, res) => {
  try {
    const { rows } = await query(
      "SELECT NOW() AS now, current_database() AS db",
    );
    res.json({ status: "ok", database: rows[0].db, time: rows[0].now });
  } catch (error) {
    console.error("DB ERROR:", error.message);
    res
      .status(500)
      .json({ status: "error", message: "Database tidak terhubung" });
  }
});

export default router;
