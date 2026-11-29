import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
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
import { LoadingState } from "@/components/shared/loading-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";

/**
 * ChapterEditorPage — the writing surface (§7.8).
 *
 * Rendered inside EditorLayout, so the page owns no header and no card: the
 * title is the first line of the document and the body is the rest of it.
 * Everything that used to sit above the canvas (back link, overline, story
 * name, status, save actions, toolbar, word count) now lives in the layout's
 * two bars, published upward through `setChrome`.
 *
 * Word count is derived live from the text, never stored.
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
  const [savedAt, setSavedAt] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("draft");
  const [content, setContent] = useState("");
  const [isDirty, setIsDirty] = useState(false);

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

        setStory(storyData);
        setChapter(chapterData);
        setTitle(chapterData.title);
        setStatus(chapterData.status);
        setContent(chapterData.content);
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

  const words = content.split(/\s+/).filter(Boolean).length;
  const index = chapter ? String(chapter.index).padStart(2, "0") : "00";

  function wrap(marker) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const { selectionStart: start, selectionEnd: end } = textarea;
    const selected = content.slice(start, end) || "text";
    const next = content.slice(0, start) + marker + selected + marker + content.slice(end);

    setContent(next);
    setIsDirty(true);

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
    setIsDirty(true);

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }

  async function save() {
    setIsSaving(true);
    setServerError(null);

    try {
      const updated = await chapterService.update(chapterId, { title, status, content });
      setChapter(updated);
      setSavedAt(new Date());
      setIsDirty(false);
    } catch (error) {
      setServerError(error.message ?? "The chapter could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function saveAndPublish() {
    setStatus("published");
    setIsSaving(true);
    setServerError(null);

    try {
      const updated = await chapterService.update(chapterId, {
        title,
        status: "published",
        content,
      });
      setChapter(updated);
      setSavedAt(new Date());
      setIsDirty(false);
    } catch (error) {
      setServerError(error.message ?? "The chapter could not be published.");
    } finally {
      setIsSaving(false);
    }
  }

  /**
   * Handlers are read through a ref so the chrome effect below can depend on
   * primitives only. `save` closes over `content`, so it is a new function on
   * every keystroke; putting it in the dependency array would re-publish the
   * chrome on every keystroke, and a new object in the layout's state means a
   * layout re-render — every character, forever.
   */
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
            onChange={(event) => {
              setStatus(event.target.value);
              setIsDirty(true);
            }}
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
          <p className="hidden text-[11.5px] text-ink-faint sm:block" aria-live="polite">
            {isSaving
              ? "Saving…"
              : savedAt
                ? `Saved ${savedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                : isDirty
                  ? "Unsaved"
                  : ""}
          </p>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => handlers.current.save()}
            disabled={isSaving}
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
  }, [setChrome, story, chapter, index, status, isSaving, savedAt, isDirty, words]);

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
        onChange={(event) => {
          setTitle(event.target.value);
          setIsDirty(true);
        }}
        placeholder="Chapter title"
        aria-label="Chapter title"
        className="w-full border-0 border-b border-border/60 bg-transparent px-0 pb-3 font-reading text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-medium leading-[1.1] tracking-[-0.012em] text-ink placeholder:text-ink-faint transition-colors focus-visible:border-border-strong focus-visible:outline-none"
      />

      <textarea
        ref={textareaRef}
        value={content}
        onChange={(event) => {
          setContent(event.target.value);
          setIsDirty(true);
        }}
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
