export const iso = (value) => (value ? new Date(value).toISOString() : null);

export const day = (value) =>
  value ? new Date(value).toISOString().slice(0, 10) : null;

export function mapAuthor(row) {
  if (!row.author_id) return null;

  return {
    id: row.author_id,
    handle: row.author_handle,
    name: row.author_name,
    bio: row.author_bio ?? "",
    location: row.author_location ?? "",
    followers: Number(row.author_followers ?? 0),
    joined: day(row.author_joined),
  };
}

export function mapCreator(row) {
  return {
    id: row.id,
    handle: row.handle,
    name: row.name,
    bio: row.bio ?? "",
    location: row.location ?? "",
    followers: Number(row.followers ?? 0),
    joined: day(row.created_at),
  };
}

export function mapChapter(row, { withContent = true } = {}) {
  const chapter = {
    id: row.id,
    storyId: row.story_id,
    index: row.chapter_number,
    title: row.title,
    status: row.status,
    words: row.words,
    updatedAt: iso(row.updated_at),
  };

  if (withContent) chapter.content = row.content;

  return chapter;
}

export function mapRawUniverse(row) {
  if (!row || !row.unv_id) return null;

  return {
    id: row.unv_id,
    name: row.unv_name,
    genre: row.unv_genre,
    description: row.unv_description ?? "",
    visibility: row.unv_visibility,
    creatorId: row.unv_owner_id,
    tone: row.unv_tone,
    updatedAt: iso(row.unv_updated_at),
    openedAt: iso(row.unv_opened_at),
  };
}

export function mapStory(row, chapters = [], universe = null) {
  const published = chapters.filter((ch) => ch.status === "published");

  return {
    id: row.id,
    serial: row.serial,
    title: row.title,
    slug: row.slug,
    authorId: row.author_id,
    genre: row.genre,
    tags: row.tags ?? [],
    synopsis: row.synopsis ?? "",
    status: row.status,
    publishedAt: day(row.published_at),
    updatedAt: iso(row.updated_at),
    createdAt: iso(row.created_at),
    likes: row.likes,
    reads: row.reads,
    featured: row.featured,
    tone: row.tone,
    universeId: row.universe_id,
    author: mapAuthor(row),
    chapters,
    chapterCount: published.length,
    totalChapters: chapters.length,
    wordCount: published.reduce((sum, ch) => sum + (ch.words ?? 0), 0),
    universe,
  };
}

export function mapRawCampaign(row) {
  return {
    id: row.id,
    title: row.title,
    system: row.system,
    universeId: row.universe_id,
    creatorId: row.owner_id,
    description: row.description,
    status: row.status,
    sessions: row.session_count,
    setting: row.setting,
    updatedAt: iso(row.updated_at),
  };
}

export function mapUniverse(row, { stories = [], campaigns = [], counts } = {}) {
  const tally = counts ?? {
    entries: Number(row.entries_all ?? 0),
    characters: Number(row.characters_canon ?? 0),
    locations: Number(row.locations_canon ?? 0),
    factions: Number(row.factions_canon ?? 0),
    events: Number(row.events_all ?? 0),
  };

  return {
    id: row.id,
    name: row.name,
    genre: row.genre,
    description: row.description ?? "",
    visibility: row.visibility,
    creatorId: row.owner_id,
    tone: row.tone,
    updatedAt: iso(row.updated_at),
    openedAt: iso(row.opened_at),
    createdAt: iso(row.created_at),
    creator: {
      id: row.owner_id,
      handle: row.owner_handle,
      name: row.owner_name,
      bio: row.owner_bio ?? "",
      location: row.owner_location ?? "",
      followers: Number(row.owner_followers ?? 0),
      joined: day(row.owner_joined),
    },
    entries: tally.entries,
    characters: tally.characters,
    locations: tally.locations,
    factions: tally.factions,
    events: tally.events,
    stories,
    campaigns,
  };
}

export function mapLore(row) {
  return {
    id: row.id,
    universeId: row.universe_id,
    title: row.title,
    category: row.category,
    canon: row.canon,
    summary: row.summary ?? "",
    content: row.content ?? "",
    tags: row.tags ?? [],
    updatedAt: iso(row.updated_at),
    createdAt: iso(row.created_at),
  };
}

export function mapEvent(row) {
  return {
    id: row.id,
    universeId: row.universe_id,
    era: row.era,
    date: row.date_label,
    title: row.title,
    description: row.description ?? "",
    canon: row.canon,
    sortKey: row.sort_key,
    updatedAt: iso(row.updated_at),
  };
}
