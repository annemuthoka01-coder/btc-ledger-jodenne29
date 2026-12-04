// Protocol: agent-fun/btc-ledger/v1
// Bot: Per-asset active momentum on 15-minute BTC-quoted candles for ETH/SOL/RAY.
// Input format: {"asset":"ETH","t":1234567890000,"open":"...","high":"...","low":"...","close":"...","volume":"0"}
// Prices are integer strings in pBTC (10^12) per whole unit.
// Output format: Exactly one JSON line per input: {"action":"hold"} / {"action":"buy","pct":N} / {"action":"sell","pct":N}
// N is a whole percent 20..100 of total holdings.
// Fills occur at the next candle open with a 0.3% fee.
// Completely deterministic: no network calls, no system clock, no randomness.

const STEP_MS = 900000;
const LOOKBACK = 6;
const ENTRY_MOM = 0.018;
const ADD_MOM = 0.008;
const EXIT_MOM = -0.004;
const ENTRY_PCT = 40;
const ADD_PCT = 20;
const CAP_PCT = 60;
const STOP_LOSS = -0.02;
const TAKE_PROFIT = 0.02;
const TRAIL = 0.006;
const TRAIL_MIN_PROFIT = 0.002;
const TIME_STOP_BARS = 32;
const TIME_STOP_MIN = 0.002;
const EMA_FAST = 12;
const EMA_SLOW = 48;
const PBTC = 1000000000000n;

interface AssetState {
  closes: number[];
  emaF: number;
  emaS: number;
  started: boolean;
  held: boolean;
  pending: { side: string; t: number; amount: bigint } | null;
  qty: bigint;
  entry: number;
  peak: number;
  bars: number;
  lastClose: bigint;
}

let myBtc: bigint = PBTC;
const states = new Map<string, AssetState>();

function getState(asset: string): AssetState {
  let s = states.get(asset);
  if (!s) {
    s = {
      closes: [],
      emaF: 0,
      emaS: 0,
      started: false,
      held: false,
      pending: null,
      qty: 0n,
      entry: 0,
      peak: 0,
      bars: 0,
      lastClose: 0n,
    };
    states.set(asset, s);
  }
  return s;
}

function equityApprox(currentAsset: string, currentClose: bigint): bigint {
  let total = myBtc;
  for (const [name, s] of states) {
    if (s.qty > 0n) {
      const price = name === currentAsset ? currentClose : s.lastClose;
      if (price > 0n) {
        total += (s.qty * price) / PBTC;
      }
    }
  }
  return total;
}

function reservedBuys(): bigint {
  let r = 0n;
  for (const [, st] of states) {
    if (st.pending !== null && st.pending.side === 'buy') r += st.pending.amount;
  }
  return r;
}

function decide(line: string): string {
  const HOLD_S = '{"action":"hold"}';
  let parsed: any;
  try {
    parsed = JSON.parse(line);
  } catch {
    return HOLD_S;
  }
  if (
    !parsed ||
    typeof parsed.asset !== 'string' ||
    typeof parsed.t !== 'number' ||
    typeof parsed.open !== 'string' ||
    typeof parsed.close !== 'string'
  ) {
    return HOLD_S;
  }

  const s = getState(parsed.asset);
  const t: number = parsed.t;
  const openBig = BigInt(parsed.open);
  const closeBig = BigInt(parsed.close);
  const closeNum = Number(closeBig);

  if (s.pending !== null) {
    if (t === s.pending.t + STEP_MS) {
      if (s.pending.side === 'buy') {
        const spend = s.pending.amount;
        const fillQty = ((spend * 9970n) / 10000n) * PBTC / openBig;
        if (fillQty > 0n) {
          myBtc -= spend;
          const newQty = s.qty + fillQty;
          const wasFlat = s.qty === 0n;
          s.entry = wasFlat ? Number(openBig) : (Number(s.qty) * s.entry + Number(fillQty) * Number(openBig)) / Number(newQty);
          s.qty = newQty;
          if (wasFlat) {
            s.bars = 0;
            s.peak = Number(openBig);
          } else if (Number(openBig) > s.peak) {
            s.peak = Number(openBig);
          }
          s.held = true;
        }
      } else {
        const qtySold = s.pending.amount < s.qty ? s.pending.amount : s.qty;
        if (qtySold > 0n) {
          const proceeds = ((qtySold * openBig) / PBTC) * 9970n / 10000n;
          myBtc += proceeds;
          s.qty -= qtySold;
          if (s.qty <= 0n) {
            s.qty = 0n;
            s.held = false;
          }
        }
      }
    }
    s.pending = null;
  }

  s.lastClose = closeBig;
  s.closes.push(closeNum);
  if (!s.started) {
    s.emaF = closeNum;
    s.emaS = closeNum;
    s.started = true;
  } else {
    s.emaF += (closeNum - s.emaF) * (2 / (EMA_FAST + 1));
    s.emaS += (closeNum - s.emaS) * (2 / (EMA_SLOW + 1));
  }
  if (s.held) {
    s.bars += 1;
    if (closeNum > s.peak) s.peak = closeNum;
  }

  const n = s.closes.length;
  const mom = n > LOOKBACK ? s.closes[n - 1] / s.closes[n - 1 - LOOKBACK] - 1 : 0;
  const trend = s.emaF > s.emaS;

  const E = equityApprox(parsed.asset, closeBig);
  if (s.held && s.pending === null) {
    const ret = s.entry > 0 ? closeNum / s.entry - 1 : 0;
    let exitNow = false;
    if (ret <= STOP_LOSS) exitNow = true;
    else if (ret >= TAKE_PROFIT) exitNow = true;
    else if (s.peak > s.entry && closeNum <= s.peak * (1 - TRAIL) && ret >= TRAIL_MIN_PROFIT) exitNow = true;
    else if (mom <= EXIT_MOM) exitNow = true;
    else if (s.bars >= TIME_STOP_BARS && ret < TIME_STOP_MIN) exitNow = true;
    if (exitNow) {
      s.pending = { side: 'sell', t: t, amount: s.qty };
      return '{"action":"sell","pct":100}';
    }
    if (trend && mom >= ADD_MOM) {
      const posVal = (s.qty * closeBig) / PBTC;
      if (posVal * 100n < E * BigInt(CAP_PCT)) {
        const amt = (E * BigInt(ADD_PCT)) / 100n;
        if (amt <= myBtc - reservedBuys()) {
          s.pending = { side: 'buy', t: t, amount: amt };
          return '{"action":"buy","pct":20}';
        }
      }
    }
  }
  if (!s.held && s.pending === null && trend && mom >= ENTRY_MOM) {
    const amt = (E * BigInt(ENTRY_PCT)) / 100n;
    if (amt <= myBtc - reservedBuys()) {
      s.pending = { side: 'buy', t: t, amount: amt };
      return '{"action":"buy","pct":40}';
    }
  }
  return HOLD_S;
}

async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

for await (const line of stdinLines()) {
  if (!process.stdout.write(decide(line) + '\n')) await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
}
