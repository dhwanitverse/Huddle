import axios from "axios";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  headers: { "X-Huddle-Request": "1" },
  timeout: 30000,
});
export const errorText = (e) =>
  e.response?.data?.error || "Connection interrupted. Please try again.";
export const imageSrc = (url) =>
  url?.startsWith("/") && api.defaults.baseURL.startsWith("http")
    ? new URL(url, api.defaults.baseURL).href
    : url;
export function ago(date) {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(date)) / 60000));
  return mins < 1
    ? "Just now"
    : mins < 60
      ? mins + "m ago"
      : mins < 1440
        ? Math.floor(mins / 60) + "h ago"
        : new Date(date).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          });
}
