import {
  useEffect,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { formatTimecode } from "./trim";

type VideoPreviewProps = {
  src: string;
  startSec: number;
  endSec: number;
  videoRef: RefObject<HTMLVideoElement | null>;
};

export function VideoPreview({
  src,
  startSec,
  endSec,
  videoRef,
}: VideoPreviewProps) {
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(startSec);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTime = () => {
      const t = video.currentTime;
      setCurrent(t);
      if (!video.paused && t >= endSec - 0.05) {
        video.currentTime = startSec;
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    video.addEventListener("timeupdate", onTime);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    return () => {
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
    };
  }, [videoRef, startSec, endSec]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime < startSec || video.currentTime > endSec) {
      video.currentTime = startSec;
      setCurrent(startSec);
    }
  }, [startSec, endSec, videoRef]);

  async function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      if (video.currentTime < startSec || video.currentTime >= endSec) {
        video.currentTime = startSec;
      }
      try {
        await video.play();
      } catch {
        setPlaying(false);
      }
    } else {
      video.pause();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      void togglePlay();
    }
  }

  const clipped = Math.min(Math.max(current, startSec), endSec);

  return (
    <div className="openclip-preview">
      <div
        className="openclip-preview-frame"
        role="button"
        tabIndex={0}
        aria-label={playing ? "Pause preview" : "Play preview"}
        onClick={() => void togglePlay()}
        onKeyDown={onKeyDown}
      >
        <video
          ref={videoRef}
          className="openclip-preview-video"
          src={src}
          playsInline
          preload="auto"
        />
        <div className="openclip-preview-shade" aria-hidden="true" />
        <div
          className={`openclip-preview-play${playing ? " is-playing" : ""}`}
          aria-hidden="true"
        >
          {playing ? (
            <svg viewBox="0 0 24 24" width="26" height="26">
              <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
              <rect
                x="14"
                y="5"
                width="4"
                height="14"
                rx="1"
                fill="currentColor"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="26" height="26">
              <path d="M8 5v14l11-7z" fill="currentColor" />
            </svg>
          )}
        </div>
      </div>
      <div className="openclip-preview-meta">
        <span>{formatTimecode(clipped)}</span>
        <span className="openclip-preview-meta-sep" aria-hidden="true">
          /
        </span>
        <span>{formatTimecode(endSec - startSec)} selected</span>
      </div>
    </div>
  );
}
