import { useEffect, useRef, useState } from "react";
import { exportSlice } from "../lib/export-slice";
import type { ClipDraft } from "../lib/types";
import { buildShareAttributionText } from "../lib/youtube";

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

  const watermark = {
    channelName: draft.channelName,
    sourceUrl: draft.channelUrl || draft.watchUrl,
  };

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
    setStatus("Exportando con atribución del canal…");
    try {
      // Always re-encode so the channel watermark is burned into the file.
      const sliced = await exportSlice(
        draft.objectUrl,
        startSec,
        endSec,
        watermark,
      );
      const url = URL.createObjectURL(sliced);
      const a = document.createElement("a");
      a.href = url;
      const channelSafe =
        draft.channelName.replace(/[^\w\-]+/g, "_").slice(0, 24) || "canal";
      const titleSafe = title.replace(/[^\w\-]+/g, "_").slice(0, 40) || "openclip";
      a.download = `${channelSafe}_${titleSafe}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus(`Descarga iniciada · watermark: ${draft.channelName}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Error al exportar");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      const text = buildShareAttributionText({
        title,
        channelName: draft.channelName,
        channelUrl: draft.channelUrl,
        watchUrl: draft.watchUrl,
      });
      await navigator.clipboard.writeText(text);
      setStatus(
        draft.watchUrl
          ? `Link + canal copiados (${draft.channelName})`
          : `Atribución del canal copiada (${draft.channelName})`,
      );
    } catch {
      setStatus("No se pudo copiar el link");
    }
  };

  const applyTrim = async () => {
    setBusy(true);
    setStatus("Aplicando recorte…");
    try {
      const sliced = await exportSlice(
        draft.objectUrl,
        startSec,
        endSec,
        watermark,
      );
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
      setStatus("Recorte aplicado (con watermark del canal)");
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

        <p className="openclip-note">
          Canal fuente: <strong>{draft.channelName}</strong>
          {draft.channelUrl ? (
            <>
              {" "}
              ·{" "}
              <a href={draft.channelUrl} target="_blank" rel="noreferrer">
                ver canal
              </a>
            </>
          ) : null}
        </p>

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
          Al copiar el link se incluye el canal. Al descargar, el video lleva
          watermark con la fuente. Así queda claro que el contenido es del
          creador de YouTube, no de quien clippea.
        </p>
      </div>
    </div>
  );
}
