import { query } from "../db.js";

export function slugify(title) {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "story";

  return base;
}

export async function uniqueStorySlug(title) {
  const base = slugify(title);
  let slug = base;
  let attempt = 1;

  while (attempt < 50) {
    const { rows } = await query("SELECT 1 FROM stories WHERE slug = $1", [slug]);
    if (rows.length === 0) return slug;

    attempt += 1;
    slug = `${base}-${attempt}`;
  }

  return `${base}-${Date.now().toString(36)}`;
}

export function countWords(text) {
  if (typeof text !== "string" || text.trim() === "") return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export async function nextChapterNumber(storyId) {
  const { rows } = await query(
    "SELECT coalesce(max(chapter_number), 0) + 1 AS next FROM chapters WHERE story_id = $1",
    [storyId],
  );

  return Number(rows[0].next);
}

export async function ownedUniverse(userId, universeId) {
  if (!universeId) return true;

  const { rows } = await query(
    "SELECT owner_id FROM universes WHERE id::text = $1",
    [universeId],
  );

  return Boolean(rows[0]) && rows[0].owner_id === userId;
}
