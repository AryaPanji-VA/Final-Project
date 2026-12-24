import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { mapCreator } from "../lib/map.js";
import { listStories, listUniverses } from "../lib/repo.js";

const router = Router();

router.get("/", optionalAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.name, u.handle, u.bio, u.location, u.created_at,
              (SELECT count(*) FROM follows f WHERE f.creator_id = u.id)
                AS followers,
              (SELECT count(*) FROM stories s
                WHERE s.author_id = u.id AND s.status = 'published')
                AS story_count
       FROM users u
       ORDER BY followers DESC, u.name`,
    );

    return res.json({
      creators: rows.map((row) => ({
        ...mapCreator(row),
        storyCount: Number(row.story_count ?? 0),
      })),
    });
  } catch (error) {
    console.error("CREATORS LIST ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil daftar penulis" });
  }
});

router.get("/:handle", optionalAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.name, u.handle, u.bio, u.location, u.created_at,
              (SELECT count(*) FROM follows f WHERE f.creator_id = u.id)
                AS followers
       FROM users u
       WHERE u.handle = $1 OR u.id::text = $1`,
      [req.params.handle],
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Penulis tidak ditemukan" });
    }

    const creator = mapCreator(rows[0]);

    const [stories, universes] = await Promise.all([
      listStories({
        where: "WHERE s.author_id = $1 AND s.status = 'published'",
        params: [creator.id],
      }),
      listUniverses({
        where: "WHERE u.owner_id = $1 AND u.visibility = 'public'",
        params: [creator.id],
      }),
    ]);

    return res.json({ creator: { ...creator, stories, universes } });
  } catch (error) {
    console.error("CREATOR GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil profil penulis" });
  }
});

export default router;
