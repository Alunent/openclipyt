import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
  manifest_version: 3,
  name: "OpenClip",
  description:
    "Clips de YouTube Live al estilo Twitch: un clic captura el momento, recortas y compartes.",
  version: "0.2.1",
  action: {
    default_popup: "src/popup/index.html",
    default_title: "OpenClip",
    default_icon: {
      "16": "public/icons/icon-16.png",
      "48": "public/icons/icon-48.png",
      "128": "public/icons/icon-128.png",
    },
  },
  icons: {
    "16": "public/icons/icon-16.png",
    "48": "public/icons/icon-48.png",
    "128": "public/icons/icon-128.png",
  },
  background: {
    service_worker: "src/background/index.ts",
    type: "module",
  },
  options_ui: {
    page: "src/options/index.html",
    open_in_tab: true,
  },
  permissions: ["storage", "alarms", "notifications"],
  host_permissions: [
    "https://www.youtube.com/*",
    "https://youtube.com/*",
    "https://api.github.com/*",
    "https://github.com/*",
  ],
  content_scripts: [
    {
      matches: ["https://www.youtube.com/*", "https://youtube.com/*"],
      js: ["src/content/main.tsx"],
      run_at: "document_idle",
    },
  ],
  commands: {
    "create-clip": {
      suggested_key: {
        default: "Alt+X",
        mac: "Alt+X",
      },
      description: "Crear clip OpenClip",
    },
  },
  web_accessible_resources: [
    {
      resources: ["public/icons/*"],
      matches: ["https://www.youtube.com/*", "https://youtube.com/*"],
    },
  ],
});
