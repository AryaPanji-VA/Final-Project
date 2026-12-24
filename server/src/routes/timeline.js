import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth, requireAuth, requireOwner } from "../middleware/auth.js";
import { mapEvent } from "../lib/map.js";
import { eventOwner } from "../lib/owners.js";
import { parse } from "../lib/validate.js";
import { eventCreateSchema, eventUpdateSchema } from "../schemas/content.js";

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

router.post("/universe/:universeId", requireAuth, async (req, res) => {
  const result = parse(eventCreateSchema, req.body ?? {});

  if (!result.ok) {
    return res
      .status(400)
      .json({ error: "Data tidak valid", fields: result.errors });
  }

  try {
    const owned = await query(
      "SELECT owner_id FROM universes WHERE id::text = $1",
      [req.params.universeId],
    );

    if (!owned.rows[0]) {
      return res.status(404).json({ error: "Universe tidak ditemukan" });
    }

    if (owned.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: "Kamu tidak punya akses ke sini" });
    }

    const { era, dateLabel, title, description, canon, sortKey } = result.data;

    const { rows } = await query(
      `INSERT INTO timeline_events
         (universe_id, era, date_label, title, description, canon, sort_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [req.params.universeId, era, dateLabel, title, description, canon, sortKey],
    );

    return res.status(201).json({ event: mapEvent(rows[0]) });
  } catch (error) {
    console.error("EVENT CREATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal membuat event" });
  }
});

router.patch("/:id", requireAuth, requireOwner(eventOwner), async (req, res) => {
  const result = parse(eventUpdateSchema, req.body ?? {});

  if (!result.ok) {
    return res
      .status(400)
      .json({ error: "Data tidak valid", fields: result.errors });
  }

  const data = result.data;
  const fields = [];
  const values = [];

  const push = (column, value) => {
    values.push(value);
    fields.push(`${column} = $${values.length}`);
  };

  if (data.era !== undefined) push("era", data.era);
  if (data.dateLabel !== undefined) push("date_label", data.dateLabel);
  if (data.title !== undefined) push("title", data.title);
  if (data.description !== undefined) push("description", data.description);
  if (data.canon !== undefined) push("canon", data.canon);
  if (data.sortKey !== undefined) push("sort_key", data.sortKey);

  if (fields.length === 0) {
    return res.status(400).json({ error: "Tidak ada data yang bisa diubah" });
  }

  try {
    values.push(req.params.id);

    const { rows } = await query(
      `UPDATE timeline_events SET ${fields.join(", ")}, updated_at = now()
       WHERE id::text = $${values.length}
       RETURNING *`,
      values,
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Event tidak ditemukan" });
    }

    return res.json({ event: mapEvent(rows[0]) });
  } catch (error) {
    console.error("EVENT UPDATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menyimpan event" });
  }
});

router.delete(
  "/:id",
  requireAuth,
  requireOwner(eventOwner),
  async (req, res) => {
    try {
      const { rowCount } = await query(
        "DELETE FROM timeline_events WHERE id::text = $1",
        [req.params.id],
      );

      if (rowCount === 0) {
        return res.status(404).json({ error: "Event tidak ditemukan" });
      }

      return res.json({ ok: true, deleted: req.params.id });
    } catch (error) {
      console.error("EVENT DELETE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menghapus event" });
    }
  },
);

export default router;
