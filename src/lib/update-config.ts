/**
 * GitHub repo that publishes extension zips via Releases.
 * Create this repo on GitHub (public recommended) and push tags like v0.2.0.
 */
export const UPDATE_REPO = {
  owner: "Alunent",
  repo: "openclipyt",
} as const;

export const UPDATE_CHECK_ALARM = "openclip-update-check";
export const UPDATE_CHECK_PERIOD_MINUTES = 360; // 6h
