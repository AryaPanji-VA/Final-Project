import { query } from "../db.js";
import { mapStory, mapUniverse, mapChapter } from "./map.js";

const STORY_COLUMNS = `
  s.id, s.title, s.slug, s.author_id, s.universe_id, s.genre, s.synopsis,
  s.status, s.tags, s.reads, s.likes, s.featured, s.tone,
  s.published_at, s.created_at, s.updated_at, s.opened_at,
  row_number() OVER (ORDER BY s.published_at NULLS LAST, s.created_at)::text
    AS serial,
  a.name       AS author_name,
  a.handle     AS author_handle,
  a.bio        AS author_bio,
  a.location   AS author_location,
  a.created_at AS author_joined,
  (SELECT count(*) FROM follows f WHERE f.creator_id = a.id) AS author_followers
`;

const STORY_FROM = `
  FROM stories s
  JOIN users a ON a.id = s.author_id
`;

const UNIVERSE_COLUMNS = `
  u.id, u.owner_id, u.name, u.genre, u.description, u.visibility, u.tone,
  u.created_at, u.updated_at, u.opened_at,
  o.name       AS owner_name,
  o.handle     AS owner_handle,
  o.bio        AS owner_bio,
  o.location   AS owner_location,
  o.created_at AS owner_joined,
  (SELECT count(*) FROM follows f WHERE f.creator_id = o.id) AS owner_followers,
  (SELECT count(*) FROM lore_entries l WHERE l.universe_id = u.id) AS entries_all,
  (SELECT count(*) FROM lore_entries l
    WHERE l.universe_id = u.id AND l.canon = 'canon') AS entries_canon,
  (SELECT count(*) FROM lore_entries l
    WHERE l.universe_id = u.id AND l.category = 'Character'
      AND l.canon = 'canon') AS characters_canon,
  (SELECT count(*) FROM lore_entries l
    WHERE l.universe_id = u.id AND l.category = 'Location'
      AND l.canon = 'canon') AS locations_canon,
  (SELECT count(*) FROM lore_entries l
    WHERE l.universe_id = u.id AND l.category = 'Faction'
      AND l.canon = 'canon') AS factions_canon,
  (SELECT count(*) FROM timeline_events e WHERE e.universe_id = u.id)
    AS events_all,
  (SELECT count(*) FROM timeline_events e
    WHERE e.universe_id = u.id AND e.canon = 'canon') AS events_canon
`;

const UNIVERSE_FROM = `
  FROM universes u
  JOIN users o ON o.id = u.owner_id
`;

async function universesFor(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();

  const { rows } = await query(
    `SELECT u.id, u.name, u.genre, u.description, u.visibility, u.owner_id,
            u.tone, u.updated_at, u.opened_at
     FROM universes u WHERE u.id = ANY($1::uuid[])`,
    [unique],
  );

  const map = new Map();

  for (const row of rows) {
    map.set(row.id, {
      id: row.id,
      name: row.name,
      genre: row.genre,
      description: row.description ?? "",
      visibility: row.visibility,
      creatorId: row.owner_id,
      tone: row.tone,
      updatedAt: row.updated_at,
      openedAt: row.opened_at,
    });
  }

  return map;
}

async function chaptersFor(storyIds, { withContent = false } = {}) {
  if (storyIds.length === 0) return new Map();

  const columns = withContent
    ? "id, story_id, chapter_number, title, status, words, content, updated_at"
    : "id, story_id, chapter_number, title, status, words, updated_at";

  const { rows } = await query(
    `SELECT ${columns} FROM chapters
     WHERE story_id = ANY($1::uuid[])
     ORDER BY chapter_number`,
    [storyIds],
  );

  const grouped = new Map();

  for (const row of rows) {
    const list = grouped.get(row.story_id) ?? [];
    list.push(mapChapter(row, { withContent }));
    grouped.set(row.story_id, list);
  }

  return grouped;
}

