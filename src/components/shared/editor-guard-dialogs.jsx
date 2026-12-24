import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function clock(value) {
  return new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function DraftRecoveryDialog({ draft, onRestore, onDiscard }) {
  const preview = (draft?.content ?? "").trim().split("\n").filter(Boolean).slice(0, 3).join("\n");

  return (
    <Dialog open={Boolean(draft)} onOpenChange={(open) => !open && onDiscard()}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>An unsaved draft</DialogTitle>
          <DialogDescription>
            {draft
              ? `There is writing from ${clock(draft.savedAt)} that is newer than the saved chapter. Restore it?`
              : null}
          </DialogDescription>
        </DialogHeader>

        {preview ? (
          <p className="whitespace-pre-line rounded-[3px] bg-paper-muted p-3 font-reading text-[15px] leading-[1.7] text-ink-muted">
            {preview}
          </p>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={onDiscard}>
            Discard draft
          </Button>
          <Button onClick={onRestore}>Restore</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UnsavedChangesDialog({ open, isSaving, onStay, onDiscard, onSaveAndLeave }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onStay()}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Leave with unsaved changes?</DialogTitle>
          <DialogDescription>
            This chapter has writing that has not been saved yet. Save it before leaving, or
            discard the last change.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="ghost" onClick={onStay}>
            Stay here
          </Button>
          <Button variant="outline" onClick={onDiscard} disabled={isSaving}>
            Discard
          </Button>
          <Button onClick={onSaveAndLeave} disabled={isSaving}>
            {isSaving ? "Saving…" : "Save and leave"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
