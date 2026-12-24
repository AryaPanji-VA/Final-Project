import { Router } from "express";

import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const PUBLIC_USER_FIELDS = `
  id, email, name, handle, bio, location,
  created_at AS "createdAt", updated_at AS "updatedAt"
`;

router.get("/", requireAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = $1`,
      [req.user.id],
    );

    if (!rows[0]) {
      return res
        .status(401)
        .json({ error: "Sesi tidak valid, silakan masuk lagi" });
    }

    return res.json({ user: rows[0] });
  } catch (error) {
    console.error("ME GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil profil" });
  }
});

router.patch("/", requireAuth, async (req, res) => {
  const body = req.body ?? {};

  const fields = [];
  const values = [];

  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    values.push(body.name.trim().slice(0, 60));
    fields.push(`name = $${values.length}`);
  }

  if (typeof body.bio === "string") {
    values.push(body.bio.slice(0, 500));
    fields.push(`bio = $${values.length}`);
  }

  if (typeof body.location === "string") {
    values.push(body.location.slice(0, 120));
    fields.push(`location = $${values.length}`);
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: "Tidak ada data yang bisa diubah" });
  }

  values.push(req.user.id);

  try {
    const { rows } = await query(
      `UPDATE users SET ${fields.join(", ")}, updated_at = now()
       WHERE id = $${values.length}
       RETURNING ${PUBLIC_USER_FIELDS}`,
      values,
    );

    return res.json({ user: rows[0] });
  } catch (error) {
    console.error("ME PATCH ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menyimpan profil" });
  }
});

export default router;
