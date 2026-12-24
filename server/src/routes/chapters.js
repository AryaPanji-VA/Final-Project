import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { mapChapter } from "../lib/map.js";

const router = Router();

router.get("/", optionalAuth, async (req, res) => {
  try {
    const { story } = req.query;

    if (!story) {
      return res.status(400).json({ error: "Parameter ?story= wajib diisi" });
    }

    const peek = await query(
      "SELECT author_id, status FROM stories WHERE id::text = $1",
      [story],
    );

    if (!peek.rows[0]) {
      return res.status(404).json({ error: "Cerita tidak ditemukan" });
    }

    const isOwner = req.user && req.user.id === peek.rows[0].author_id;

    if (peek.rows[0].status !== "published" && !isOwner) {
      return res.status(404).json({ error: "Cerita tidak ditemukan" });
    }

    const { rows } = await query(
      `SELECT id, story_id, chapter_number, title, status, words, content,
              updated_at
       FROM chapters
       WHERE story_id = $1
         AND ($2::boolean OR status = 'published')
       ORDER BY chapter_number`,
      [story, Boolean(isOwner)],
    );

    return res.json({ chapters: rows.map((row) => mapChapter(row)) });
  } catch (error) {
    console.error("CHAPTERS LIST ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil daftar bab" });
  }
});

router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT c.id, c.story_id, c.chapter_number, c.title, c.status, c.words,
              c.content, c.updated_at, s.author_id, s.slug AS story_slug,
              s.title AS story_title
       FROM chapters c
       JOIN stories s ON s.id = c.story_id
       WHERE c.id::text = $1`,
      [req.params.id],
    );

    if (!rows[0]) {
      return res.status(404).json({ error: "Bab tidak ditemukan" });
    }

    const row = rows[0];
    const isOwner = req.user && req.user.id === row.author_id;

    if (row.status !== "published" && !isOwner) {
      return res.status(404).json({ error: "Bab tidak ditemukan" });
    }

    return res.json({
      chapter: {
        ...mapChapter(row),
        storySlug: row.story_slug,
        storyTitle: row.story_title,
      },
    });
  } catch (error) {
    console.error("CHAPTER GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil bab" });
  }
});

export default router;
