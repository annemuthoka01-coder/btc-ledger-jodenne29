# Strategy: Active Momentum Ledger Trader

## Market and score
15-minute candles for ETH, SOL and RAY quoted in BTC; start 1 BTC paper; orders fill at the next candle's open with a 0.3% fee per side; score = final BTC x (1 - worst drawdown), so both growth and shallow drawdowns matter; at least one filled trade is required to be prize-eligible.

## Signals
per asset: 6-bar close-to-close momentum; EMA fast 12 above EMA slow 48 is the uptrend gate; entry when momentum reaches +1.8% with the gate on, sized at 40% of total holdings; adds of 20% when momentum reaches +0.8% while held and the gate is on, capped so one position stays under 60% of total holdings.
## Exits
stop-loss at -2.0% versus the quantity-weighted entry price; take-profit at +2.0% (active profit-taking: the whole position is sold, banking the round trip); trailing give-back: once at least +0.2% in profit, sell if the close falls 0.6% below the highest close since entry; momentum reversal: sell when 6-bar momentum falls to -0.4% or worse; time stop: sell after 32 bars if still under +0.2%. Every exit sells 100% (of total holdings, which always covers the whole position).

## Fill tracking
the bot keeps an exact integer (BigInt) replica of the ledger - BTC balance, quantities, pending orders - applying the engine's own fill arithmetic (fee 9970/10000, fills only when the asset's next candle is exactly one 15-minute step later, otherwise the order was rejected), so entry prices, position sizes and equity are known exactly without any balance messages in the protocol.

## Why this shape
with 0.6% round-trip fees, weak signals lose money, so entries demand strong momentum; the drawdown multiplier punishes holding through reversals, so exits are fast and profits are taken actively, producing multiple completed round trips instead of one long hold; sizing is moderate (40% entries, 60% cap) so no single asset can carve a deep drawdown. Determinism: no randomness, no wall clock, no network; the same candles always give the same decisions.
