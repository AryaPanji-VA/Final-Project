import { Router } from "express";

import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { iso } from "../lib/map.js";

const router = Router();

function mapCampaign(row, quests = [], npcs = [], universe = null) {
  return {
    id: row.id,
    title: row.title,
    system: row.system,
    universeId: row.universe_id,
    creatorId: row.owner_id,
    description: row.description ?? "",
    setting: row.setting ?? "",
    status: row.status,
    sessions: row.session_count,
    updatedAt: iso(row.updated_at),
    quests: quests.map((q) => ({
      id: q.id,
      title: q.title,
      status: q.status,
    })),
    npcs: npcs.map((n) => ({
      id: n.id,
      name: n.name,
      role: n.role ?? "",
      note: n.note ?? "",
    })),
    notes: [],
    universe,
  };
}

async function loadCampaigns(where = "", params = []) {
  const { rows } = await query(
    `SELECT c.*, u.name AS unv_name, u.genre AS unv_genre
     FROM campaigns c
     LEFT JOIN universes u ON u.id = c.universe_id
     ${where}
     ORDER BY c.updated_at DESC`,
    params,
  );

  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);

  const quests = await query(
    `SELECT id, campaign_id, title, status FROM campaign_quests
     WHERE campaign_id = ANY($1::uuid[]) ORDER BY sort_order`,
    [ids],
  );

  const npcs = await query(
    `SELECT id, campaign_id, name, role, note FROM campaign_npcs
     WHERE campaign_id = ANY($1::uuid[])`,
    [ids],
  );

  return rows.map((row) =>
    mapCampaign(
      row,
      quests.rows.filter((q) => q.campaign_id === row.id),
      npcs.rows.filter((n) => n.campaign_id === row.id),
      row.unv_name
        ? {
            id: row.universe_id,
            name: row.unv_name,
            genre: row.unv_genre,
          }
        : null,
    ),
  );
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const campaigns = await loadCampaigns("WHERE c.owner_id = $1", [
      req.user.id,
    ]);

    return res.json({ campaigns });
  } catch (error) {
    console.error("CAMPAIGNS LIST ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil kampanye" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const found = await loadCampaigns("WHERE c.id::text = $1", [req.params.id]);

    if (!found[0]) {
      return res.status(404).json({ error: "Kampanye tidak ditemukan" });
    }

    if (found[0].creatorId !== req.user.id) {
      return res.status(403).json({ error: "Kamu tidak punya akses ke sini" });
    }

    return res.json({ campaign: found[0] });
  } catch (error) {
    console.error("CAMPAIGN GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil kampanye" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const body = req.body ?? {};

  if (!body.title || String(body.title).trim().length < 3) {
    return res
      .status(400)
      .json({ error: "Data tidak valid", fields: { title: "Judul minimal 3 karakter" } });
  }

  try {
    if (body.universeId) {
      const owned = await query(
        "SELECT owner_id FROM universes WHERE id::text = $1",
        [body.universeId],
      );

      if (!owned.rows[0]) {
        return res.status(404).json({ error: "Universe tidak ditemukan" });
      }

      if (owned.rows[0].owner_id !== req.user.id) {
        return res.status(403).json({ error: "Universe itu bukan milikmu" });
      }
    }

    const { rows } = await query(
      `INSERT INTO campaigns
         (owner_id, universe_id, title, system, description, setting, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.id,
        body.universeId || null,
        String(body.title).trim(),
        body.system ?? "",
        body.description ?? "",
        body.setting ?? "",
        body.status ?? "in progress",
      ],
    );

    const created = await loadCampaigns("WHERE c.id = $1", [rows[0].id]);

    return res.status(201).json({ campaign: created[0] });
  } catch (error) {
    console.error("CAMPAIGN CREATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal membuat kampanye" });
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const found = await loadCampaigns("WHERE c.id::text = $1", [req.params.id]);

    if (!found[0]) {
      return res.status(404).json({ error: "Kampanye tidak ditemukan" });
    }

    if (found[0].creatorId !== req.user.id) {
      return res.status(403).json({ error: "Kamu tidak punya akses ke sini" });
    }

    const body = req.body ?? {};
    const fields = [];
    const values = [];

    const push = (column, value) => {
      values.push(value);
      fields.push(`${column} = $${values.length}`);
    };

    if (typeof body.title === "string") push("title", body.title.trim());
    if (typeof body.system === "string") push("system", body.system);
    if (typeof body.description === "string") {
      push("description", body.description);
    }
    if (typeof body.setting === "string") push("setting", body.setting);
    if (typeof body.status === "string") push("status", body.status);
    if (typeof body.sessions === "number") {
      push("session_count", body.sessions);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: "Tidak ada data yang bisa diubah" });
    }

    values.push(req.params.id);

    await query(
      `UPDATE campaigns SET ${fields.join(", ")}, updated_at = now()
       WHERE id::text = $${values.length}`,
      values,
    );

    const updated = await loadCampaigns("WHERE c.id::text = $1", [
      req.params.id,
    ]);

    return res.json({ campaign: updated[0] });
  } catch (error) {
    console.error("CAMPAIGN UPDATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menyimpan kampanye" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { rowCount } = await query(
      "DELETE FROM campaigns WHERE id::text = $1 AND owner_id = $2",
      [req.params.id, req.user.id],
    );

    if (rowCount === 0) {
      return res.status(404).json({ error: "Kampanye tidak ditemukan" });
    }

    return res.json({ ok: true, deleted: req.params.id });
  } catch (error) {
    console.error("CAMPAIGN DELETE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menghapus kampanye" });
  }
});

export default router;
