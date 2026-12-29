import type { Brief, StockInfo } from "./types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3001").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body && typeof body.error === "string"
        ? body.error
        : `Request failed with status ${response.status}.`;
    throw new Error(message);
  }
  return body as T;
}

export const api = {
  getInstruments: () => request<StockInfo[]>("/instruments"),
  getWatchlist: () => request<StockInfo[]>("/watchlist"),
  addToWatchlist: (symbol: string) =>
    request<StockInfo>("/watchlist", {
      method: "POST",
      body: JSON.stringify({ symbol }),
    }),
  removeFromWatchlist: (symbol: string) =>
    request<void>(`/watchlist/${encodeURIComponent(symbol)}`, { method: "DELETE" }),
  getBrief: (date?: string) =>
    request<Brief>(date ? `/brief?date=${encodeURIComponent(date)}` : "/brief"),
};
