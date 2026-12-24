import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import "dotenv/config";
import bcrypt from "bcryptjs";

import { pool } from "../src/db.js";

const dir = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.join(dir, "..", "seed", "seed-data.json");

const DEMO_PASSWORD = "lorekeeper123";

const CREATOR_IDS = {
  "c-1": "11111111-1111-4111-8111-111111111111",
  "c-2": "22222222-2222-4222-8222-222222222222",
  "c-3": "33333333-3333-4333-8333-333333333333",
  "c-4": "44444444-4444-4444-8444-444444444444",
};

const UNIVERSE_IDS = {
  "unv-1": "aaaaaaaa-1111-4111-8111-111111111111",
  "unv-2": "aaaaaaaa-2222-4222-8222-222222222222",
  "unv-3": "aaaaaaaa-3333-4333-8333-333333333333",
  "unv-4": "aaaaaaaa-4444-4444-8444-444444444444",
};

function storyId(index) {
  return `bbbbbbbb-0000-4000-8000-0000000000${String(index).padStart(2, "0")}`;
}

function chapterId(index) {
  return `cccccccc-0000-4000-8000-0000000000${String(index).padStart(2, "0")}`;
}

function loreId(index) {
  return `dddddddd-0000-4000-8000-0000000000${String(index).padStart(2, "0")}`;
}

function eventId(index) {
  return `eeeeeeee-0000-4000-8000-0000000000${String(index).padStart(2, "0")}`;
}

function campaignId(index) {
  return `ffffffff-0000-4000-8000-0000000000${String(index).padStart(2, "0")}`;
}

function date(value) {
  return value ? new Date(`${value}T09:00:00Z`) : null;
}

