import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth, requireAuth, requireOwner } from "../middleware/auth.js";
import { listStories, getStory } from "../lib/repo.js";
import { storyOwner } from "../lib/owners.js";
import { parse } from "../lib/validate.js";
import { storyCreateSchema, storyUpdateSchema } from "../schemas/content.js";
import { uniqueStorySlug, ownedUniverse } from "../lib/content-utils.js";

const router = Router();

router.get("/", optionalAuth, async (req, res) => {
  try {
    const { mine, author, universe } = req.query;

    const clauses = [];
    const params = [];

    if (mine === "1") {
      if (!req.user) {
        return res.status(401).json({ error: "Kamu harus masuk dulu" });
      }
      params.push(req.user.id);
      clauses.push(`s.author_id = $${params.length}`);
    } else {
      clauses.push("s.status = 'published'");
    }

    if (author) {
      params.push(author);
      clauses.push(`s.author_id::text = $${params.length}`);
    }

    if (universe) {
      params.push(universe);
      clauses.push(`s.universe_id::text = $${params.length}`);
    }

    const stories = await listStories({
      where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
      params,
      includeDraftChapters: mine === "1" || Boolean(author),
    });

    return res.json({ stories });
  } catch (error) {
    console.error("STORIES LIST ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil daftar cerita" });
  }
});

router.get("/:idOrSlug", optionalAuth, async (req, res) => {
  try {
    const { idOrSlug } = req.params;

    const peek = await query(
      "SELECT author_id, status FROM stories WHERE id::text = $1 OR slug = $1",
      [idOrSlug],
    );

    if (!peek.rows[0]) {
      return res.status(404).json({ error: "Cerita tidak ditemukan" });
    }

    const isOwner = Boolean(req.user) && req.user.id === peek.rows[0].author_id;

    if (peek.rows[0].status !== "published" && !isOwner) {
      return res.status(404).json({ error: "Cerita tidak ditemukan" });
    }

    const story = await getStory(idOrSlug, {
      includeDraftChapters: isOwner,
    });

    return res.json({ story });
  } catch (error) {
    console.error("STORY GET ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil cerita" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const result = parse(storyCreateSchema, req.body ?? {});

  if (!result.ok) {
    return res
      .status(400)
      .json({ error: "Data tidak valid", fields: result.errors });
  }

  try {
    const { title, genre, synopsis, universeId, status, tags, tone } =
      result.data;

    if (!(await ownedUniverse(req.user.id, universeId))) {
      return res.status(403).json({ error: "Universe itu bukan milikmu" });
    }

    const slug = await uniqueStorySlug(title);
    const publishedAt = status === "published" ? new Date() : null;

    const { rows } = await query(
      `INSERT INTO stories
         (author_id, universe_id, title, slug, genre, synopsis, status, tags,
          tone, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        req.user.id,
        universeId ?? null,
        title,
        slug,
        genre,
        synopsis,
        status,
        tags,
        tone ?? "ink",
        publishedAt,
      ],
    );

    const story = await getStory(rows[0].id, { includeDraftChapters: true });

    return res.status(201).json({ story });
  } catch (error) {
    console.error("STORY CREATE ERROR:", error.message);
    return res.status(500).json({ error: "Gagal membuat cerita" });
  }
});

router.patch(
  "/:id",
  requireAuth,
  requireOwner(storyOwner),
  async (req, res) => {
    const result = parse(storyUpdateSchema, req.body ?? {});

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
    if (data.genre !== undefined) push("genre", data.genre);
    if (data.synopsis !== undefined) push("synopsis", data.synopsis);
    if (data.tags !== undefined) push("tags", data.tags);
    if (data.tone !== undefined) push("tone", data.tone);
    if (data.featured !== undefined) push("featured", data.featured);

    if (data.universeId !== undefined) {
      if (!(await ownedUniverse(req.user.id, data.universeId))) {
        return res.status(403).json({ error: "Universe itu bukan milikmu" });
      }
      push("universe_id", data.universeId);
    }

    if (data.status !== undefined) {
      push("status", data.status);

      if (data.status === "published") {
        const { rows } = await query(
          "SELECT published_at FROM stories WHERE id::text = $1",
          [req.params.id],
        );

        if (!rows[0].published_at) {
          push("published_at", new Date());
        }
      } else {
        fields.push("published_at = NULL");
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: "Tidak ada data yang bisa diubah" });
    }

    try {
      values.push(req.params.id);

      await query(
        `UPDATE stories SET ${fields.join(", ")}, updated_at = now()
         WHERE id::text = $${values.length}`,
        values,
      );

      const story = await getStory(req.params.id, {
        includeDraftChapters: true,
      });

      return res.json({ story });
    } catch (error) {
      console.error("STORY UPDATE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menyimpan cerita" });
    }
  },
);

router.delete(
  "/:id",
  requireAuth,
  requireOwner(storyOwner),
  async (req, res) => {
    try {
      const { rowCount } = await query(
        "DELETE FROM stories WHERE id::text = $1",
        [req.params.id],
      );

      if (rowCount === 0) {
        return res.status(404).json({ error: "Cerita tidak ditemukan" });
      }

      return res.json({ ok: true, deleted: req.params.id });
    } catch (error) {
      console.error("STORY DELETE ERROR:", error.message);
      return res.status(500).json({ error: "Gagal menghapus cerita" });
    }
  },
);

export default router;
