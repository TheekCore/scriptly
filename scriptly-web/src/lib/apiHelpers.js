/**
 * Resolves the Scriptly backend API base URL.
 * Supports local development from mobile devices on the same Wi-Fi LAN by dynamically
 * replacing localhost with the browser's current hostname.
 *
 * @returns {string}
 */
export function getBackendUrl() {
  const envUrl = import.meta.env.VITE_API_URL;
  let backendUrl = envUrl || "http://localhost:3000";

  if (
    typeof window !== "undefined" &&
    window.location.hostname &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1" &&
    (!envUrl || envUrl.includes("localhost"))
  ) {
    backendUrl = `${window.location.protocol}//${window.location.hostname}:3000`;
  }

  return backendUrl.replace(/\/+$/, "");
}
