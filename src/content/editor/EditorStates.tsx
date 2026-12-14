type StateCopy = {
  title?: string;
  detail?: string;
};

export function EmptyState({
  title = "No capture yet",
  detail = "Wait a few seconds for the rolling buffer to fill, then hit Clip.",
}: StateCopy) {
  return (
    <div className="openclip-state" role="status">
      <div className="openclip-state-glyph" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="36" height="36">
          <rect
            x="6"
            y="10"
            width="36"
            height="28"
            rx="6"
            fill="currentColor"
            opacity="0.2"
          />
          <path
            d="M18 18h12v4H18zm0 8h8v4h-8z"
            fill="currentColor"
            opacity="0.55"
          />
        </svg>
      </div>
      <h3 className="openclip-state-title">{title}</h3>
      <p className="openclip-state-detail">{detail}</p>
    </div>
  );
}

export function LoadingState({
  title = "Preparing clip…",
  detail = "Assembling the last moments from the live buffer.",
}: StateCopy) {
  return (
    <div
      className="openclip-state openclip-state-loading"
      role="status"
      aria-live="polite"
    >
      <div className="openclip-spinner" aria-hidden="true" />
      <h3 className="openclip-state-title">{title}</h3>
      <p className="openclip-state-detail">{detail}</p>
    </div>
  );
}

export function ErrorState({
  title = "Couldn’t capture",
  detail = "Check tab permissions or try again once the live is playing.",
  message,
}: StateCopy & { message?: string }) {
  return (
    <div className="openclip-state openclip-state-error" role="alert">
      <div
        className="openclip-state-glyph openclip-state-glyph-danger"
        aria-hidden="true"
      >
        !
      </div>
      <h3 className="openclip-state-title">{title}</h3>
      <p className="openclip-state-detail">{message || detail}</p>
    </div>
  );
}
