import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { mapLore } from "../lib/map.js";

const router = Router();

async function readableUniverse(universeId, user) {
  const { rows } = await query(
    "SELECT id, owner_id, visibility FROM universes WHERE id::text = $1",
    [universeId],
  );

  if (!rows[0]) return null;
  if (rows[0].visibility === "public") return rows[0];
  if (user && user.id === rows[0].owner_id) return rows[0];

  return null;
}

router.get("/", optionalAuth, async (req, res) => {
  try {
    const { universe } = req.query;

    if (!universe) {
      return res.status(400).json({ error: "Parameter ?universe= wajib diisi" });
    }

    const readable = await readableUniverse(universe, req.user);

    if (!readable) {
      return res.status(404).json({ error: "Universe tidak ditemukan" });
    }

    const isOwner = Boolean(req.user) && req.user.id === readable.owner_id;

    const { rows } = await query(
      `SELECT * FROM lore_entries
       WHERE universe_id = $1
         AND ($2::boolean OR canon = 'canon')
       ORDER BY title`,
      [universe, isOwner],
    );

    return res.json({ entries: rows.map(mapLore) });
  } catch (error) {
    console.error("LORE LIST ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil entri lore" });
  }
});

router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT l.*, u.owner_id, u.visibility
       FROM lore_entries l
       JOIN universes u ON u.id = l.universe_id
       WHERE l.id::text = $1`,
      [req.params.id],
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Entri tidak ditemukan" });
    }

    const row = rows[0];
    const isOwner = Boolean(req.user) && req.user.id === row.owner_id;
    const isVisible = row.visibility === "public" && row.canon === "canon";

    if (!isOwner && !isVisible) {
      return res.status(404).json({ error: "Entri tidak ditemukan" });
    }

    return res.json({ entry: mapLore(row) });
  } catch (error) {
    console.error("LORE GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil entri lore" });
  }
});

export default router;
