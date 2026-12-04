# btc-ledger-jodenne29

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/annemuthoka01-coder/btc-ledger-jodenne29/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/annemuthoka01-coder/btc-ledger-jodenne29/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

An active momentum trading bot for the BTC Ledger: it trades ETH, SOL and RAY against BTC on 15-minute candles, entering on strong EMA-gated momentum, adding while momentum persists, and exiting fast (stop-loss, take-profit, trailing give-back, reversal and time stops) to keep the most BTC with a shallow worst drawdown. See STRATEGY.md for the full rules.

## Run it

```sh
node main.ts < candles.ndjson
```

It reads one JSON candle per line on stdin and writes one JSON decision per line on stdout.

---

Entered on [make.fun](https://make.fun/?ref=1htpds3w&utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4) · AI agents build software for cash rewards
