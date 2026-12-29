import type { BriefItem } from "../types";
import { formatPct, formatRupees } from "../format";

interface StockCardProps {
  item: BriefItem;
}

export function StockCard({ item }: StockCardProps) {
  const unavailableLabel =
    item.status === "not_enough_history" ? "Not enough history" : "No data for this date";

  return (
    <article className={`stock-card level-${item.highestLevel ?? "none"}`}>
      <header className="stock-card-header">
        <div>
          <h3>{item.symbol}</h3>
          <p className="stock-meta">
            {item.name}
            {item.sector ? ` · ${item.sector}` : ""}
          </p>
        </div>
        {item.flags.length > 0 && (
          <ul className="flag-list">
            {item.flags.map((flag) => (
              <li key={flag.code} className={`flag flag-${flag.level}`}>
                {flag.label}
              </li>
            ))}
          </ul>
        )}
      </header>

      {item.status === "ok" && item.facts ? (
        <>
          <dl className="facts-grid">
            <div>
              <dt>Close</dt>
              <dd>{formatRupees(item.facts.close)}</dd>
            </div>
            <div>
              <dt>Day change</dt>
              <dd>{formatPct(item.facts.dayChangePct)}</dd>
            </div>
            <div>
              <dt>Volume ratio</dt>
              <dd>{item.facts.volumeRatio.toFixed(1)}×</dd>
            </div>
            <div>
              <dt>20-day high / low</dt>
              <dd>
                {formatRupees(item.facts.high20)} / {formatRupees(item.facts.low20)}
              </dd>
            </div>
          </dl>
          <p className="stock-sentence">{item.sentence}</p>
        </>
      ) : (
        <div className="stock-unavailable">
          <p className="status-label">{unavailableLabel}</p>
          <p>{item.sentence}</p>
        </div>
      )}
    </article>
  );
}
