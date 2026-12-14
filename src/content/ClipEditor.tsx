import { useEffect, useMemo, useRef, useState } from "react";
import { exportSlice } from "../lib/export-slice";
import type { ClipDraft } from "../lib/types";

type Props = {
  draft: ClipDraft;
  defaultClipSec: number;
  onClose: () => void;
  onReplaceDraft: (next: ClipDraft) => void;
};

export function ClipEditor({
  draft,
  defaultClipSec,
  onClose,
  onReplaceDraft,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dragOffset = useRef<{ x: number; y: number } | null>(null);

  const mediaDuration = Math.max(5, draft.durationSec);
  const initialLen = Math.min(defaultClipSec, mediaDuration);

  const [title, setTitle] = useState(draft.titleHint);
  const [startSec, setStartSec] = useState(
    Math.max(0, mediaDuration - initialLen),
  );
  const [endSec, setEndSec] = useState(mediaDuration);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const selection = Math.max(0.5, endSec - startSec);

  const shareUrl = useMemo(() => {
    if (draft.watchUrl) return draft.watchUrl;
    return draft.objectUrl;
  }, [draft]);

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
    const v = videoRef.current;
    if (!v) return;
    const onMeta = () => {
      // Prefer real media duration when available.
      if (Number.isFinite(v.duration) && v.duration > 0) {
        const d = v.duration;
        setEndSec((end) => Math.min(end, d));
        setStartSec((start) => Math.min(start, Math.max(0, d - initialLen)));
      }
    };
    v.addEventListener("loadedmetadata", onMeta);
    return () => v.removeEventListener("loadedmetadata", onMeta);
  }, [draft.objectUrl, initialLen]);

  const previewSelection = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = startSec;
    void v.play();
    const stopAt = endSec;
    const onTime = () => {
      if (v.currentTime >= stopAt) {
        v.pause();
        v.removeEventListener("timeupdate", onTime);
      }
    };
    v.addEventListener("timeupdate", onTime);
  };

  const download = async () => {
    setBusy(true);
    setStatus("Exportando recorte…");
    try {
      const sliced =
        Math.abs(selection - mediaDuration) < 0.35 && startSec < 0.2
          ? draft.blob
          : await exportSlice(draft.objectUrl, startSec, endSec);
      const url = URL.createObjectURL(sliced);
      const a = document.createElement("a");
      a.href = url;
      const safe = title.replace(/[^\w\-]+/g, "_").slice(0, 48) || "openclip";
      a.download = `${safe}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus("Descarga iniciada");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Error al exportar");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus(
        draft.watchUrl
          ? "Link de YouTube (timestamp) copiado"
          : "Link local del clip copiado (válido en esta sesión)",
      );
    } catch {
      setStatus("No se pudo copiar el link");
    }
  };

  const applyTrim = async () => {
    setBusy(true);
    setStatus("Aplicando recorte…");
    try {
      const sliced = await exportSlice(draft.objectUrl, startSec, endSec);
      const objectUrl = URL.createObjectURL(sliced);
      onReplaceDraft({
        ...draft,
        blob: sliced,
        objectUrl,
        durationSec: selection,
        titleHint: title,
      });
      setStartSec(0);
      setEndSec(selection);
      setStatus("Recorte aplicado");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Error al recortar");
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
      aria-label="Editor OpenClip"
    >
      <div
        className="openclip-overlay-header"
        onMouseDown={(ev) => {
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
              Segmento {mediaDuration.toFixed(0)}s · selección{" "}
              {selection.toFixed(0)}s
            </span>
          </div>
        </div>
        <button
          type="button"
          className="openclip-close"
          onClick={onClose}
          aria-label="Cerrar"
        >
          ×
        </button>
      </div>

      <div className="openclip-overlay-body">
        <div className="openclip-preview">
          <video
            ref={videoRef}
            src={draft.objectUrl}
            controls
            playsInline
          />
        </div>

        <div className="openclip-field">
          <label htmlFor="openclip-title">Título</label>
          <input
            id="openclip-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
          />
        </div>

        <div className="openclip-field">
          <div className="openclip-range-row">
            <label htmlFor="openclip-start">Inicio</label>
            <span>{startSec.toFixed(1)}s</span>
          </div>
          <input
            id="openclip-start"
            type="range"
            min={0}
            max={Math.max(0, endSec - 5)}
            step={0.1}
            value={startSec}
            onChange={(e) => setStartSec(Number(e.target.value))}
          />
        </div>

        <div className="openclip-field">
          <div className="openclip-range-row">
            <label htmlFor="openclip-end">Fin</label>
            <span>{endSec.toFixed(1)}s</span>
          </div>
          <input
            id="openclip-end"
            type="range"
            min={Math.min(mediaDuration, startSec + 5)}
            max={mediaDuration}
            step={0.1}
            value={endSec}
            onChange={(e) => setEndSec(Number(e.target.value))}
          />
        </div>

        <div className="openclip-actions">
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => void download()}
          >
            Descargar
          </button>
          <button type="button" disabled={busy} onClick={() => void copyLink()}>
            Copiar link
          </button>
          <button type="button" disabled={busy} onClick={previewSelection}>
            Preview
          </button>
          <button type="button" disabled={busy} onClick={() => void applyTrim()}>
            Aplicar recorte
          </button>
          <button type="button" disabled={busy} onClick={onClose}>
            Cerrar
          </button>
        </div>

        {status ? <p className="openclip-note">{status}</p> : null}
        <p className="openclip-note">
          Respeta los derechos del creador al compartir. El link de YouTube
          apunta al momento del live/VOD cuando está disponible; el archivo
          .webm es local.
        </p>
      </div>
    </div>
  );
}
