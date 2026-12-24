import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { listUniverses, getUniverse } from "../lib/repo.js";

const router = Router();

router.get("/", optionalAuth, async (req, res) => {
  try {
    if (req.query.mine === "1") {
      if (!req.user) {
        return res.status(401).json({ error: "Kamu harus masuk dulu" });
      }

      const universes = await listUniverses({
        where: "WHERE u.owner_id = $1",
        params: [req.user.id],
        viewerId: req.user.id,
      });

      return res.json({ universes });
    }

    const universes = await listUniverses({
      where: "WHERE u.visibility = 'public'",
      viewerId: req.user?.id ?? null,
    });

    return res.json({ universes });
  } catch (error) {
    console.error("UNIVERSES LIST ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil daftar universe" });
  }
});

router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const { rows } = await query(
      "SELECT owner_id, visibility FROM universes WHERE id::text = $1",
      [req.params.id],
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Universe tidak ditemukan" });
    }

    const isOwner = Boolean(req.user) && req.user.id === rows[0].owner_id;

    if (rows[0].visibility !== "public" && !isOwner) {
      return res.status(404).json({ error: "Universe tidak ditemukan" });
    }

    const universe = await getUniverse(req.params.id, {
      viewerId: req.user?.id ?? null,
    });

    return res.json({ universe });
  } catch (error) {
    console.error("UNIVERSE GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil universe" });
  }
});

router.post("/:id/open", requireAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `UPDATE universes SET opened_at = now()
       WHERE id::text = $1 AND owner_id = $2
       RETURNING id`,
      [req.params.id, req.user.id],
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Universe tidak ditemukan" });
    }

    return res.json({ ok: true });
  } catch (error) {
    console.error("UNIVERSE OPEN ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menandai universe dibuka" });
  }
});

export default router;
