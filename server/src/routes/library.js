import { Router } from "express";

import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { listStories } from "../lib/repo.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;

    const stats = await query(
      `SELECT
         (SELECT count(*) FROM bookmarks WHERE user_id = $1) AS bookmarks,
         (SELECT count(*) FROM follows WHERE follower_id = $1) AS follows,
         (SELECT count(*) FROM reading_progress WHERE user_id = $1) AS progress`,
      [userId],
    );

    const bookmarks = await query(
      `SELECT story_id FROM bookmarks WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId],
    );

    const following = await query(
      `SELECT u.id, u.name, u.handle, u.bio, u.location, u.created_at,
              (SELECT count(*) FROM stories s
                WHERE s.author_id = u.id AND s.status = 'published')
                AS story_count
       FROM follows f
       JOIN users u ON u.id = f.creator_id
       WHERE f.follower_id = $1
       ORDER BY f.created_at DESC`,
      [userId],
    );

    const progressRows = await query(
      `SELECT p.story_id, p.chapter_id, p.percent, p.updated_at
       FROM reading_progress p
       WHERE p.user_id = $1
       ORDER BY p.updated_at DESC`,
      [userId],
    );

    const storyIds = [
      ...bookmarks.rows.map((r) => r.story_id),
      ...progressRows.rows.map((r) => r.story_id),
    ];

    const stories = storyIds.length
      ? await listStories({
          where: "WHERE s.id = ANY($1::uuid[])",
          params: [[...new Set(storyIds)]],
        })
      : [];

    const byId = new Map(stories.map((story) => [story.id, story]));

    return res.json({
      counts: {
        bookmarks: Number(stats.rows[0].bookmarks),
        following: Number(stats.rows[0].follows),
        reading: Number(stats.rows[0].progress),
      },
      bookmarks: bookmarks.rows
        .map((r) => byId.get(r.story_id))
        .filter(Boolean),
      following: following.rows.map((row) => ({
        id: row.id,
        name: row.name,
        handle: row.handle,
        bio: row.bio ?? "",
        location: row.location ?? "",
        joined: row.created_at,
        storyCount: Number(row.story_count ?? 0),
      })),
      progress: progressRows.rows
        .map((r) => {
          const story = byId.get(r.story_id);
          if (!story) return null;
          return {
            story,
            chapterId: r.chapter_id,
            percent: r.percent,
            at: r.updated_at,
          };
        })
        .filter(Boolean),
    });
  } catch (error) {
    console.error("LIBRARY GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil library" });
  }
});

router.post("/bookmarks/:storyId", requireAuth, async (req, res) => {
  try {
    const story = await query(
      "SELECT id FROM stories WHERE id::text = $1 AND status = 'published'",
      [req.params.storyId],
    );

    if (!story.rows[0]) {
      return res.status(404).json({ error: "Cerita tidak ditemukan" });
    }

    const { rows } = await query(
      `INSERT INTO bookmarks (user_id, story_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING
       RETURNING story_id`,
      [req.user.id, story.rows[0].id],
    );

    return res.json({ ok: true, bookmarked: rows.length > 0 });
  } catch (error) {
    console.error("BOOKMARK ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menyimpan bookmark" });
  }
});

router.delete("/bookmarks/:storyId", requireAuth, async (req, res) => {
  try {
    await query(
      "DELETE FROM bookmarks WHERE user_id = $1 AND story_id::text = $2",
      [req.user.id, req.params.storyId],
    );

    return res.json({ ok: true, bookmarked: false });
  } catch (error) {
    console.error("UNBOOKMARK ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menghapus bookmark" });
  }
});

router.put("/progress/:storyId", requireAuth, async (req, res) => {
  const percent = Number(req.body?.percent);
  const chapterId = req.body?.chapterId ?? null;

  if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
    return res
      .status(400)
      .json({ error: "percent harus bilangan bulat 0 sampai 100" });
  }

  try {
    const { rows } = await query(
      `INSERT INTO reading_progress
         (user_id, story_id, chapter_id, percent, updated_at)
       VALUES ($1, $2::uuid, $3, $4, now())
       ON CONFLICT (user_id, story_id)
       DO UPDATE SET chapter_id = EXCLUDED.chapter_id,
                     percent = EXCLUDED.percent,
                     updated_at = now()
       RETURNING story_id, chapter_id, percent, updated_at`,
      [req.user.id, req.params.storyId, chapterId, percent],
    );

    return res.json({
      progress: {
        storyId: rows[0].story_id,
        chapterId: rows[0].chapter_id,
        percent: rows[0].percent,
        at: rows[0].updated_at,
      },
    });
  } catch (error) {
    console.error("PROGRESS ERROR:", error.message);
    return res.status(500).json({ error: "Gagal menyimpan progres baca" });
  }
});

router.post("/follows/:creatorId", requireAuth, async (req, res) => {
  if (req.params.creatorId === req.user.id) {
    return res.status(400).json({ error: "Tidak bisa mengikuti diri sendiri" });
  }

  try {
    const creator = await query("SELECT id FROM users WHERE id::text = $1", [
      req.params.creatorId,
    ]);

    if (!creator.rows[0]) {
      return res.status(404).json({ error: "Penulis tidak ditemukan" });
    }

    const { rows } = await query(
      `INSERT INTO follows (follower_id, creator_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING
       RETURNING creator_id`,
      [req.user.id, creator.rows[0].id],
    );

    return res.json({ ok: true, following: rows.length > 0 });
  } catch (error) {
    console.error("FOLLOW ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengikuti penulis" });
  }
});

router.delete("/follows/:creatorId", requireAuth, async (req, res) => {
  try {
    await query(
      "DELETE FROM follows WHERE follower_id = $1 AND creator_id::text = $2",
      [req.user.id, req.params.creatorId],
    );

    return res.json({ ok: true, following: false });
  } catch (error) {
    console.error("UNFOLLOW ERROR:", error.message);
    return res.status(500).json({ error: "Gagal berhenti mengikuti" });
  }
});

export default router;
