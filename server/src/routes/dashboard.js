import { Router } from "express";

import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { listStories } from "../lib/repo.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT
         (SELECT count(*) FROM universes WHERE owner_id = $1) AS universes,
         (SELECT count(*) FROM universes
           WHERE owner_id = $1 AND visibility = 'public') AS public_universes,
         (SELECT count(*) FROM stories WHERE author_id = $1) AS stories,
         (SELECT count(*) FROM stories
           WHERE author_id = $1 AND status = 'draft') AS drafts,
         (SELECT count(*) FROM lore_entries l
           JOIN universes u ON u.id = l.universe_id
           WHERE u.owner_id = $1) AS lore,
         (SELECT count(*) FROM timeline_events e
           JOIN universes u ON u.id = e.universe_id
           WHERE u.owner_id = $1) AS events`,
      [req.user.id],
    );

    const recentStories = await listStories({
      where: "WHERE s.author_id = $1",
      params: [req.user.id],
      includeDraftChapters: true,
      order: "s.opened_at DESC",
    });

    const stats = rows[0];

    return res.json({
      stats: {
        universes: Number(stats.universes),
        publicUniverses: Number(stats.public_universes),
        stories: Number(stats.stories),
        drafts: Number(stats.drafts),
        lore: Number(stats.lore),
        events: Number(stats.events),
      },
      recentStories: recentStories.slice(0, 3),
    });
  } catch (error) {
    console.error("DASHBOARD ERROR:", error.message);
    return res.status(500).json({ error: "Gagal mengambil ringkasan" });
  }
});

export default router;