function countWords(text) {
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

async function seed() {
  const raw = await readFile(seedPath, "utf8");
  const data = JSON.parse(raw);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await pool.query("BEGIN");

  try {
    await pool.query(
      "TRUNCATE follows, bookmarks, reading_progress, campaign_quests, campaign_npcs, campaigns, timeline_events, lore_entries, chapters, stories, universes, users RESTART IDENTITY CASCADE",
    );

    for (const creator of data.creators) {
      await pool.query(
        `INSERT INTO users
           (id, email, password_hash, name, handle, bio, location, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          CREATOR_IDS[creator.id],
          `${creator.handle}@lorekeeper.test`,
          passwordHash,
          creator.name,
          creator.handle,
          creator.bio ?? "",
          creator.location ?? "",
          date(creator.joined),
        ],
      );
    }

    for (const universe of data.universes) {
      await pool.query(
        `INSERT INTO universes
           (id, owner_id, name, genre, description, visibility, tone,
            created_at, updated_at, opened_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          UNIVERSE_IDS[universe.id],
          CREATOR_IDS[universe.creatorId],
          universe.name,
          universe.genre,
          universe.description ?? "",
          universe.visibility ?? "private",
          universe.tone ?? "ink",
          date(universe.updatedAt),
          date(universe.updatedAt),
          date(universe.openedAt ?? universe.updatedAt),
        ],
      );
    }

    const storyIndex = new Map();
    data.stories.forEach((story, i) => storyIndex.set(story.id, i + 1));

    for (const story of data.stories) {
      await pool.query(
        `INSERT INTO stories
           (id, author_id, universe_id, title, slug, genre, synopsis, status,
            tags, reads, likes, featured, tone, published_at, created_at,
            updated_at, opened_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
                 $14, $15, $16, $17)`,
        [
          storyId(storyIndex.get(story.id)),
          CREATOR_IDS[story.authorId],
          story.universeId ? UNIVERSE_IDS[story.universeId] : null,
          story.title,
          story.slug,
          story.genre,
          story.synopsis ?? "",
          story.status ?? "draft",
          story.tags ?? [],
          story.reads ?? 0,
          story.likes ?? 0,
          story.featured ?? false,
          story.tone ?? "ink",
          date(story.publishedAt),
          date(story.publishedAt ?? story.updatedAt),
          date(story.updatedAt),
          date(story.updatedAt),
        ],
      );
    }

    const chapterRows = [];
    data.chapters.forEach((chapter, i) => {
      chapterRows.push({ ...chapter, _order: i + 1 });
    });

    for (const chapter of chapterRows) {
      await pool.query(
        `INSERT INTO chapters
           (id, story_id, chapter_number, title, content, status, words,
            created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          chapterId(chapter._order),
          storyId(storyIndex.get(chapter.storyId)),
          chapter.index,
          chapter.title,
          chapter.content ?? "",
          chapter.status ?? "draft",
          chapter.words || countWords(chapter.content),
          date(chapter.updatedAt),
          date(chapter.updatedAt),
        ],
      );
    }

    const loreRows = data.lore;
    for (let i = 0; i < loreRows.length; i += 1) {
      const entry = loreRows[i];
      await pool.query(
        `INSERT INTO lore_entries
           (id, universe_id, title, category, canon, summary, content, tags,
            created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          loreId(i + 1),
          UNIVERSE_IDS[entry.universeId],
          entry.title,
          entry.category,
          entry.canon ?? "draft",
          entry.summary ?? "",
          entry.content ?? "",
          entry.tags ?? [],
          date(entry.updatedAt),
          date(entry.updatedAt),
        ],
      );
    }

    for (let i = 0; i < data.events.length; i += 1) {
      const event = data.events[i];
      await pool.query(
        `INSERT INTO timeline_events
           (id, universe_id, era, date_label, title, description, canon,
            sort_key, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          eventId(i + 1),
          UNIVERSE_IDS[event.universeId],
          event.era,
          event.date,
          event.title,
          event.description ?? "",
          event.canon ?? "canon",
          i,
          date(event.updatedAt ?? "2026-11-20"),
          date(event.updatedAt ?? "2026-11-20"),
        ],
      );
    }

    for (let i = 0; i < data.campaigns.length; i += 1) {
      const campaign = data.campaigns[i];
      const id = campaignId(i + 1);

      await pool.query(
        `INSERT INTO campaigns
           (id, owner_id, universe_id, title, system, description, setting,
            status, session_count, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          id,
          CREATOR_IDS[campaign.creatorId],
          campaign.universeId ? UNIVERSE_IDS[campaign.universeId] : null,
          campaign.title,
          campaign.system ?? "",
          campaign.description ?? "",
          campaign.setting ?? "",
          campaign.status ?? "in progress",
          campaign.sessions ?? 0,
          date(campaign.updatedAt),
          date(campaign.updatedAt),
        ],
      );

      for (let q = 0; q < (campaign.quests ?? []).length; q += 1) {
        const quest = campaign.quests[q];
        await pool.query(
          `INSERT INTO campaign_quests (campaign_id, title, status, sort_order)
           VALUES ($1, $2, $3, $4)`,
          [id, quest.title, quest.status ?? "unstarted", q],
        );
      }

      for (const npc of campaign.npcs ?? []) {
        await pool.query(
          `INSERT INTO campaign_npcs (campaign_id, name, role, note)
           VALUES ($1, $2, $3, $4)`,
          [id, npc.name, npc.role ?? "", npc.note ?? ""],
        );
      }
    }

    await pool.query("COMMIT");

    const counts = await pool.query(
      `SELECT
         (SELECT count(*) FROM users) AS users,
         (SELECT count(*) FROM universes) AS universes,
         (SELECT count(*) FROM stories) AS stories,
         (SELECT count(*) FROM chapters) AS chapters,
         (SELECT count(*) FROM lore_entries) AS lore,
         (SELECT count(*) FROM timeline_events) AS events,
         (SELECT count(*) FROM campaigns) AS campaigns`,
    );

    console.log("Seed selesai:", counts.rows[0]);
    console.log(`Password demo untuk semua user: ${DEMO_PASSWORD}`);
  } catch (error) {
    await pool.query("ROLLBACK");
    console.error("Seed gagal:", error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
