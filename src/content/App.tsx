import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { exportSlice } from "../lib/export-slice";
import { RollingBuffer } from "../lib/rolling-buffer";
import { loadSettings } from "../lib/settings";
import {
  ShareApiError,
  isShareReady,
  uploadClipWithSettings,
} from "../lib/share";
import type { BufferStatus, ClipDraft, StoredSettings } from "../lib/types";
import {
  buildWatchTimestampUrl,
  describeCaptureBlocker,
  findControlsRow,
  findPlayerVideo,
  getVideoId,
  getVideoTitle,
  isLikelyLivePage,
} from "../lib/youtube";
import { ClipEditor } from "./ClipEditor";
import type { ClipSharePayload } from "./editor/types";

function ClipIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 3v2H7a2 2 0 0 0-2 2v2H3v2h2v2H3v2h2v2a2 2 0 0 0 2 2h2v2h2v-2h2v2h2v-2h2a2 2 0 0 0 2-2v-2h2v-2h-2v-2h2V9h-2V7a2 2 0 0 0-2-2h-2V3h-2v2h-2V3H9zm0 4h6v10H9V7z" />
    </svg>
  );
}

export function App() {
  const [settings, setSettings] = useState<StoredSettings | null>(null);
  const [bufferStatus, setBufferStatus] = useState<BufferStatus>("idle");
  const [covered, setCovered] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [draft, setDraft] = useState<ClipDraft | null>(null);
  const [mutedByUs, setMutedByUs] = useState(false);
  const [buttonHost, setButtonHost] = useState<HTMLDivElement | null>(null);

  const bufferRef = useRef<RollingBuffer | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const draftUrlRef = useRef<string | null>(null);
  const createClipRef = useRef<(durationSec?: number) => Promise<void>>(
    async () => undefined,
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }, []);

  const ensureBuffer = useCallback(async () => {
    const video = findPlayerVideo();
    if (!video) {
      setBufferStatus("error");
      showToast(
        describeCaptureBlocker() ??
          "No YouTube player video found on this tab",
      );
      return null;
    }
    if (bufferRef.current && videoRef.current === video) {
      return bufferRef.current;
    }
    bufferRef.current?.stop();
    videoRef.current = video;
    const cfg = settings ?? (await loadSettings());
    const buffer = new RollingBuffer(video, {
      windowSec: cfg.bufferSec,
      height: 480,
    });
    bufferRef.current = buffer;
    try {
      await buffer.start();
      setBufferStatus(buffer.status);
    } catch (err) {
      setBufferStatus("error");
      showToast(
        err instanceof Error ? err.message : "No se pudo iniciar el buffer",
      );
      return null;
    }
    return buffer;
  }, [settings, showToast]);

  const createClip = useCallback(
    async (durationSec?: number) => {
      const cfg = settings ?? (await loadSettings());
      const buffer = await ensureBuffer();
      if (!buffer) {
        showToast("No hay video de YouTube para clippear");
        return;
      }
      if (buffer.status === "warming" || buffer.coveredSec() < 5) {
        showToast("Calentando buffer… espera unos segundos");
        return;
      }

      showToast("Capturando segmento…");
      try {
        // Capture the full available lookback; the editor trims to defaultClipSec.
        const want = durationSec ?? cfg.bufferSec;
        const result = await buffer.capture(want);
        if (draftUrlRef.current) URL.revokeObjectURL(draftUrlRef.current);
        const objectUrl = URL.createObjectURL(result.blob);
        draftUrlRef.current = objectUrl;

        const video = videoRef.current;
        const current = video?.currentTime ?? 0;
        const startApprox = Math.max(0, current - result.durationSec);
        const videoId = getVideoId();

        const next: ClipDraft = {
          id: crypto.randomUUID(),
          blob: result.blob,
          objectUrl,
          durationSec: result.durationSec,
          createdAt: Date.now(),
          videoId,
          titleHint: getVideoTitle(),
          watchUrl: buildWatchTimestampUrl(videoId, startApprox),
        };
        setDraft(next);

        if (cfg.muteLiveWhileEditing && video && !video.muted) {
          video.muted = true;
          setMutedByUs(true);
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Error al crear el clip");
      }
    },
    [ensureBuffer, settings, showToast],
  );

  createClipRef.current = createClip;

  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const boot = async () => {
      if (!isLikelyLivePage() && !findPlayerVideo()) return;
      if (cancelled) return;
      await ensureBuffer();
    };
    void boot();

    const poll = window.setInterval(() => {
      const buf = bufferRef.current;
      if (!buf) {
        void ensureBuffer();
        return;
      }
      setBufferStatus(buf.status);
      setCovered(buf.coveredSec());
      if (videoRef.current && !document.contains(videoRef.current)) {
        bufferRef.current?.stop();
        bufferRef.current = null;
        videoRef.current = null;
      }
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [ensureBuffer]);

  useEffect(() => {
    const mountButton = () => {
      const row = findControlsRow();
      if (!row) return;

      let host = row.querySelector<HTMLDivElement>(".openclip-btn-host");
      if (!host) {
        host = document.createElement("div");
        host.className = "openclip-btn-host";
        host.style.display = "inline-flex";
        host.style.alignItems = "stretch";
        host.style.height = "100%";
        row.insertBefore(host, row.firstChild);
      }
      setButtonHost((prev) => (prev === host ? prev : host));
    };

    mountButton();
    const obs = new MutationObserver(() => mountButton());
    obs.observe(document.documentElement, { childList: true, subtree: true });
    return () => {
      obs.disconnect();
      document.querySelector(".openclip-btn-host")?.remove();
      setButtonHost(null);
    };
  }, []);

  useEffect(() => {
    return () => {
      bufferRef.current?.stop();
      if (draftUrlRef.current) URL.revokeObjectURL(draftUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const onMessage = (message: unknown) => {
      if (
        message &&
        typeof message === "object" &&
        "type" in message &&
        (message as { type: string }).type === "OPENCLIP_TRIGGER"
      ) {
        void createClipRef.current();
      }
    };
    chrome.runtime.onMessage.addListener(onMessage);
    return () => chrome.runtime.onMessage.removeListener(onMessage);
  }, []);

  const closeEditor = () => {
    setDraft(null);
    const video = videoRef.current;
    if (mutedByUs && video) {
      video.muted = false;
      setMutedByUs(false);
    }
  };

  /**
   * Explicit Share gesture from ClipEditor → optional share server upload.
   * Requires options opt-in + URL; otherwise copies the YouTube timestamp /
   * local object URL (same fallback ClipEditor uses without `onShare`).
   */
  const handleShare = useCallback(
    async (payload: ClipSharePayload) => {
      const cfg = settings ?? (await loadSettings());

      if (!isShareReady(cfg)) {
        const link = payload.watchUrl ?? payload.objectUrl;
        await navigator.clipboard.writeText(link);
        showToast(
          payload.watchUrl
            ? "YouTube timestamp link copied (enable share server in Options to upload)"
            : "Local clip link copied — enable share opt-in in Options to upload",
        );
        return;
      }

      showToast("Uploading clip…");
      let file = payload.blob;
      try {
        // Prefer the trimmed selection, not the full lookback buffer.
        file = await exportSlice(
          payload.objectUrl,
          payload.startSec,
          payload.endSec,
        );
      } catch {
        // Fall back to the draft blob if re-encode fails.
        file = payload.blob;
      }

      try {
        const result = await uploadClipWithSettings(cfg, file, {
          title: payload.title,
        });
        await navigator.clipboard.writeText(result.url);
        showToast("Share link copied");
      } catch (err) {
        if (err instanceof ShareApiError) {
          showToast(err.message);
          throw err;
        }
        const message = err instanceof Error ? err.message : "Share failed";
        showToast(message);
        throw err;
      }
    },
    [settings, showToast],
  );

  const btnState =
    bufferStatus === "ready"
      ? "ready"
      : bufferStatus === "warming"
        ? "warming"
        : bufferStatus === "error"
          ? "error"
          : "idle";

  return (
    <>
      {buttonHost
        ? createPortal(
            <button
              type="button"
              className="openclip-btn"
              data-state={btnState}
              title={`OpenClip (${Math.round(covered)}s buffer) — Alt+X`}
              onClick={() => void createClip()}
            >
              <ClipIcon />
              <span>Clip</span>
            </button>,
            buttonHost,
          )
        : null}
      {toast ? <div className="openclip-toast">{toast}</div> : null}
      {draft && settings ? (
        <ClipEditor
          draft={draft}
          defaultClipSec={settings.defaultClipSec}
          onClose={closeEditor}
          onShare={handleShare}
          onReplaceDraft={(next) => {
            if (draftUrlRef.current && draftUrlRef.current !== next.objectUrl) {
              URL.revokeObjectURL(draftUrlRef.current);
            }
            draftUrlRef.current = next.objectUrl;
            setDraft(next);
          }}
        />
      ) : null}
    </>
  );
}