export async function listStories({
  where = "",
  params = [],
  order = "s.published_at DESC NULLS LAST, s.created_at DESC",
  includeDraftChapters = false,
} = {}) {
  const { rows } = await query(
    `SELECT ${STORY_COLUMNS} ${STORY_FROM} ${where} ORDER BY ${order}`,
    params,
  );

  const ids = rows.map((row) => row.id);
  const chapters = await chaptersFor(ids);
  const universes = await universesFor(rows.map((row) => row.universe_id));

  return rows.map((row) => {
    const own = chapters.get(row.id) ?? [];
    const visible = includeDraftChapters
      ? own
      : own.filter((chapter) => chapter.status === "published");

    return mapStory(row, visible, universes.get(row.universe_id) ?? null);
  });
}

export async function getStory(idOrSlug, { includeDraftChapters = false } = {}) {
  const { rows } = await query(
    `SELECT ${STORY_COLUMNS} ${STORY_FROM}
     WHERE s.id::text = $1 OR s.slug = $1`,
    [idOrSlug],
  );

  if (!rows[0]) return null;

  const row = rows[0];
  const chapters = await chaptersFor([row.id], { withContent: true });
  const universes = await universesFor([row.universe_id]);

  const own = chapters.get(row.id) ?? [];
  const visible = includeDraftChapters
    ? own
    : own.filter((chapter) => chapter.status === "published");

  return mapStory(row, visible, universes.get(row.universe_id) ?? null);
}

async function storiesForUniverses(universeIds) {
  if (universeIds.length === 0) return new Map();

  const { rows } = await query(
    `SELECT ${STORY_COLUMNS} ${STORY_FROM}
     WHERE s.universe_id = ANY($1::uuid[]) AND s.status = 'published'
     ORDER BY s.published_at DESC NULLS LAST`,
    [universeIds],
  );

  const chapters = await chaptersFor(rows.map((row) => row.id));
  const universes = await universesFor(
    rows.map((row) => row.universe_id),
  );

  const grouped = new Map();

  for (const row of rows) {
    const list = grouped.get(row.universe_id) ?? [];
    list.push(
      mapStory(
        row,
        (chapters.get(row.id) ?? []).filter(
          (chapter) => chapter.status === "published",
        ),
        universes.get(row.universe_id) ?? null,
      ),
    );
    grouped.set(row.universe_id, list);
  }

  return grouped;
}

export async function listUniverses({
  where = "",
  params = [],
  order = "u.updated_at DESC",
  viewerId = null,
} = {}) {
  const { rows } = await query(
    `SELECT ${UNIVERSE_COLUMNS} ${UNIVERSE_FROM} ${where} ORDER BY ${order}`,
    params,
  );

  const ids = rows.map((row) => row.id);
  const stories = await storiesForUniverses(ids);

  const campaigns =
    ids.length === 0
      ? []
      : (
          await query(
            `SELECT id, owner_id, universe_id, title, system, description,
                    setting, status, session_count, updated_at
             FROM campaigns WHERE universe_id = ANY($1::uuid[])`,
            [ids],
          )
        ).rows;

  return rows.map((row) => {

    const isOwner = Boolean(viewerId) && viewerId === row.owner_id;
    const pick = (all, canon) => Number(isOwner ? all : canon);

    return mapUniverse(row, {
      counts: {
        entries: pick(row.entries_all, row.entries_canon),
        characters: Number(row.characters_canon),
        locations: Number(row.locations_canon),
        factions: Number(row.factions_canon),
        events: pick(row.events_all, row.events_canon),
      },
      stories: stories.get(row.id) ?? [],
      campaigns: campaigns
        .filter((campaign) => campaign.universe_id === row.id)
        .map((campaign) => ({
          id: campaign.id,
          title: campaign.title,
          system: campaign.system,
          universeId: campaign.universe_id,
          creatorId: campaign.owner_id,
          description: campaign.description,
          status: campaign.status,
          sessions: campaign.session_count,
          setting: campaign.setting,
          updatedAt: campaign.updated_at,
          universe: null,
        })),
    });
  });
}

export async function getUniverse(id, { viewerId = null } = {}) {
  const built = await listUniverses({
    where: "WHERE u.id::text = $1",
    params: [id],
    viewerId,
  });

  return built[0] ?? null;
}
