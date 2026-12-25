import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import "dotenv/config";

process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";

const { default: app } = await import("../src/app.js");
const { pool } = await import("../src/db.js");

let server;
let baseUrl;

async function api(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  return { status: response.status, body: payload };
}

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}/api`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

describe("health", () => {
  it("returns ok", async () => {
    const { status, body } = await api("/health");
    assert.equal(status, 200);
    assert.equal(body.status, "ok");
  });

  it("returns the database name", async () => {
    const { status, body } = await api("/health/db");
    assert.equal(status, 200);
    assert.equal(body.database, "lorekeeper");
  });

  it("answers 404 for an unknown route", async () => {
    const { status, body } = await api("/tidak-ada");
    assert.equal(status, 404);
    assert.match(body.error, /tidak ditemukan/i);
  });
});

describe("auth", () => {
  const email = `test-${Date.now()}@example.test`;
  let token;

  it("rejects a short password on register", async () => {
    const { status, body } = await api("/auth/register", {
      method: "POST",
      body: { name: "Uji", email: "a@b.c", password: "123" },
    });

    assert.equal(status, 400);
    assert.ok(body.fields.password);
  });

  it("registers a new account", async () => {
    const { status, body } = await api("/auth/register", {
      method: "POST",
      body: { name: "Penguji Satu", email, password: "rahasia123" },
    });

    assert.equal(status, 201);
    assert.ok(body.token);
    assert.equal(body.user.email, email);
    assert.equal(body.user.passwordHash, undefined);
    token = body.token;
  });

  it("refuses a duplicate email", async () => {
    const { status } = await api("/auth/register", {
      method: "POST",
      body: { name: "Penguji Satu", email, password: "rahasia123" },
    });

    assert.equal(status, 409);
  });

  it("logs in with the right password", async () => {
    const { status, body } = await api("/auth/login", {
      method: "POST",
      body: { email, password: "rahasia123" },
    });

    assert.equal(status, 200);
    assert.ok(body.token);
  });

  it("answers identically for a wrong password and an unknown email", async () => {
    const wrong = await api("/auth/login", {
      method: "POST",
      body: { email, password: "salah-sekali" },
    });

    const unknown = await api("/auth/login", {
      method: "POST",
      body: { email: "tidak-ada@example.test", password: "rahasia123" },
    });

    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error, unknown.body.error);
  });

  it("requires a token for /me", async () => {
    const { status } = await api("/me");
    assert.equal(status, 401);
  });

  it("returns the profile with a valid token", async () => {
    const { status, body } = await api("/me", { token });
    assert.equal(status, 200);
    assert.equal(body.user.email, email);
  });

  it("rejects a forged token", async () => {
    const { status } = await api("/me", { token: "palsu.bukan.token" });
    assert.equal(status, 401);
  });

  it("updates the profile partially", async () => {
    const before = await api("/me", { token });

    const { status, body } = await api("/me", {
      method: "PATCH",
      token,
      body: { bio: "Bio dari pengujian otomatis." },
    });

    assert.equal(status, 200);
    assert.equal(body.user.bio, "Bio dari pengujian otomatis.");
    assert.equal(body.user.name, before.body.user.name);
  });

  it("rejects an empty patch", async () => {
    const { status } = await api("/me", { method: "PATCH", token, body: {} });
    assert.equal(status, 400);
  });
});

describe("public catalogue", () => {
  it("lists only published stories", async () => {
    const { status, body } = await api("/stories");
    assert.equal(status, 200);
    assert.ok(body.stories.length > 0);
    assert.ok(body.stories.every((story) => story.status === "published"));
  });

  it("hides draft chapters from a reader", async () => {
    const { body } = await api("/stories");
    const withDraft = body.stories.find((story) => story.totalChapters > story.chapterCount);

    if (!withDraft) return;

    assert.ok(
      withDraft.chapters.every((chapter) => chapter.status === "published"),
    );
  });

  it("counts only published chapters in the word count", async () => {
    const { body } = await api("/stories");
    const story = body.stories.find((item) => item.chapterCount > 0);
    const expected = story.chapters
      .filter((chapter) => chapter.status === "published")
      .reduce((sum, chapter) => sum + chapter.words, 0);

    assert.equal(story.wordCount, expected);
  });

  it("answers 404 for a draft story requested by a stranger", async () => {
    const mine = await api("/stories?mine=1", { token: await ownerToken() });
    const draft = mine.body.stories.find((story) => story.status === "draft");

    if (!draft) return;

    const { status } = await api(`/stories/${draft.slug}`);
    assert.equal(status, 404);
  });

  it("lists only public universes", async () => {
    const { status, body } = await api("/universes");
    assert.equal(status, 200);
    assert.ok(body.universes.every((universe) => universe.visibility === "public"));
  });
});

let cachedOwner;

async function ownerToken() {
  if (cachedOwner) return cachedOwner;

  const { body } = await api("/auth/login", {
    method: "POST",
    body: { email: "elowen-vance@lorekeeper.test", password: "lorekeeper123" },
  });

  cachedOwner = body.token;
  return cachedOwner;
}

describe("ownership", () => {
  let ownerA;
  let ownerB;
  let storyId;

  before(async () => {
    const a = await api("/auth/login", {
      method: "POST",
      body: { email: "elowen-vance@lorekeeper.test", password: "lorekeeper123" },
    });
    const b = await api("/auth/login", {
      method: "POST",
      body: { email: "tomas-reid@lorekeeper.test", password: "lorekeeper123" },
    });

    ownerA = a.body.token;
    ownerB = b.body.token;
  });

  it("creates a story for the signed-in user", async () => {
    const { status, body } = await api("/stories", {
      method: "POST",
      token: ownerA,
      body: {
        title: "Cerita Uji Kepemilikan",
        genre: "Horror",
        synopsis: "Sinopsis yang cukup panjang untuk lolos validasi Zod.",
      },
    });

    assert.equal(status, 201);
    assert.equal(body.story.status, "draft");
    storyId = body.story.id;
  });

  it("refuses an edit by another user", async () => {
    const { status } = await api(`/stories/${storyId}`, {
      method: "PATCH",
      token: ownerB,
      body: { title: "Dibajak" },
    });

    assert.equal(status, 403);
  });

  it("allows the owner to edit", async () => {
    const { status, body } = await api(`/stories/${storyId}`, {
      method: "PATCH",
      token: ownerA,
      body: { title: "Judul Baru" },
    });

    assert.equal(status, 200);
    assert.equal(body.story.title, "Judul Baru");
  });

  it("refuses deletion by another user", async () => {
    const { status } = await api(`/stories/${storyId}`, {
      method: "DELETE",
      token: ownerB,
    });

    assert.equal(status, 403);
  });

  it("refuses writing into another user's universe", async () => {
    const universes = await api("/universes?mine=1", { token: ownerA });
    const target = universes.body.universes[0];

    const { status } = await api(`/lore/universe/${target.id}`, {
      method: "POST",
      token: ownerB,
      body: { title: "Nyusup", category: "Faction", canon: "canon" },
    });

    assert.equal(status, 403);
  });

  it("removes the story for its owner", async () => {
    const { status } = await api(`/stories/${storyId}`, {
      method: "DELETE",
      token: ownerA,
    });

    assert.equal(status, 200);
  });
});

describe("chapters", () => {
  let token;
  let storyId;
  let chapterId;

  before(async () => {
    token = await ownerToken();

    const created = await api("/stories", {
      method: "POST",
      token,
      body: {
        title: "Cerita Uji Bab",
        genre: "Mythic",
        synopsis: "Sinopsis yang cukup panjang untuk lolos validasi Zod.",
      },
    });

    storyId = created.body.story.id;
  });

  it("creates a chapter and counts its words", async () => {
    const { status, body } = await api(`/chapters/story/${storyId}`, {
      method: "POST",
      token,
      body: { title: "Bab Satu", content: "satu dua tiga empat" },
    });

    assert.equal(status, 201);
    assert.equal(body.chapter.words, 4);
    chapterId = body.chapter.id;
  });

  it("recounts words when the content changes", async () => {
    const { body } = await api(`/chapters/${chapterId}`, {
      method: "PATCH",
      token,
      body: { content: "satu dua tiga" },
    });

    assert.equal(body.chapter.words, 3);
  });

  it("reorders chapters", async () => {
    const second = await api(`/chapters/story/${storyId}`, {
      method: "POST",
      token,
      body: { title: "Bab Dua", content: "isi" },
    });

    const { status } = await api(`/chapters/story/${storyId}/reorder`, {
      method: "POST",
      token,
      body: { order: [second.body.chapter.id, chapterId] },
    });

    assert.equal(status, 200);

    const list = await api(`/chapters?story=${storyId}`, { token });
    assert.equal(list.body.chapters[0].title, "Bab Dua");
  });

  after(async () => {
    await api(`/stories/${storyId}`, { method: "DELETE", token });
  });
});

describe("library", () => {
  let token;
  let storyId;

  before(async () => {
    token = await ownerToken();
    const list = await api("/stories");
    storyId = list.body.stories[0].id;
  });

  it("bookmarks a published story", async () => {
    const { status } = await api(`/library/bookmarks/${storyId}`, {
      method: "POST",
      token,
    });

    assert.equal(status, 200);
  });

  it("appears in the library", async () => {
    const { body } = await api("/library", { token });
    assert.ok(body.bookmarks.some((story) => story.id === storyId));
  });

  it("rejects an out-of-range progress value", async () => {
    const { status } = await api(`/library/progress/${storyId}`, {
      method: "PUT",
      token,
      body: { percent: 150 },
    });

    assert.equal(status, 400);
  });

  it("stores reading progress", async () => {
    const { status, body } = await api(`/library/progress/${storyId}`, {
      method: "PUT",
      token,
      body: { percent: 40 },
    });

    assert.equal(status, 200);
    assert.equal(body.progress.percent, 40);
  });

  it("refuses following yourself", async () => {
    const me = await api("/me", { token });
    const { status } = await api(`/library/follows/${me.body.user.id}`, {
      method: "POST",
      token,
    });

    assert.equal(status, 400);
  });

  it("removes the bookmark", async () => {
    const { status } = await api(`/library/bookmarks/${storyId}`, {
      method: "DELETE",
      token,
    });

    assert.equal(status, 200);
  });
});
