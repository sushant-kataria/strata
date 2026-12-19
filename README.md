# Strata

A personal paper-trading lab for US equities and spot crypto. Strata keeps four local portfolios apart by market and feed. Simulations never submit exchange orders, request wallet access or accept deposits.

## [Crypto Autopilot 2.0](https://strata-alpha-rosy.vercel.app/autopilot.html)

One shared $100,000 virtual portfolio runs independently of the local practice accounts. The public dashboard shows only the simulator. Owner controls require the Strata access code. Pausing freezes trading and marks. Resuming waits for the next due scan. This account has no brokerage, wallet or order connection.

The server checks [CoinLore](https://www.coinlore.com/cryptocurrency-data-api) ranks 1–100 every 10 minutes. It rejects incomplete or stale snapshots. A second page can supply a mark for coins that drop out of the top 100. If the mark is unavailable, the last price stays visible and new buys stop. The strategy ranks momentum, relative strength and volume. After six hourly training batches and 200 valid examples it adds a 25-neighbour estimate of one-hour returns. It retains up to 48 batches. No profitability claim or external research consensus is implied.

### Operations

- The production Supabase Cron job checks every two minutes. It sends an authenticated POST to the Vercel function at the start of each ten-minute window, with transport retries at minutes two and four if the scan has not been recorded. A failed price check leaves the ledger unchanged and waits for the next window. Missing intervals are not backfilled.
- The dedicated Supabase database stores the account, model data, last 160 fills and up to 1,008 chart points. Row-level security requires the private server token. Each PATCH is conditional on a revision to avoid duplicate updates. A single transaction replaces the state and dashboard snapshot.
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
