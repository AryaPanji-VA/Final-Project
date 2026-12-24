import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { mapEvent } from "../lib/map.js";

const router = Router();

router.get("/", optionalAuth, async (req, res) => {
  try {
    const { universe } = req.query;

    if (!universe) {
      return res.status(400).json({ error: "Parameter ?universe= wajib diisi" });
    }

    const peek = await query(
      "SELECT owner_id, visibility FROM universes WHERE id::text = $1",
      [universe],
    );

    if (!peek.rows[0]) {
      return res.status(404).json({ error: "Universe tidak ditemukan" });
    }

    const isOwner = Boolean(req.user) && req.user.id === peek.rows[0].owner_id;

    if (peek.rows[0].visibility !== "public" && !isOwner) {
      return res.status(404).json({ error: "Universe tidak ditemukan" });
    }

    const { rows } = await query(
      `SELECT * FROM timeline_events
       WHERE universe_id = $1
         AND ($2::boolean OR canon = 'canon')
       ORDER BY sort_key, date_label`,
      [universe, isOwner],
    );

    return res.json({ events: rows.map(mapEvent) });
  } catch (error) {
    console.error("TIMELINE LIST ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil timeline" });
  }
});

export default router;
