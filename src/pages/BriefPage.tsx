import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { formatLongDate } from "../format";
import { StockCard } from "../components/StockCard";
import type { Brief } from "../types";

interface BriefPageProps {
  onOpenWatchlist: () => void;
}

export function BriefPage({ onOpenWatchlist }: BriefPageProps) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [dateInput, setDateInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBrief = useCallback((date?: string) => {
    setLoading(true);
    setError(null);
    api
      .getBrief(date)
      .then((data) => {
        setBrief(data);
        setDateInput(data.date);
      })
      .catch((err: Error) => {
        setBrief(null);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .getBrief()
      .then((data) => {
        if (cancelled) return;
        setBrief(data);
        setDateInput(data.date);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDateChange = (value: string) => {
    setDateInput(value);
    if (value) loadBrief(value);
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Morning brief</h2>
          {brief && <p className="data-date">Data as of {formatLongDate(brief.date)}</p>}
        </div>
        <label className="date-picker">
          <span>View date</span>
          <input
            type="date"
            value={dateInput}
            onChange={(event) => handleDateChange(event.target.value)}
          />
        </label>
      </div>

      {loading && <p className="status-message">Loading brief…</p>}

      {!loading && error && (
        <div className="error-box">
          <p>{error}</p>
          <button type="button" className="secondary-button" onClick={() => loadBrief()}>
            Show latest date
          </button>
        </div>
      )}

      {!loading && !error && brief && brief.items.length === 0 && (
        <div className="empty-state">
          <p>No stocks in your watchlist yet. Add a few to see their brief.</p>
          <button type="button" className="primary-button" onClick={onOpenWatchlist}>
            Go to watchlist
          </button>
        </div>
      )}

      {!loading && !error && brief && brief.items.length > 0 && (
        <div className="card-list">
          {brief.items.map((item) => (
            <StockCard key={item.symbol} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}
