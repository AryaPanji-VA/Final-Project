const PREFIX = "lorekeeper_draft_";

function key(chapterId) {
  return `${PREFIX}${chapterId}`;
}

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
    void 0;
  }
}
