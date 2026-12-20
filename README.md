# Strata

A personal paper-trading lab for US equities and spot crypto. Strata keeps four local portfolios apart by market and feed. Simulations never submit exchange orders, request wallet access or accept deposits.

## [Crypto Autopilot 3.1, 3.0 and 2.0](https://strata-alpha-rosy.vercel.app/autopilot.html)

Three independent shared virtual portfolios each start at $100,000. Select AI 3.1 (default), AI 3.0 or AI 2.0. The earlier account keeps its original holdings, decisions and cash. The public dashboard shows only the simulator. Owner controls require the Strata access code. Pausing freezes trading and marks. Resuming waits for the next due scan. No account has a brokerage, wallet or order connection.

AI 2.0 checks [CoinLore](https://www.coinlore.com/cryptocurrency-data-api) ranks 1–100 every 10 minutes. It rejects incomplete or stale snapshots. A second page can supply a mark for coins that drop out of the top 100. If the mark is unavailable, the last price stays visible and new buys stop. The strategy ranks momentum, relative strength and volume. After six hourly training batches and 200 valid examples it adds a 25-neighbour estimate of one-hour returns. It retains up to 48 batches. No profitability claim or external research consensus is implied.

### AI 3.0

Every five minutes, screen the [CoinLore top 100](https://www.coinlore.com/methodology) by turnover, capped momentum, relative performance against BTC, volume and anti-chasing filters. Require a complete snapshot. Read [Kraken USD candles](https://docs.kraken.com/api-reference/market-data/get-ohlc-data) for up to six finalists. Use only completed 15-minute bars and reject missing histories or a price mismatch over 1.5%. Check EMA, MACD, RSI, ATR, Bollinger distance and pullback or breakout confirmation. For the model calculations see [signals.js](lib/signals.js). The initial ranking uses momentum as studied in [Liu, Tsyvinski and Wu](https://www.nber.org/papers/w25882). The rules and thresholds here are experimental and have no published validation.

Ridge regression and a nearest-neighbor mean estimate the next hour. Walk forward over at most 96 hourly forecasts, using only labels known at each decision. At least three cost-qualified forecasts must have positive average net results. The forecast check is separate from the chart trigger and uses current finalists. It cannot estimate full portfolio results or remove selection bias. See [defensive.js](lib/defensive.js) for the BTC and market breadth filters, position sizing and exits. The [Alternative.me Bitcoin Fear & Greed Index](https://alternative.me/crypto/fear-and-greed-index/) can only reduce sizing. Missing, stale or extreme readings halve the budget. 3.0 began on the existing 10-minute timer. The later 5-minute release added sentiment and changed validation from historical chart setups to fixed hourly forecasts. Performance spans both revisions.

The chart starts at the first common valuation, before that scan's trades. It re-marks both books at each valid 3.0 snapshot, including between 2.0 decisions. Returns include simulated 0.25% per side. The Bitcoin baseline is a price return. No points are inserted for paused or missing valuations. Older points are thinned while preserving the start. The separate account summaries show lifetime results.

### Experimental AI 3.1

The [adaptive model](lib/regimes.js) switches between ridge regression for pullbacks, boosted decision stumps for volume breakouts, kernel regression for range recoveries and cash in a downtrend. Up to six liquid finalists per five-minute scan receive 15-minute Kraken OHLCV checks. [Risk controls](lib/adaptive.js) require a four-hour forecast above both trading costs plus a 0.15% margin at the candle and the current CoinLore mark. They reject low-precision and mismatched prices. Model budgets start at 25% of standard risk. A nonpositive average over the most recent 24 measured signals (minimum eight) suspends entries by that model. Qualifying signals are still observed when market or portfolio rules block purchases. Freezing the account stops measurement. Forward checks measure a fixed horizon and can differ from the actual ledger.

The new comparison starts at the first valid joint valuation for all three portfolios. The existing comparison remains available on 3.0 and 2.0. The [frozen review](https://strata-alpha-rosy.vercel.app/autopilot.html?version=2&view=review) records the first twelve fills and a short, retrospective [signal test](scripts/replay-signals.js). Both groups lost on average. No predictive edge has been established. The chart includes a forming candle and simulated fills at cost-adjusted prices, so markers can fall outside Kraken bars. Future fills record one- and four-hour outcomes at the first available CoinLore snapshot within 12 minutes after each horizon. These are hypothetical returns using the same costs, independent of actual exits.

### Operations

- The production Supabase Cron job checks once per minute. One job sends an authenticated POST to Vercel when any book is due (five or ten minutes), with transport retries at minutes two and four if the scan has not been recorded. A failed price check leaves the ledger unchanged and waits for the next window. Missing intervals are not backfilled.
- The dedicated Supabase database stores the three accounts, model data, last 160 fills and up to 1,008 chart points. Row-level security requires the private server token. Each PATCH is conditional on a revision to avoid duplicate updates. A single transaction replaces the state and dashboard snapshot. The legacy state remains at the top level. state.parallel.data and dashboard.packed are gzip-compressed base64 JSON. Deploy code supporting both before enabling the 5-minute scheduler. Rolling back to an older writer would discard the parallel data.
- The Vercel server uses STRATA_DB_URL, STRATA_DB_PUBLIC_KEY, STRATA_DB_TOKEN, STRATA_JOB_TOKEN and STRATA_ACCESS_CODE. Keep them out of client code. The scheduler token is also in Vault. The database policy stores only the digest of the database token. Rotate both sides together. Never run two independent production schedulers.
- Inspect the last successful scan on the Overview, compare the row revision with the scheduler response, and check Supabase Cron and HTTP logs if delayed. Free services have availability and quota limits. No automatic paid upgrades are configured by this app.

## Local practice accounts

Open the dashboard, choose a market, then use **Review trade** to inspect and approve a proposed action. **Skip** advances a replay without trading. To run automatically, set **Assisted → Autopilot** and press play. Change risk limits in Strategy. Use the account picker to reset a portfolio to cash and choose a replay start date. History exports are available in Activity.

## Data and model

The historical demo uses selected daily opens and closes from [ChartExchange](https://chartexchange.com/). Per-symbol links and dates are available under Data & methodology. SPY is a price proxy for the S&P 500. BTC is the crypto comparison. Series are aligned to shared dates. No dividends, taxes, order depth, latency model or automatic split reconciliation. Historical samples and a hand-picked universe can produce misleading results. Check data rights before redistribution or commercial use.

The nearest-neighbour model compares four price features with past cases whose five-session returns are already known. The UI shows the count of positive outcomes, not a probability. Hard exposure and loss rules outrank pattern matches. The return on the opening example basket is separate from performance since the first model decision. Replay fills use the next opening price plus adverse slippage. Connected mode uses the bid or ask, with one decision per day while the page is visible. Balances are device-local and editable, unsuitable for an audited track record. No expert research feed or assurance of returns.

## Running locally

Use Node 22 or later. Run `node --test` for deterministic simulations, or use `npx vercel dev` to serve the static client and the market API route. No frontend build or runtime packages are needed. No environment values are required for replay or public Kraken data.

For personal US quotes configure APCA_API_KEY_ID, APCA_API_SECRET_KEY and STRATA_ACCESS_CODE as private Vercel environment variables, then redeploy. Only use Alpaca paper credentials. Send the access code only to your own private deployment. Never place broker credentials in the browser or commit local settings. A personal IEX feed is not a consolidated quote feed. Obtain appropriate data permissions and access controls before wider release.

See [the product plan](PLAN.md) for the validation and rollout roadmap.

### Live prices and decision history

- Open Trades for the live Kraken USD chart. Select a symbol or follow a fill from the ledger. Buy and Sell badges are positioned by stored fill time and simulated price. They include the 0.25% cost adjustment and can sit away from Kraken because the simulator uses CoinLore. Chart intervals include the current unfinished bar for display only. Trade evaluation uses completed bars.
- A browser subscribes to Kraken's public trade stream for the selected pair. If the stream is unavailable, the chart requests cached public price bars every 20 seconds. The backend paper strategy still runs on its scheduled snapshots, with dashboard refreshes every minute. Unsupported pairs can still display fill records. The chart does not submit orders.
- Under AI 3.0, the scanner sorts finalists by four checks passed and then by net forecast. It lists portfolio-wide blocks separately. The 24H view retains one best observable candidate per scan from the review release onward, grouped by coin. The 2.0 dashboard explains scheduled exits and shows the effective price thresholds.
