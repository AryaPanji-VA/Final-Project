import { Router } from "express";

import { query } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { listStories, getStory } from "../lib/repo.js";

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

export default router;
