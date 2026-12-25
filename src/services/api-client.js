const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

const TOKEN_KEY = "lorekeeper_token";
const USER_KEY = "lorekeeper_user";

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields ?? null;
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getCurrentUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function apiFetch(path, { method = "GET", body, auth = true } = {}) {
  const token = auth ? getToken() : null;

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error ?? `Permintaan gagal (${response.status})`,
      response.status,
      payload?.fields,
    );
  }

  return payload;
}

export async function login({ email, password }) {
  const data = await apiFetch("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });

  saveSession(data.token, data.user);
  return data;
}

export async function register({ name, email, password }) {
  const data = await apiFetch("/auth/register", {
    method: "POST",
    body: { name, email, password },
    auth: false,
  });

  saveSession(data.token, data.user);
  return data;
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function fetchMe() {
  const data = await apiFetch("/me");
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
}

export async function updateMe(values) {
  const data = await apiFetch("/me", { method: "PATCH", body: values });
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
}

function queryString(params) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }

  const text = search.toString();
  return text ? `?${text}` : "";
}

export const storyService = {
  async listPublished() {
    const data = await apiFetch("/stories", { auth: false });
    return data.stories;
  },

  async listAll() {
    const data = await apiFetch("/stories?mine=1");
    return data.stories;
  },

  async listMine() {
    const data = await apiFetch("/stories?mine=1");
    return data.stories;
  },

  async listByAuthor(authorId) {
    const data = await apiFetch(`/stories${queryString({ author: authorId })}`, {
      auth: false,
    });
    return data.stories;
  },

  async get(idOrSlug) {
    const data = await apiFetch(`/stories/${idOrSlug}`);
    return data.story;
  },

  async featured() {
    const stories = await this.listPublished();
    return stories.find((story) => story.featured) ?? stories[0] ?? null;
  },

  async create(values) {
    const data = await apiFetch("/stories", { method: "POST", body: values });
    return data.story;
  },

  async update(id, values) {
    const data = await apiFetch(`/stories/${id}`, {
      method: "PATCH",
      body: values,
    });
    return data.story;
  },

  async remove(id) {
    await apiFetch(`/stories/${id}`, { method: "DELETE" });
  },
};

export const chapterService = {
  async list(storyId) {
    const data = await apiFetch(`/chapters${queryString({ story: storyId })}`);
    return data.chapters;
  },

  async get(id) {
    const data = await apiFetch(`/chapters/${id}`);
    return data.chapter;
  },

  async create(storyId, values) {
    const data = await apiFetch(`/chapters/story/${storyId}`, {
      method: "POST",
      body: values,
    });
    return data.chapter;
  },

  async update(id, values) {
    const data = await apiFetch(`/chapters/${id}`, {
      method: "PATCH",
      body: values,
    });
    return data.chapter;
  },

  async remove(id) {
    await apiFetch(`/chapters/${id}`, { method: "DELETE" });
  },

  async reorder(storyId, order) {
    await apiFetch(`/chapters/story/${storyId}/reorder`, {
      method: "POST",
      body: { order },
    });
  },
};

export const creatorService = {
  async list() {
    const data = await apiFetch("/creators", { auth: false });
    return data.creators;
  },

  async get(handle) {
    const data = await apiFetch(`/creators/${handle}`, { auth: false });
    return data.creator;
  },
};

export const universeService = {
  async list() {
    const data = await apiFetch("/universes?mine=1");
    return data.universes;
  },

  async listPublic() {
    const data = await apiFetch("/universes", { auth: false });
    return data.universes;
  },

  async get(id) {
    const data = await apiFetch(`/universes/${id}`);
    return data.universe;
  },

  async create(values) {
    const data = await apiFetch("/universes", { method: "POST", body: values });
    return data.universe;
  },

  async update(id, values) {
    const data = await apiFetch(`/universes/${id}`, {
      method: "PATCH",
      body: values,
    });
    return data.universe;
  },

  async remove(id) {
    await apiFetch(`/universes/${id}`, { method: "DELETE" });
  },

  async markOpened(id) {
    try {
      await apiFetch(`/universes/${id}/open`, { method: "POST" });
    } catch {
      void 0;
    }
  },
};

