import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth, requireAuth, requireOwner } from "../middleware/auth.js";
import { mapLore } from "../lib/map.js";
import { loreOwner } from "../lib/owners.js";
import { parse } from "../lib/validate.js";
import { loreCreateSchema, loreUpdateSchema } from "../schemas/content.js";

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

router.post("/universe/:universeId", requireAuth, async (req, res) => {
  const result = parse(loreCreateSchema, req.body ?? {});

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

    const { title, category, canon, summary, content, tags } = result.data;

    const { rows } = await query(
      `INSERT INTO lore_entries
         (universe_id, title, category, canon, summary, content, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [req.params.universeId, title, category, canon, summary, content, tags],
    );

    return res.status(201).json({ entry: mapLore(rows[0]) });
  } catch (error) {
    console.error("LORE CREATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal membuat entri lore" });
  }
});

router.patch("/:id", requireAuth, requireOwner(loreOwner), async (req, res) => {
  const result = parse(loreUpdateSchema, req.body ?? {});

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

  if (data.title !== undefined) push("title", data.title);
  if (data.category !== undefined) push("category", data.category);
  if (data.canon !== undefined) push("canon", data.canon);
  if (data.summary !== undefined) push("summary", data.summary);
  if (data.content !== undefined) push("content", data.content);
  if (data.tags !== undefined) push("tags", data.tags);

  if (fields.length === 0) {
    return res.status(400).json({ error: "Tidak ada data yang bisa diubah" });
  }

  try {
    values.push(req.params.id);

    const { rows } = await query(
      `UPDATE lore_entries SET ${fields.join(", ")}, updated_at = now()
       WHERE id::text = $${values.length}
       RETURNING *`,
      values,
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Entri tidak ditemukan" });
    }

    return res.json({ entry: mapLore(rows[0]) });
  } catch (error) {
    console.error("LORE UPDATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menyimpan entri lore" });
  }
});

router.delete(
  "/:id",
  requireAuth,
  requireOwner(loreOwner),
  async (req, res) => {
    try {
      const { rowCount } = await query(
        "DELETE FROM lore_entries WHERE id::text = $1",
        [req.params.id],
      );

      if (rowCount === 0) {
        return res.status(404).json({ error: "Entri tidak ditemukan" });
      }

      return res.json({ ok: true, deleted: req.params.id });
    } catch (error) {
      console.error("LORE DELETE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menghapus entri lore" });
    }
  },
);

export default router;