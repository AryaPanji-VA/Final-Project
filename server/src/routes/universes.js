import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth, requireAuth, requireOwner } from "../middleware/auth.js";
import { listUniverses, getUniverse } from "../lib/repo.js";
import { universeOwner } from "../lib/owners.js";
import { parse } from "../lib/validate.js";
import {
  universeCreateSchema,
  universeUpdateSchema,
} from "../schemas/content.js";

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

router.post("/", requireAuth, async (req, res) => {
  const result = parse(universeCreateSchema, req.body ?? {});

  if (!result.ok) {
    return res
      .status(400)
      .json({ error: "Data tidak valid", fields: result.errors });
  }

  try {
    const { name, genre, description, visibility, tone } = result.data;

    const { rows } = await query(
      `INSERT INTO universes
         (owner_id, name, genre, description, visibility, tone)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [req.user.id, name, genre, description, visibility, tone ?? "ink"],
    );

    const universe = await getUniverse(rows[0].id, { viewerId: req.user.id });

    return res.status(201).json({ universe });
  } catch (error) {
    console.error("UNIVERSE CREATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal membuat universe" });
  }
});

router.patch(
  "/:id",
  requireAuth,
  requireOwner(universeOwner),
  async (req, res) => {
    const result = parse(universeUpdateSchema, req.body ?? {});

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

    if (data.name !== undefined) push("name", data.name);
    if (data.genre !== undefined) push("genre", data.genre);
    if (data.description !== undefined) push("description", data.description);
    if (data.visibility !== undefined) push("visibility", data.visibility);
    if (data.tone !== undefined) push("tone", data.tone);

    if (fields.length === 0) {
      return res.status(400).json({ error: "Tidak ada data yang bisa diubah" });
    }

    try {
      values.push(req.params.id);

      await query(
        `UPDATE universes SET ${fields.join(", ")}, updated_at = now()
         WHERE id::text = $${values.length}`,
        values,
      );

      const universe = await getUniverse(req.params.id, {
        viewerId: req.user.id,
      });

      return res.json({ universe });
    } catch (error) {
      console.error("UNIVERSE UPDATE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menyimpan universe" });
    }
  },
);

router.delete(
  "/:id",
  requireAuth,
  requireOwner(universeOwner),
  async (req, res) => {
    try {
      const { rowCount } = await query(
        "DELETE FROM universes WHERE id::text = $1",
        [req.params.id],
      );

      if (rowCount === 0) {
        return res.status(404).json({ error: "Universe tidak ditemukan" });
      }

      return res.json({ ok: true, deleted: req.params.id });
    } catch (error) {
      console.error("UNIVERSE DELETE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menghapus universe" });
    }
  },
);

export default router;
