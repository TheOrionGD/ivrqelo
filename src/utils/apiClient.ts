const rawBase = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

/**
 * Resolves HTTP/SSE API endpoints.
 * - When VITE_API_BASE_URL is unset (local dev or unified full-stack Render deploy),
 *   returns relative `/api/...` paths routed to the same origin.
 * - When VITE_API_BASE_URL is set (frontend hosted separately from Render backend),
 *   prefixes requests with the configured backend origin.
 */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return rawBase ? `${rawBase}${normalizedPath}` : normalizedPath;
}

/**
 * Resolves WebSocket endpoints (/ws/live-interview, /ws/live-translate)
 * for both same-origin and split Render backend deployments.
 */
export function wsUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (rawBase) {
    if (rawBase.startsWith("https://")) {
      return `wss://${rawBase.slice("https://".length)}${normalizedPath}`;
    }
    if (rawBase.startsWith("http://")) {
      return `ws://${rawBase.slice("http://".length)}${normalizedPath}`;
    }
  }
  const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${wsProto}//${window.location.host}${normalizedPath}`;
}
