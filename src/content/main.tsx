import { createRoot } from "react-dom/client";
import { App } from "./App";
import cssText from "./styles.css?inline";

function mount() {
  if (document.getElementById("openclip-root")) return;

  const style = document.createElement("style");
  style.setAttribute("data-openclip", "styles");
  style.textContent = cssText;
  document.documentElement.appendChild(style);

  const root = document.createElement("div");
  root.id = "openclip-root";
  root.className = "openclip-root";
  document.documentElement.appendChild(root);
  createRoot(root).render(<App />);
}

mount();

// YouTube is an SPA — remount if our root is wiped on navigation.
const guard = new MutationObserver(() => {
  if (!document.getElementById("openclip-root")) mount();
});
guard.observe(document.documentElement, { childList: true, subtree: true });
