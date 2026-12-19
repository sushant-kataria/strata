# Strata

A personal paper-trading lab for US equities and spot crypto. Strata keeps four local portfolios apart by market and feed. Simulations never submit exchange orders, request wallet access or accept deposits.

## Getting started

Open the dashboard, choose a market, then use **Review trade** to inspect and approve a proposed action. **Skip** advances a replay without trading. To run automatically, set **Assisted → Autopilot** and press play. Change risk limits in Strategy. Use the account picker to reset a portfolio to cash and choose a replay start date. History exports are available in Activity.

## Data and model

The historical demo uses selected daily opens and closes from [ChartExchange](https://chartexchange.com/). Per-symbol links and dates are available under Data & methodology. SPY is a price proxy for the S&P 500. BTC is the crypto comparison. Series are aligned to shared dates. No dividends, taxes, order depth, latency model or automatic split reconciliation. Historical samples and a hand-picked universe can produce misleading results. Check data rights before redistribution or commercial use.

The nearest-neighbour model compares four price features with past cases whose five-session returns are already known. The UI shows the count of positive outcomes, not a probability. Hard exposure and loss rules outrank pattern matches. The return on the opening example basket is separate from performance since the first model decision. Replay fills use the next opening price plus adverse slippage. Connected mode uses the bid or ask, with one decision per day while the page is visible. Balances are device-local and editable, unsuitable for an audited track record. No expert research feed or assurance of returns.

## Running locally

Use Node 22 or later. Run `node --test` for deterministic simulations, or use `npx vercel dev` to serve the static client and the market API route. No frontend build or runtime packages are needed. No environment values are required for replay or public Kraken data.

For personal US quotes configure APCA_API_KEY_ID, APCA_API_SECRET_KEY and STRATA_ACCESS_CODE as private Vercel environment variables, then redeploy. Only use Alpaca paper credentials. Send the access code only to your own private deployment. Never place broker credentials in the browser or commit local settings. A personal IEX feed is not a consolidated quote feed. Obtain appropriate data permissions and access controls before wider release.

See [the product plan](PLAN.md) for the validation and rollout roadmap.
