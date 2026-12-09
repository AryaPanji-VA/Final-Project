import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useBlocker, useNavigate, useOutletContext, useParams } from "react-router";
import {
  Bold,
  ChevronDown,
  Italic,
  LoaderCircle,
  Minus,
  Quote,
  Save,
  ShieldCheck,
} from "lucide-react";

import { chapterService, storyService } from "@/services/mock-api";
import { clearDraft, readDraft, writeDraft } from "@/lib/draft-store";
import { useAutosave } from "@/hooks/use-autosave";
import { LoadingState } from "@/components/shared/loading-state";
import { ErrorState } from "@/components/shared/error-state";
import { DraftRecoveryDialog, UnsavedChangesDialog } from "@/components/shared/editor-guard-dialogs";
import { Button } from "@/components/ui/button";

/** Autosave fires 1.5s after the last keystroke (§1.2.1). */
const AUTOSAVE_DELAY = 1500;

/** The local draft fires well before that — it is the crash net (§1.2.3). */
const DRAFT_DELAY = 400;

/**
 * ChapterEditorPage — the writing surface (§7.8, §1).
 *
 * Rendered inside EditorLayout, so the page owns no header and no card: the
 * title is the first line of the document and the body is the rest of it.
 * Everything that used to sit above the canvas lives in the layout's two bars,
 * published upward through `setChrome`.
 *
 * Phase 1 adds the safety net:
 *   - `isDirty` is derived by comparing the editor's text against the last
 *     persisted snapshot. It is not a state of its own: a flag can be left
 *     stuck on by one missed call site, a comparison cannot.
 *   - autosave fires 1.5s after the last keystroke.
 *   - a local draft is written 400ms after the last keystroke, so a crash or a
 *     killed tab is recoverable even though autosave never ran.
 *   - leaving with unsaved work is blocked: `beforeunload` for the tab,
 *     `useBlocker` for in-app navigation.
 */
