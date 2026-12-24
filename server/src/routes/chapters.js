import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth, requireAuth, requireOwner } from "../middleware/auth.js";
import { mapChapter } from "../lib/map.js";
import { storyOwner, chapterOwner } from "../lib/owners.js";
import { parse } from "../lib/validate.js";
import {
  chapterCreateSchema,
  chapterUpdateSchema,
} from "../schemas/content.js";
import { countWords, nextChapterNumber } from "../lib/content-utils.js";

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

router.post(
  "/story/:storyId",
  requireAuth,
  requireOwner(storyOwner),
  async (req, res) => {
    const result = parse(chapterCreateSchema, req.body ?? {});

    if (!result.ok) {
      return res
        .status(400)
        .json({ error: "Data tidak valid", fields: result.errors });
    }

    try {
      const { title, content, status } = result.data;
      const chapterNumber = await nextChapterNumber(req.params.storyId);

      const { rows } = await query(
        `INSERT INTO chapters
           (story_id, chapter_number, title, content, status, words)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, story_id, chapter_number, title, status, words,
                   content, updated_at`,
        [
          req.params.storyId,
          chapterNumber,
          title,
          content,
          status,
          countWords(content),
        ],
      );

      await query(
        "UPDATE stories SET updated_at = now() WHERE id = $1",
        [req.params.storyId],
      );

      return res.status(201).json({ chapter: mapChapter(rows[0]) });
    } catch (error) {
      console.error("CHAPTER CREATE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal membuat bab" });
    }
  },
);

router.patch(
  "/:id",
  requireAuth,
  requireOwner(chapterOwner),
  async (req, res) => {
    const result = parse(chapterUpdateSchema, req.body ?? {});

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
    if (data.status !== undefined) push("status", data.status);
    if (data.chapterNumber !== undefined) {
      push("chapter_number", data.chapterNumber);
    }

    if (data.content !== undefined) {
      push("content", data.content);
      push("words", countWords(data.content));
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: "Tidak ada data yang bisa diubah" });
    }

    try {
      values.push(req.params.id);

      const { rows } = await query(
        `UPDATE chapters SET ${fields.join(", ")}, updated_at = now()
         WHERE id::text = $${values.length}
         RETURNING id, story_id, chapter_number, title, status, words,
                   content, updated_at`,
        values,
      );

      if (!rows[0]) {
        return res.status(404).json({ error: "Bab tidak ditemukan" });
      }

      await query("UPDATE stories SET updated_at = now() WHERE id = $1", [
        rows[0].story_id,
      ]);

      return res.json({ chapter: mapChapter(rows[0]) });
    } catch (error) {
      if (error.code === "23505") {
        return res
          .status(409)
          .json({ error: "Nomor bab itu sudah dipakai di cerita ini" });
      }

      console.error("CHAPTER UPDATE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menyimpan bab" });
    }
  },
);

router.delete(
  "/:id",
  requireAuth,
  requireOwner(chapterOwner),
  async (req, res) => {
    try {
      const { rows } = await query(
        "DELETE FROM chapters WHERE id::text = $1 RETURNING story_id",
        [req.params.id],
      );

      if (!rows[0]) {
        return res.status(404).json({ error: "Bab tidak ditemukan" });
      }

      await query("UPDATE stories SET updated_at = now() WHERE id = $1", [
        rows[0].story_id,
      ]);

      return res.json({ ok: true, deleted: req.params.id });
    } catch (error) {
      console.error("CHAPTER DELETE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menghapus bab" });
    }
  },
);

router.post("/story/:storyId/reorder", requireAuth, async (req, res) => {
  const order = req.body?.order;

  if (!Array.isArray(order) || order.length === 0) {
    return res.status(400).json({ error: "Kirim { order: [idBab, ...] }" });
  }

  try {
    const owner = await query(
      "SELECT author_id FROM stories WHERE id::text = $1",
      [req.params.storyId],
    );

    if (!owner.rows[0]) {
      return res.status(404).json({ error: "Cerita tidak ditemukan" });
    }

    if (owner.rows[0].author_id !== req.user.id) {
      return res.status(403).json({ error: "Kamu tidak punya akses ke sini" });
    }

    await query("BEGIN");

    try {
      for (let i = 0; i < order.length; i += 1) {
        await query(
          `UPDATE chapters SET chapter_number = $1, updated_at = now()
           WHERE id::text = $2 AND story_id::text = $3`,
          [i + 1 + 1000, order[i], req.params.storyId],
        );
      }

      for (let i = 0; i < order.length; i += 1) {
        await query(
          `UPDATE chapters SET chapter_number = $1
           WHERE id::text = $2 AND story_id::text = $3`,
          [i + 1, order[i], req.params.storyId],
        );
      }

      await query("COMMIT");
    } catch (error) {
      await query("ROLLBACK");
      throw error;
    }

    await query("UPDATE stories SET updated_at = now() WHERE id = $1", [
      req.params.storyId,
    ]);

    return res.json({ ok: true });
  } catch (error) {
    console.error("CHAPTER REORDER ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengurutkan bab" });
  }
});

export default router;
