/**
 * Theme manager for Marzeta dynamic theme plugins.
 * Manages active theme stylesheets and persistence in localStorage.
 */

const THEME_STORAGE_KEY = "marzeta_active_theme";
const THEME_LINK_ID = "marzeta-plugin-theme";

export const getActiveTheme = (): string => {
  return localStorage.getItem(THEME_STORAGE_KEY) || "default";
};

export const applyTheme = (themeId: string | null) => {
  const target = themeId && themeId !== "default" ? themeId : "default";

  let linkEl = document.getElementById(THEME_LINK_ID) as HTMLLinkElement | null;

  if (target === "default") {
    if (linkEl) {
      linkEl.remove();
    }
    localStorage.setItem(THEME_STORAGE_KEY, "default");
    window.dispatchEvent(new CustomEvent("marzeta-theme-changed", { detail: { theme: "default" } }));
    return;
  }

  if (!linkEl) {
    linkEl = document.createElement("link");
    linkEl.id = THEME_LINK_ID;
    linkEl.rel = "stylesheet";
    linkEl.type = "text/css";
    document.head.appendChild(linkEl);
  }

  const rawBase = (import.meta as any).env?.VITE_BASE_API || "/api/";
  const apiBase = typeof rawBase === "string" && rawBase.startsWith("http")
    ? rawBase.replace(/\/api\/?$/, "")
    : "";
  linkEl.href = `${apiBase}/api/plugins/${target}/theme.css`;
  localStorage.setItem(THEME_STORAGE_KEY, target);
  window.dispatchEvent(new CustomEvent("marzeta-theme-changed", { detail: { theme: target } }));
};

export const initTheme = () => {
  const saved = getActiveTheme();
  if (saved && saved !== "default") {
    applyTheme(saved);
  }
};
