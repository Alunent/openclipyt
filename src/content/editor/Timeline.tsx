import {
  useCallback,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { ClipSelection } from "./trim";
import {
  NUDGE_COARSE_SEC,
  NUDGE_FINE_SEC,
  formatTimecode,
  moveEnd,
  moveStart,
  moveWindow,
  selectionDuration,
} from "./trim";

type TimelineProps = {
  bufferDurationSec: number;
  selection: ClipSelection;
  onChange: (next: ClipSelection) => void;
  playheadSec: number;
};

type DragMode = "start" | "end" | "window";

export function Timeline({
  bufferDurationSec,
  selection,
  onChange,
  playheadSec,
}: TimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragMode = useRef<DragMode | null>(null);
  const lastX = useRef(0);
  const labelId = useId();

  const pct = useCallback(
    (sec: number) => {
      if (bufferDurationSec <= 0) return 0;
      return (sec / bufferDurationSec) * 100;
    },
    [bufferDurationSec],
  );

  const secFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || bufferDurationSec <= 0) return 0;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return ratio * bufferDurationSec;
    },
    [bufferDurationSec],
  );

  function beginDrag(mode: DragMode, event: ReactPointerEvent) {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragMode.current = mode;
    lastX.current = event.clientX;
  }

  function onPointerMove(event: ReactPointerEvent) {
    if (!dragMode.current) return;
    const mode = dragMode.current;
    if (mode === "window") {
      const el = trackRef.current;
      if (!el || bufferDurationSec <= 0) return;
      const deltaPx = event.clientX - lastX.current;
      lastX.current = event.clientX;
      const deltaSec =
        (deltaPx / el.getBoundingClientRect().width) * bufferDurationSec;
      onChange(moveWindow(selection, deltaSec, bufferDurationSec));
      return;
    }
    const at = secFromClientX(event.clientX);
    if (mode === "start") {
      onChange(moveStart(selection, at, bufferDurationSec));
    } else {
      onChange(moveEnd(selection, at, bufferDurationSec));
    }
  }

  function endDrag(event: ReactPointerEvent) {
    if (!dragMode.current) return;
    dragMode.current = null;
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  }

  function nudge(
    which: "start" | "end",
    event: KeyboardEvent<HTMLButtonElement>,
  ) {
    const step =
      event.shiftKey || event.altKey ? NUDGE_COARSE_SEC : NUDGE_FINE_SEC;
    let delta = 0;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") delta = -step;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") delta = step;
    if (!delta) return;
    event.preventDefault();
    if (which === "start") {
      onChange(
        moveStart(selection, selection.startSec + delta, bufferDurationSec),
      );
    } else {
      onChange(moveEnd(selection, selection.endSec + delta, bufferDurationSec));
    }
  }

  const left = pct(selection.startSec);
  const width = pct(selectionDuration(selection));
  const playhead = pct(playheadSec);

  return (
    <div className="openclip-timeline">
      <div className="openclip-timeline-labels" id={labelId}>
        <span>{formatTimecode(selection.startSec)}</span>
        <span className="openclip-timeline-duration">
          {formatTimecode(selectionDuration(selection))}
        </span>
        <span>{formatTimecode(selection.endSec)}</span>
      </div>

      <div
        ref={trackRef}
        className="openclip-timeline-track"
        role="group"
        aria-labelledby={labelId}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="openclip-timeline-rail" aria-hidden="true" />
        <div
          className="openclip-timeline-window"
          style={{ left: `${left}%`, width: `${width}%` }}
          onPointerDown={(e) => beginDrag("window", e)}
        >
          <button
            type="button"
            className="openclip-timeline-handle openclip-timeline-handle-start"
            aria-label={`Start handle, ${formatTimecode(selection.startSec)}. Arrow keys adjust.`}
            aria-valuemin={0}
            aria-valuemax={selection.endSec}
            aria-valuenow={selection.startSec}
            aria-valuetext={formatTimecode(selection.startSec)}
            onPointerDown={(e) => {
              e.stopPropagation();
              beginDrag("start", e);
            }}
            onKeyDown={(e) => nudge("start", e)}
          />
          <button
            type="button"
            className="openclip-timeline-handle openclip-timeline-handle-end"
            aria-label={`End handle, ${formatTimecode(selection.endSec)}. Arrow keys adjust.`}
            aria-valuemin={selection.startSec}
            aria-valuemax={bufferDurationSec}
            aria-valuenow={selection.endSec}
            aria-valuetext={formatTimecode(selection.endSec)}
            onPointerDown={(e) => {
              e.stopPropagation();
              beginDrag("end", e);
            }}
            onKeyDown={(e) => nudge("end", e)}
          />
        </div>
        <div
          className="openclip-timeline-playhead"
          style={{ left: `${playhead}%` }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