export const loreService = {
  async list(universeId) {
    if (!universeId) return [];
    const data = await apiFetch(`/lore${queryString({ universe: universeId })}`);
    return data.entries;
  },

  async get(id) {
    const data = await apiFetch(`/lore/${id}`);
    return data.entry;
  },

  async create(universeId, values) {
    const data = await apiFetch(`/lore/universe/${universeId}`, {
      method: "POST",
      body: values,
    });
    return data.entry;
  },

  async update(id, values) {
    const data = await apiFetch(`/lore/${id}`, { method: "PATCH", body: values });
    return data.entry;
  },

  async remove(id) {
    await apiFetch(`/lore/${id}`, { method: "DELETE" });
  },
};

export const timelineService = {
  async list(universeId) {
    if (!universeId) return [];
    const data = await apiFetch(
      `/timeline${queryString({ universe: universeId })}`,
    );
    return data.events;
  },

  async create(universeId, values) {
    const data = await apiFetch(`/timeline/universe/${universeId}`, {
      method: "POST",
      body: values,
    });
    return data.event;
  },

  async update(id, values) {
    const data = await apiFetch(`/timeline/${id}`, {
      method: "PATCH",
      body: values,
    });
    return data.event;
  },

  async remove(id) {
    await apiFetch(`/timeline/${id}`, { method: "DELETE" });
  },
};

export const campaignService = {
  async list() {
    const data = await apiFetch("/campaigns");
    return data.campaigns;
  },

  async get(id) {
    const data = await apiFetch(`/campaigns/${id}`);
    return data.campaign;
  },

  async create(values) {
    const data = await apiFetch("/campaigns", {
      method: "POST",
      body: values,
    });
    return data.campaign;
  },

  async update(id, values) {
    const data = await apiFetch(`/campaigns/${id}`, {
      method: "PATCH",
      body: values,
    });
    return data.campaign;
  },

  async remove(id) {
    await apiFetch(`/campaigns/${id}`, { method: "DELETE" });
  },
};

export const libraryService = {
  async get() {
    return apiFetch("/library");
  },

  async isBookmarked(storyId) {
    if (!getToken()) return false;
    try {
      const data = await apiFetch("/library");
      return data.bookmarks.some((story) => story.id === storyId);
    } catch {
      return false;
    }
  },

  async toggleBookmark(storyId) {
    if (!getToken()) {
      throw new ApiError("Masuk dulu untuk menyimpan cerita", 401);
    }

    const data = await apiFetch("/library");
    const has = data.bookmarks.some((story) => story.id === storyId);

    if (has) {
      await apiFetch(`/library/bookmarks/${storyId}`, { method: "DELETE" });
      return false;
    }

    await apiFetch(`/library/bookmarks/${storyId}`, { method: "POST" });
    return true;
  },

  async setProgress(storyId, chapterId, percent) {
    const data = await apiFetch(`/library/progress/${storyId}`, {
      method: "PUT",
      body: { chapterId, percent },
    });
    return data.progress;
  },

  async isFollowing(creatorId) {
    if (!getToken()) return false;
    try {
      const data = await apiFetch("/library");
      return data.following.some((creator) => creator.id === creatorId);
    } catch {
      return false;
    }
  },

  async toggleFollow(creatorId) {
    const data = await apiFetch("/library");
    const has = data.following.some((creator) => creator.id === creatorId);

    if (has) {
      await apiFetch(`/library/follows/${creatorId}`, { method: "DELETE" });
      return false;
    }

    await apiFetch(`/library/follows/${creatorId}`, { method: "POST" });
    return true;
  },
};

export const dashboardService = {
  async get() {
    return apiFetch("/dashboard");
  },
};

export async function resetArchive() {
  throw new ApiError(
    "Data contoh sekarang tersimpan di database. Kosongkan lewat npm run seed.",
    400,
  );
}

export { apiFetch as api };
