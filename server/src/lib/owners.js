import { query } from "../db.js";

export async function storyOwner(req) {
  const { rows } = await query(
    "SELECT author_id FROM stories WHERE id::text = $1",
    [req.params.id ?? req.params.storyId],
  );

  return rows[0]?.author_id ?? null;
}

export async function chapterOwner(req) {
  const { rows } = await query(
    `SELECT s.author_id
     FROM chapters c
     JOIN stories s ON s.id = c.story_id
     WHERE c.id::text = $1`,
    [req.params.id ?? req.params.chapterId],
  );

  return rows[0]?.author_id ?? null;
}

export async function universeOwner(req) {
  const { rows } = await query(
    "SELECT owner_id FROM universes WHERE id::text = $1",
    [req.params.id ?? req.params.universeId],
  );

  return rows[0]?.owner_id ?? null;
}

export async function loreOwner(req) {
  const { rows } = await query(
    `SELECT u.owner_id
     FROM lore_entries l
     JOIN universes u ON u.id = l.universe_id
     WHERE l.id::text = $1`,
    [req.params.id],
  );

  return rows[0]?.owner_id ?? null;
}

export async function eventOwner(req) {
  const { rows } = await query(
    `SELECT u.owner_id
     FROM timeline_events e
     JOIN universes u ON u.id = e.universe_id
     WHERE e.id::text = $1`,
    [req.params.id],
  );

  return rows[0]?.owner_id ?? null;
}
