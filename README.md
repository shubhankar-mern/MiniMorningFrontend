# Mini Morning Brief

A small full-stack app that turns end-of-day sample market data into a short, fact-only brief for the stocks you follow.

- Add/remove stocks from a watchlist.
- For a date (default: latest in the data), the app calculates simple facts per stock and raises flags when written rules are met.
- The brief reports numbers and flags only. It never says buy, sell or hold, gives targets, or predicts prices.

## Project structure

```
backend/             Express + TypeScript API + database scripts
  src/brief/         pure brief engine (facts, flags, ordering, sentence)
  src/brief/engine.test.ts  unit tests for the brief engine
  src/services/      database queries per feature
  src/routes/        HTTP routes: /instruments, /watchlist, /brief
  src/db.ts          PostgreSQL pool
  scripts/           CSV import job + SQL migrations (Knex, PostgreSQL)
    db-setup.ts      ensures the DB exists, runs migrations, then imports the CSV
    db-import.ts     imports the CSV only
    importCsv.ts     idempotent CSV import with row validation and skip logging
    validateRow.ts   row validation rules
    migrations/      stock_prices and watchlist tables
    data/            sample CSV
frontend/            React + TypeScript (Vite) web app
  src/pages/         BriefPage, WatchlistPage
  src/components/    StockCard
  src/api.ts         API client
```

## Prerequisites

- Node.js 20+
- PostgreSQL running locally

## Environment files

Each package reads its own `.env` (create them locally; they are not shared):

`backend/.env` (used by the API and the database scripts)

```
PORT=3001
PGHOST=127.0.0.1
PGPORT=5432
PGUSER=postgres
PGPASSWORD=your_postgres_password
PGDATABASE=mini_morning_brief
```

`frontend/.env`

```
VITE_API_URL=http://localhost:3001
```

## Setup and run

### 1. Import the data

From the `backend` folder:

```
npm install
npm run db:setup
```

`npm run db:setup` creates the database if it does not exist, runs the migrations that create the tables, and imports `scripts/data/mini_morning_brief_sample_data.csv`. It is safe to run more than once: existing rows are left untouched and no duplicates are created. Skipped rows are logged with the line number and reason.

To re-import into an existing database without touching the schema, run `npm run db:import`.

Unit tests for the brief engine:

```
npm test
```

### 2. Start the API

```
cd backend
npm run dev
```

Runs on `http://localhost:3001` (configurable via `PORT` in `.env`).

### 3. Start the web app

```
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/instruments` | List available stocks (`symbol`, `name`, `sector`). |
| GET | `/watchlist` | List stocks in the watchlist. |
| POST | `/watchlist` | Add a stock. Body: `{ "symbol": "ALPHAENG" }`. Returns 201, 400 (bad body), 404 (unknown symbol), 409 (already in watchlist). |
| DELETE | `/watchlist/:symbol` | Remove a stock. Returns 204, or 404 if not in the watchlist. |
| GET | `/brief?date=YYYY-MM-DD` | Brief for the watchlist on that date. `date` is optional and defaults to the latest date in the data. Returns 400 for an invalid date, 404 when no data exists for the date. |

Example:

```
curl http://localhost:3001/brief
```

```json
{
  "date": "2026-12-17",
  "items": [
    {
      "symbol": "DELTAPOWER",
      "name": "Delta Power Ltd",
      "sector": "Power",
      "status": "ok",
      "tradingDays": 61,
      "facts": {
        "close": 337.43,
        "previousClose": 360.51,
        "dayChangePct": -6.402041552245426,
        "volume": 6820000,
        "averageVolume20": 2229669.1,
        "volumeRatio": 3.0587498387092507,
        "high20": 360.51,
        "low20": 333.4
      },
      "flags": [
        { "code": "large_move", "label": "Large move", "level": "critical" },
        { "code": "volume_spike", "label": "Volume spike", "level": "caution" }
      ],
      "highestLevel": "critical",
      "sentence": "DELTAPOWER closed at ₹337.43, down 6.40%, on 3.1 times its 20-day average volume."
    }
  ]
}
```

