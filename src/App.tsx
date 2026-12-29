import { useState } from "react";
import "./App.css";
import { BriefPage } from "./pages/BriefPage";
import { WatchlistPage } from "./pages/WatchlistPage";

type Page = "brief" | "watchlist";

function App() {
  const [page, setPage] = useState<Page>("brief");

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Mini Morning Brief</h1>
          <p className="app-tagline">Fact-only snapshot of your watchlist</p>
        </div>
        <nav className="app-nav">
          <button
            type="button"
            className={`nav-button${page === "brief" ? " active" : ""}`}
            onClick={() => setPage("brief")}
          >
            Brief
          </button>
          <button
            type="button"
            className={`nav-button${page === "watchlist" ? " active" : ""}`}
            onClick={() => setPage("watchlist")}
          >
            Watchlist
          </button>
        </nav>
      </header>

      <main className="app-main">
        {page === "brief" ? (
          <BriefPage onOpenWatchlist={() => setPage("watchlist")} />
        ) : (
          <WatchlistPage />
        )}
      </main>
    </div>
  );
}

export default App;
