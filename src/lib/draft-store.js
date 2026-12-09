/**
 * draft-store — the crash net under the chapter editor (§1.3).
 *
 * The service (`chapterService`) is the real save: it is what the public pages
 * read. This store is a second, much dumber copy written to localStorage on
 * every change, so work survives the window where the debounced save has not
 * fired yet (close the tab 1.2s after typing → the service never saw it).
 *
 * It is deliberately separate from `mock-api`'s store: a draft is not a saved
 * chapter, and nothing outside the editor should be able to read one.
 */

const PREFIX = "lorekeeper_draft_";

function key(chapterId) {
  return `${PREFIX}${chapterId}`;
}

/**
 * Returns `{ title, status, content, savedAt }` or null. Any failure is treated
 * as "no draft" — a corrupted or unreadable draft must never break the editor.
 */
export function readDraft(chapterId) {
  if (!chapterId) return null;

  try {
    const raw = localStorage.getItem(key(chapterId));
    if (!raw) return null;

    const draft = JSON.parse(raw);
    if (typeof draft?.content !== "string") return null;

    return draft;
  } catch {
    return null;
  }
}

/**
 * Writes the draft. Returns false when the write failed (quota, private mode) —
 * the caller keeps working in memory and says so, rather than pretending.
 */
export function writeDraft(chapterId, draft) {
  if (!chapterId) return false;

  try {
    localStorage.setItem(key(chapterId), JSON.stringify({ ...draft, savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(chapterId) {
  if (!chapterId) return;

  try {
    localStorage.removeItem(key(chapterId));
  } catch {
    // Already unreadable: there is nothing left to clean up.
  }
}
