import { useEffect, useMemo, useRef, useState } from "react";
import { exportSlice } from "../lib/export-slice";
import type { ClipDraft } from "../lib/types";
import { EmptyState, ErrorState, LoadingState } from "./editor/EditorStates";
import { Timeline } from "./editor/Timeline";
import {
  clampSelection,
  createDefaultSelection,
  formatTimecode,
  selectionDuration,
  type ClipSelection,
} from "./editor/trim";
import type {
  ClipEditorViewStatus,
  ClipExportPayload,
  ClipSharePayload,
} from "./editor/types";
import { VideoPreview } from "./editor/VideoPreview";

export type { ClipEditorViewStatus, ClipExportPayload, ClipSharePayload };

type Props = {
  draft: ClipDraft;
  defaultClipSec: number;
  onClose: () => void;
  onReplaceDraft: (next: ClipDraft) => void;
  /**
   * Host-provided share action (copy link, upload, Web Share, …).
   * Wired by the extension content layer when share backends are ready.
   */
  onShare?: (payload: ClipSharePayload) => void | Promise<void>;
  /** Overlay view when capture is not ready. Defaults to `"ready"`. */
  status?: ClipEditorViewStatus;
  /** Shown when `status` is `"error"`. */
  errorMessage?: string;
};

export function ClipEditor({
  draft,
  defaultClipSec,
  onClose,
  onReplaceDraft,
  onShare,
  status = "ready",
  errorMessage,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dragOffset = useRef<{ x: number; y: number } | null>(null);

  const mediaDuration = Math.max(0, draft.durationSec);

  const [title, setTitle] = useState(draft.titleHint);
  const [selection, setSelection] = useState<ClipSelection>(() =>
    createDefaultSelection(mediaDuration, defaultClipSec),
  );
  const [playheadSec, setPlayheadSec] = useState(selection.startSec);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const selectedLen = selectionDuration(selection);

  const payload = useMemo<ClipSharePayload>(
    () => ({
      blob: draft.blob,
      objectUrl: draft.objectUrl,
      startSec: selection.startSec,
      endSec: selection.endSec,
      durationSec: selectedLen,
      title: title.trim() || draft.titleHint || "OpenClip",
      watchUrl: draft.watchUrl,
      draft,
    }),
    [draft, selection, selectedLen, title],
  );

  useEffect(() => {
    setTitle(draft.titleHint);
    const next = createDefaultSelection(draft.durationSec, defaultClipSec);
    setSelection(next);
    setPlayheadSec(next.startSec);
    setNote(null);
  }, [draft.id, draft.objectUrl, draft.durationSec, draft.titleHint, defaultClipSec]);

  useEffect(() => {
    const onMove = (ev: MouseEvent) => {
      if (!dragOffset.current || !panelRef.current) return;
      const left = ev.clientX - dragOffset.current.x;
      const top = ev.clientY - dragOffset.current.y;
      setPos({ left: Math.max(8, left), top: Math.max(8, top) });
    };
    const onUp = () => {
      dragOffset.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || status !== "ready") return;
    const onMeta = () => {
      if (!Number.isFinite(v.duration) || v.duration <= 0) return;
      setSelection((prev) => clampSelection(prev, v.duration));
    };
    const onTime = () => setPlayheadSec(v.currentTime);
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("timeupdate", onTime);
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("timeupdate", onTime);
    };
  }, [draft.objectUrl, status]);

  const download = async () => {
    setBusy(true);
    setNote("Exporting clip…");
    try {
      const fullWindow =
        Math.abs(selectedLen - mediaDuration) < 0.35 && selection.startSec < 0.2;
      const sliced = fullWindow
        ? draft.blob
        : await exportSlice(
            draft.objectUrl,
            selection.startSec,
            selection.endSec,
          );
      const url = URL.createObjectURL(sliced);
      const a = document.createElement("a");
      a.href = url;
      const safe =
        payload.title.replace(/[^\w\-]+/g, "_").slice(0, 48) || "openclip";
      a.download = `${safe}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setNote("Download started");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Export failed");
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    setBusy(true);
    setNote(null);
    try {
      if (onShare) {
        await onShare(payload);
        setNote("Shared");
        return;
      }
      // Fallback until the extension wires `onShare`.
      const link = draft.watchUrl ?? draft.objectUrl;
      await navigator.clipboard.writeText(link);
      setNote(
        draft.watchUrl
          ? "YouTube timestamp link copied"
          : "Local clip link copied (this session only)",
      );
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Share failed");
    } finally {
      setBusy(false);
    }
  };

  const applyTrim = async () => {
    setBusy(true);
    setNote("Applying trim…");
    try {
      const sliced = await exportSlice(
        draft.objectUrl,
        selection.startSec,
        selection.endSec,
      );
      const objectUrl = URL.createObjectURL(sliced);
      onReplaceDraft({
        ...draft,
        blob: sliced,
        objectUrl,
        durationSec: selectedLen,
        titleHint: payload.title,
      });
      setNote("Trim applied");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Trim failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      ref={panelRef}
      className="openclip-overlay"
      style={pos ? { left: pos.left, top: pos.top, right: "auto" } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="OpenClip editor"
    >
      <div
        className="openclip-overlay-header"
        onMouseDown={(ev) => {
          if ((ev.target as HTMLElement).closest("button")) return;
          const rect = panelRef.current?.getBoundingClientRect();
          if (!rect) return;
          dragOffset.current = {
            x: ev.clientX - rect.left,
            y: ev.clientY - rect.top,
          };
        }}
      >
        <div>
          <strong>OpenClip</strong>
          <div>
            <span>
              {status === "ready"
                ? `${formatTimecode(mediaDuration)} buffer · ${formatTimecode(selectedLen)} selected`
                : "Clip creator"}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="openclip-close"
          onClick={onClose}
          aria-label="Close editor"
        >
          ×
        </button>
      </div>

      <div className="openclip-overlay-body">
        {status === "empty" ? <EmptyState /> : null}
        {status === "loading" ? <LoadingState /> : null}
        {status === "error" ? <ErrorState message={errorMessage} /> : null}

        {status === "ready" ? (
          <>
            <VideoPreview
              src={draft.objectUrl}
              startSec={selection.startSec}
              endSec={selection.endSec}
              videoRef={videoRef}
            />

            <Timeline
              bufferDurationSec={Math.max(mediaDuration, selectedLen)}
              selection={selection}
              onChange={(next) => {
                setSelection(next);
                const v = videoRef.current;
                if (
                  v &&
                  (v.currentTime < next.startSec || v.currentTime > next.endSec)
                ) {
                  v.currentTime = next.startSec;
                }
              }}
              playheadSec={playheadSec}
            />

            <div className="openclip-field">
              <label htmlFor="openclip-title">Title</label>
              <input
                id="openclip-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="Name this clip"
                autoComplete="off"
                disabled={busy}
              />
            </div>

            <div className="openclip-actions">
              <button
                type="button"
                className="primary"
                disabled={busy || selectedLen <= 0}
                onClick={() => void download()}
              >
                {busy ? "Working…" : "Download"}
              </button>
              <button
                type="button"
                disabled={busy || selectedLen <= 0}
                onClick={() => void share()}
              >
                Share
              </button>
              <button
                type="button"
                disabled={busy || selectedLen <= 0}
                onClick={() => void applyTrim()}
              >
                Apply trim
              </button>
              <button type="button" disabled={busy} onClick={onClose}>
                Close
              </button>
            </div>

            {note ? (
              <p
                className="openclip-note openclip-note-live"
                role="status"
                aria-live="polite"
              >
                {note}
              </p>
            ) : null}
            <p className="openclip-note">
              Respect the creator’s rights when sharing. YouTube links jump to
              the live/VOD moment when available; the .webm file stays local.
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}
