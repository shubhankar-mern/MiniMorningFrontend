import { useEffect, useState } from "react";
import { api } from "../api";
import type { StockInfo } from "../types";

export function WatchlistPage() {
  const [instruments, setInstruments] = useState<StockInfo[]>([]);
  const [watchlist, setWatchlist] = useState<StockInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [busySymbol, setBusySymbol] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getInstruments(), api.getWatchlist()])
      .then(([allInstruments, watched]) => {
        setInstruments(allInstruments);
        setWatchlist(watched);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const watchedSymbols = new Set(watchlist.map((stock) => stock.symbol));

  const addStock = (symbol: string) => {
    setBusySymbol(symbol);
    setError(null);
    api
      .addToWatchlist(symbol)
      .then(() => api.getWatchlist())
      .then(setWatchlist)
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusySymbol(null));
  };

  const removeStock = (symbol: string) => {
    setBusySymbol(symbol);
    setError(null);
    api
      .removeFromWatchlist(symbol)
      .then(() => api.getWatchlist())
      .then(setWatchlist)
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusySymbol(null));
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Watchlist</h2>
          <p className="page-subtitle">Pick the stocks that appear in your brief.</p>
        </div>
      </div>

      {error && (
        <div className="error-box">
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <p className="status-message">Loading stocks…</p>
      ) : (
        <>
          <h3 className="section-title">In your watchlist ({watchlist.length})</h3>
          {watchlist.length === 0 ? (
            <p className="hint-text">Nothing here yet. Add stocks from the list below.</p>
          ) : (
            <ul className="stock-list">
              {watchlist.map((stock) => (
                <li key={stock.symbol} className="stock-row">
                  <div>
                    <span className="stock-symbol">{stock.symbol}</span>
                    <span className="stock-meta">
                      {stock.name}
                      {stock.sector ? ` · ${stock.sector}` : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={busySymbol === stock.symbol}
                    onClick={() => removeStock(stock.symbol)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          <h3 className="section-title">Available stocks</h3>
          <ul className="stock-list">
            {instruments.map((stock) => {
              const isWatched = watchedSymbols.has(stock.symbol);
              return (
                <li key={stock.symbol} className="stock-row">
                  <div>
                    <span className="stock-symbol">{stock.symbol}</span>
                    <span className="stock-meta">
                      {stock.name}
                      {stock.sector ? ` · ${stock.sector}` : ""}
                    </span>
                  </div>
                  {isWatched ? (
                    <span className="watched-tag">In watchlist</span>
                  ) : (
                    <button
                      type="button"
                      className="primary-button"
                      disabled={busySymbol === stock.symbol}
                      onClick={() => addStock(stock.symbol)}
                    >
                      Add
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