export function ChapterEditorPage() {
  const { storyId, chapterId } = useParams();
  const navigate = useNavigate();
  const { setChrome } = useOutletContext();

  const [story, setStory] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);

  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("draft");
  const [content, setContent] = useState("");

  /** The last persisted values. Everything "unsaved" is measured against this. */
  const [saved, setSaved] = useState({ title: "", status: "draft", content: "" });

  /** A local draft found on load, offered once. */
  const [pendingDraft, setPendingDraft] = useState(null);

  const textareaRef = useRef(null);

  useEffect(() => {
    let active = true;

    Promise.all([storyService.get(storyId), chapterService.get(chapterId)])
      .then(([storyData, chapterData]) => {
        if (!active) return;
        if (!storyData) throw new Error("That story could not be found.");
        if (!chapterData || chapterData.storyId !== storyData.id) {
          throw new Error("That chapter could not be found.");
        }

        const snapshot = {
          title: chapterData.title,
          status: chapterData.status,
          content: chapterData.content,
        };

        setStory(storyData);
        setChapter(chapterData);
        setTitle(snapshot.title);
        setStatus(snapshot.status);
        setContent(snapshot.content);
        setSaved(snapshot);

        // A draft that differs from the saved chapter means work was written
        // and never reached the service. Offer it before anything overwrites it.
        const draft = readDraft(chapterId);
        if (draft && draft.content !== snapshot.content) setPendingDraft(draft);
      })
      .catch((requestError) => {
        if (active) setLoadError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storyId, chapterId]);

  const isDirty =
    Boolean(chapter) &&
    (content !== saved.content || title !== saved.title || status !== saved.status);

  const words = content.split(/\s+/).filter(Boolean).length;
  const index = chapter ? String(chapter.index).padStart(2, "0") : "00";

  /** The newest editor values, readable from timers and event listeners. */
  const latest = useRef({ title, status, content });
  useEffect(() => {
    latest.current = { title, status, content };
  });

  /**
   * Save the current text. `useCallback` keeps one identity for as long as the
   * chapter does — it reads the values from `latest`, so it never needs to be
   * rebuilt per keystroke. A function whose identity changed on every keystroke
   * would restart the autosave timer forever and it would never fire.
   */
  const save = useCallback(async () => {
    const snapshot = latest.current;

    setIsSaving(true);
    setServerError(null);

    try {
      const updated = await chapterService.update(chapterId, snapshot);
      setChapter(updated);
      setSaved(snapshot);
      setSavedAt(new Date());
      // Saved for real: the local draft has nothing left to protect.
      clearDraft(chapterId);
    } catch (error) {
      setServerError(error.message ?? "The chapter could not be saved.");
      // The draft is now the only copy of this text — keep it.
      writeDraft(chapterId, snapshot);
      throw error;
    } finally {
      setIsSaving(false);
    }
  }, [chapterId]);

  useAutosave({
    signature: `${title}\u0000${status}\u0000${content}`,
    // Not while a recovery offer is open: saving would overwrite the draft the
    // writer is being asked about.
    enabled: isDirty && !isSaving && !pendingDraft,
    onSave: save,
    delay: AUTOSAVE_DELAY,
  });

  // Local draft, earlier than autosave: this is the copy that survives a crash.
  useEffect(() => {
    if (!isDirty) return undefined;

    const timer = setTimeout(() => writeDraft(chapterId, latest.current), DRAFT_DELAY);
    return () => clearTimeout(timer);
  }, [chapterId, isDirty, title, status, content]);

  // Tab close. The draft is flushed synchronously first, so the confirmation
  // prompt cannot cost the last few hundred milliseconds of typing.
  useEffect(() => {
    if (!isDirty) return undefined;

    function onBeforeUnload(event) {
      writeDraft(chapterId, latest.current);
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [chapterId, isDirty]);

  // In-app navigation. The function form re-reads `isDirty` on every attempt,
  // so the guard switches itself off the moment autosave catches up. Needs a
  // data router — see the note in app-routes.jsx.
  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
    [isDirty],
  );

  const blocker = useBlocker(shouldBlock);

  function wrap(marker) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const { selectionStart: start, selectionEnd: end } = textarea;
    const selected = content.slice(start, end) || "text";
    const next = content.slice(0, start) + marker + selected + marker + content.slice(end);

    setContent(next);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + marker.length, start + marker.length + selected.length);
    });
  }

  function prefixLine(prefix) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    const next = content.slice(0, lineStart) + prefix + content.slice(lineStart);

    setContent(next);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }

  async function saveAndPublish() {
    setIsSaving(true);
    setServerError(null);

    const snapshot = { ...latest.current, status: "published" };
    setStatus("published");

    try {
      const updated = await chapterService.update(chapterId, snapshot);
      setChapter(updated);
      setSaved(snapshot);
      setSavedAt(new Date());
      clearDraft(chapterId);
    } catch (error) {
      setServerError(error.message ?? "The chapter could not be published.");
      writeDraft(chapterId, latest.current);
    } finally {
      setIsSaving(false);
    }
  }

  /** Handlers read through a ref: the chrome effect must not depend on them. */
  const handlers = useRef({ save, saveAndPublish, wrap, prefixLine });
  useEffect(() => {
    handlers.current = { save, saveAndPublish, wrap, prefixLine };
  });

  // Publish the page's controls into the shell's two bars.
  useEffect(() => {
    setChrome({
      title: story?.title ?? "",
      // Nothing in the bars claims a position until the chapter has loaded —
      // a trail reading "Ch. 00" for a moment is worse than an empty one.
      meta: chapter ? `Ch. ${index}` : "",
      overline: chapter ? `Chapter ${index}` : "",
      status: (
        <div className="relative">
          <select
            aria-label="Chapter status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={`h-8 w-auto cursor-pointer appearance-none rounded-[2px] bg-transparent pl-2 pr-7 text-[12px] transition-colors hover:bg-paper-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arcane-bright [&>option]:bg-surface [&>option]:text-ink ${
              status === "published" ? "text-positive" : "text-ink-muted"
            }`}
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>

          <ChevronDown
            className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-ink-faint"
            aria-hidden="true"
          />
        </div>
      ),
      actions: (
        <>
          <SaveStatus
            isSaving={isSaving}
            isDirty={isDirty}
            savedAt={savedAt}
            hasDraft={Boolean(pendingDraft)}
            onOpenDraft={() => setPendingDraft(readDraft(chapterId))}
          />

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => handlers.current.save()}
            disabled={isSaving || !isDirty}
            title="Save draft (Ctrl/Cmd + S)"
            aria-label="Save draft"
          >
            <Save aria-hidden="true" />
          </Button>

          <Button size="sm" onClick={() => handlers.current.saveAndPublish()} disabled={isSaving}>
            {isSaving ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                <span className="hidden sm:inline">Saving…</span>
              </>
            ) : (
              <>
                <ShieldCheck aria-hidden="true" />
                Publish
              </>
            )}
          </Button>
        </>
      ),
      tools: (
        <>
          <ToolButton onClick={() => handlers.current.wrap("**")} label="Bold">
            <Bold aria-hidden="true" />
          </ToolButton>

          <ToolButton onClick={() => handlers.current.wrap("_")} label="Italic">
            <Italic aria-hidden="true" />
          </ToolButton>

          <ToolButton onClick={() => handlers.current.prefixLine("> ")} label="Block quote">
            <Quote aria-hidden="true" />
          </ToolButton>

          <ToolButton onClick={() => handlers.current.prefixLine("— ")} label="Scene break">
            <Minus aria-hidden="true" />
          </ToolButton>

          <span className="type-num ml-2 hidden text-ink-faint sm:inline">
            {words.toLocaleString("en-GB")} words
          </span>
        </>
      ),
    });
  }, [
    setChrome,
    story,
    chapter,
    chapterId,
    index,
    status,
    isSaving,
    isDirty,
    savedAt,
    pendingDraft,
    words,
  ]);

  if (loadError) {
    return (
      <ErrorState
        title="Chapter unavailable"
        message={loadError}
        onRetry={() => navigate(`/studio/writing/${storyId}`)}
        retryLabel="Back to the story"
      />
    );
  }

  if (isLoading) {
    return <LoadingState variant="prose" label="Loading chapter…" />;
  }

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="flex flex-col"
      >
        {/* The title is the first line of the page, not a field above it. */}
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Chapter title"
          aria-label="Chapter title"
          className="w-full border-0 border-b border-border/60 bg-transparent px-0 pb-3 font-reading text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.012em] text-ink placeholder:text-ink-faint transition-colors focus-visible:border-border-strong focus-visible:outline-none"
        />

        <textarea
          ref={textareaRef}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Begin the chapter. Blank lines separate paragraphs; the reader sets the first letter as a drop cap."
          aria-label="Chapter text"
          className="mt-6 min-h-[calc(100dvh-var(--editor-chrome)-20rem)] w-full resize-y bg-transparent px-0 py-0 font-reading text-[18.5px] leading-[1.78] text-ink placeholder:text-ink-faint focus:outline-none"
        />

        {serverError ? (
          <p
            role="alert"
            className="mt-6 border-l-2 border-alert bg-alert/5 py-2 pl-3 text-[13px] text-alert"
          >
            {serverError}
          </p>
        ) : null}

        <div className="mt-10 flex items-center justify-between border-t border-border pt-4">
          <p className="text-[11.5px] text-ink-faint">
            Markdown-lite · <span className="type-num">{words.toLocaleString("en-GB")}</span> words
          </p>

          <Button variant="ghost" asChild>
            <Link to={`/studio/writing/${storyId}`}>Done</Link>
          </Button>
        </div>
      </form>

      <DraftRecoveryDialog
        draft={pendingDraft}
        onRestore={() => {
          setTitle(pendingDraft.title ?? title);
          setStatus(pendingDraft.status ?? status);
          setContent(pendingDraft.content);
          setPendingDraft(null);
        }}
        onDiscard={() => {
          clearDraft(chapterId);
          setPendingDraft(null);
        }}
      />

      <UnsavedChangesDialog
        open={blocker.state === "blocked"}
        isSaving={isSaving}
        onStay={() => blocker.reset?.()}
        onDiscard={() => {
          clearDraft(chapterId);
          // Match the editor to what is stored, so the guard lets this
          // navigation through on the next attempt.
          setSaved({ title, status, content });
          blocker.proceed?.();
        }}
        onSaveAndLeave={async () => {
          try {
            await save();
          } catch {
            // The dialog stays open with the error line visible above it.
            return;
          }
          blocker.proceed?.();
        }}
      />
    </>
  );
}

/**
 * The save line (§1.3): a 6px dot and a short phrase, announced politely.
 * A local draft outranks everything else — it is the one state the writer may
 * still need to act on.
 */
function SaveStatus({ isSaving, isDirty, savedAt, hasDraft, onOpenDraft }) {
  if (hasDraft) {
    return (
      <button
        type="button"
        onClick={onOpenDraft}
        className="hidden items-center gap-2 rounded-[2px] px-1 text-[11.5px] text-brass hover:underline sm:flex"
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-brass" />
        Local draft is newer
      </button>
    );
  }

  const state = isSaving
    ? { dot: "bg-caution animate-pulse", text: "Saving…" }
    : isDirty
      ? { dot: "bg-caution", text: "Unsaved changes" }
      : savedAt
        ? {
            dot: "bg-positive",
            text: `Saved ${savedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`,
          }
        : { dot: "bg-ink-faint", text: "No changes" };

  return (
    <p aria-live="polite" className="hidden items-center gap-2 text-[11.5px] text-ink-faint sm:flex">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${state.dot}`} />
      {state.text}
    </p>
  );
}

/** One toolbar control. 40px on touch, 32px on pointer. */
function ToolButton({ onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-[2px] text-ink-faint transition-colors hover:bg-paper-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arcane-bright sm:size-8 [&_svg]:size-4"
    >
      {children}
    </button>
  );
}