## Brief rules

For a stock on the brief date, using the 20 trading days **before** that date (not counting the brief date):

| Fact | Calculation |
| --- | --- |
| Close | Closing price on the brief date |
| Day change % | (close − previous trading day's close) ÷ previous close × 100 |
| Volume ratio | volume on the brief date ÷ average volume of the previous 20 days |
| 20-day high / low | highest / lowest close in the previous 20 days |

| Flag | Level | Rule |
| --- | --- | --- |
| Large move | Critical | day change is 5% or more, up or down |
| Notable move | Caution | day change is 2% or more but below 5%, up or down |
| Volume spike | Caution | volume ratio is 2.0 or more |
| New 20-day high | Info | close is above the 20-day high |
| New 20-day low | Info | close is below the 20-day low |

- A stock can have more than one flag. Flag rules use unrounded values; numbers are rounded only for display.
- A stock with fewer than 21 trading days of data up to the brief date (the brief date itself + 20 previous days) shows "Not enough history" and no flags.
- Cards are ordered by highest flag level (Critical → Caution → Info → none), then by the size of the day change, largest first. Stocks without enough history or without data for the date come last.
- The sentence is built from a fixed template using only the calculated facts, e.g. `ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.`
- The engine lives in `backend/src/brief/engine.ts` and is pure (it takes rows and returns the brief); the service layer only handles database queries.

## Handling bad rows

The CSV has 445 rows; 441 valid rows are imported and 4 are skipped. Every skipped row is logged with its line number and reason.

| Row (line) | Problem | Decision |
| --- | --- | --- |
| `CORALBANK 2026-13-01` | Impossible calendar date | Skip: it cannot belong to any real trading day. |
| `BHARATCHEM 2026-12-11` (line 145) | Missing volume | Skip: volume is needed for the volume ratio. A valid row for the same stock and date exists in the file (line 144), so no real data is lost. |
| `EVERGREENFMCG 2026-12-04` (line 395) | Close is −5 and high (2,090) is below low (2,110) | Skip: negative prices and inconsistent OHLC values are impossible. A valid row for the same stock and date exists in the file. |
| `ALPHAENG 2026-11-04` (line 153) | Exact duplicate of line 7 | Keep the first valid row, skip the duplicate. |

Approach:

1. Validate every row (date, symbol/name, positive prices, non-negative integer volume, `high >= low`, high/low contain open and close). Invalid rows are skipped and logged.
2. Rows are de-duplicated on `(symbol, date)` within the file, keeping the first valid row.
3. The table has a primary key on `(symbol, date)` and the import uses `INSERT ... ON CONFLICT (symbol, date) DO NOTHING`, so running the import again inserts nothing new and reports how many rows were already present.

Trade-off: skipping a whole row when one field is bad is stricter than partially importing it. For this data it is safe because the bad rows are superseded by valid rows for the same stock and date; it also keeps every stored row complete and usable by the brief rules.

## Key design decisions

- **Migrations own the schema.** `backend/scripts/migrations` creates both `stock_prices` (primary key on `(symbol, date)`, check constraints on prices and volume) and `watchlist`. The import is a separate script, not part of a migration, so it can be re-run independently (`npm run db:import`).
- **Brief engine is pure and separate from the API.** `buildBrief` takes stock info, price rows and a date, and returns the sorted items. All numbers and flags come from code; nothing is hardcoded.
- **PostgreSQL `date` is kept as a `YYYY-MM-DD` string** in the API (via a pg type parser) to avoid timezone shifts.
- **Watchlist is a single user's list** stored in the `watchlist` table; symbols are validated against `stock_prices` on insert.
- **"Not enough history" is decided per stock** using the count of trading days the stock has up to the brief date, not calendar days.
- **A stock with no row on the brief date** is shown as "No data for this date" rather than silently dropped (e.g. HORIZONAUTO on an earlier date).

