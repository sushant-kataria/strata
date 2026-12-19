# Strata product plan

## The core question

**What would have happened if I had followed this strategy with my own starting balance?** A user should be able to answer that in under a minute, including what they risked, how they compared with a passive portfolio and which choices changed the outcome. The product uses virtual money exclusively.

## The first minute

1. Start with a dated example or reset to cash. Choose US stocks or spot crypto. Keep replay and connected accounts separate. Show the quote source, age and session beside the account.
2. Open a proposal. Show the action, reason, cost, change in allocation, contrary evidence and worst relevant past outcome. Make waiting an ordinary outcome.
3. Approve or skip. Record the reason, decision time, fill or cancellation, and mark the change on the performance history. In Autopilot, let the user pause before the next session.
4. Compare performance from the actual model start. Plot the passive benchmark over exactly the same interval. Allow export for independent checking.

## What the first release measures

The two example baskets start model decisions at the close of 30 September 2026. Running every decision through 18 December 2026 with the initial limits gives the following deterministic replay results. These are examples on selected instruments with incomplete cost modelling. They do not predict future performance.

| Account | Value at model start | Final value | Change during model decisions | Fills |
|---|---:|---:|---:|---:|
| US stocks | $121,446.67 | $114,680.66 | −5.57% | 53 |
| Crypto | $111,162.80 | $91,711.52 | −17.50% | 44 |

The balances before model start reflect an unchanged starter basket. The model lost money in both runs. Do not market the earlier gains as AI results. A separate cash-only test is available in the repository. Current tests check cash, long-only positions, next-open pricing, alignment and the effect of removing future rows from signal generation.

## Build sequence and release criteria

| Phase | Deliverable | Release criterion |
|---|---|---|
| 1 · Practice | Responsive dashboard, historical data, approval and automatic modes, reviewable activity and cash reset. The first release includes these flows. | Every fill reconciles. A stale feed blocks action. No code path routes a real order. |
| 2 · Market feeds | Validate the private IEX and public Kraken adapters under market hours and outages. Contract for display and model-use rights before offering live data to other users. Add exchange calendars, trading halts, split and dividend handling. | Reconcile each quote against its source and visibly pause on gaps. No cross-account writes or silent replay substitution. |
| 3 · Research | Obtain licensed point-in-time news, earnings, filings, consensus and research. Store publisher, author, release timestamp, revision, usage rights and evidence link. Deduplicate syndicated reports. | Every cited claim opens its source. A source published after a decision is excluded. Show the number of independently verified sources actually used. |
| 4 · Model validation | Compare momentum, value, quality, event and defensive strategies against cash, an untouched copy of the opening basket and SPY or Bitcoin. Lock parameters before rolling tests. Include delisted names, spreads, trading costs and liquidity. | Publish out-of-sample return, worst drawdown, turnover, exposure, excess return and uncertainty for winning and losing windows. No claim of an edge until independently reproduced. |
| 5 · Unattended mode | Add sign-in, a durable ledger, a server scheduler, idempotent orders, alert delivery and an emergency stop. Keep quote collection separate from trade execution. | Replaying a job or opening a second tab creates no duplicate trades. Expired decisions require a new review. An outage pauses the engine. |
| 6 · Personal beta | Test on real iOS Safari, Android and desktop. Add onboarding, a guided comparison, keyboard navigation, reduced motion and notification controls. Review legal scope, data rights and hosting costs before commercial distribution. | Pass accessibility checks, validate device recovery, and document costs and data coverage before expanding access. |

## Decision policy

Start with a 20% single-position cap, 4% purchase ceiling, 10% minimum cash after purchases and a 12% loss review threshold. These are configurable simulation defaults. A threshold triggers a review and cannot guarantee an exit price. Rank loss exits first, then concentration trims, deteriorating positions and additions. One action per session can leave other risks unresolved. Do not request real deposits. If simulated capital changes are introduced, require explicit consent and calculate cash-flow-adjusted returns.

The current model uses nearest neighbours and rules. A research-backed version should evaluate evidence by horizon, independence, coverage and historical calibration. Do not simulate votes by famous investors, count duplicate articles as independent experts or show a confidence percentage until calibrated. Language models should summarize attributable evidence. A deterministic risk service should reject invalid proposals even if the language model recommends them.

## Design and speed targets

Keep the primary screen focused on value, benchmark, one decision and exposure. Mobile uses a bottom navigation bar and thumb-accessible review sheets. Use motion to communicate a change of state and respect reduced-motion settings. Target p75 largest contentful paint below 2.5 seconds, interaction latency below 200 ms and layout shift below 0.1. Measure on midrange devices before claiming these targets. Track time to first reviewed trade, decision comprehension, stale-feed incidents and reconciliation failures instead of rewarding trading frequency.

## Operating boundaries

The first version uses device-local storage and requires a visible tab for automation. Quotes are polled, not tick-streamed. Connected decisions are limited to one per day and require a fresh session on day rollover. A real multi-user service will need a data licence, a hosting budget and independent legal review. No monetization or real-money integration is included.

- [Alpaca paper trading](https://docs.alpaca.markets/us/docs/paper-trading) and [IEX quotes](https://docs.alpaca.markets/us/reference/stocklatestquotes-1)
- [Kraken spot spreads](https://docs.kraken.com/api-reference/market-data/get-recent-spreads)
- [ChartExchange historical price example](https://chartexchange.com/symbol/nasdaq-nvda/historical/)
- [Vercel Hobby limits](https://vercel.com/docs/plans/hobby)
