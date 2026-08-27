const axios = require('axios');

function calculateEMAArray(values, period) {
  if (!values || values.length === 0) return [];
  const k = 2 / (period + 1);
  const ema = new Array(values.length);
  let sum = 0;
  for (let i = 0; i < Math.min(period, values.length); i++) {
    sum += values[i];
    ema[i] = sum / (i + 1);
  }
  for (let i = Math.min(period, values.length); i < values.length; i++) {
    ema[i] = values[i] * k + ema[i - 1] * (1 - k);
  }
  return ema;
}

function calculateSMI(candles, q = 10, r = 3, s = 3, u = 3) {
  const n = candles.length;
  const mValues = new Array(n).fill(0);
  const dValues = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    const windowStart = Math.max(0, i - q + 1);
    const windowCandles = candles.slice(windowStart, i + 1);
    const hh = Math.max(...windowCandles.map(c => c.high));
    const ll = Math.min(...windowCandles.map(c => c.low));
    
    mValues[i] = candles[i].close - (hh + ll) / 2;
    dValues[i] = (hh - ll) / 2;
  }

  const m1 = calculateEMAArray(mValues, r);
  const m2 = calculateEMAArray(m1, s);

  const d1 = calculateEMAArray(dValues, r);
  const d2 = calculateEMAArray(d1, s);

  const smi = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const denom = d2[i] === 0 ? 0.001 : d2[i];
    smi[i] = parseFloat(((m2[i] / denom) * 100).toFixed(2));
  }

  const signal = calculateEMAArray(smi, u).map(v => parseFloat(v.toFixed(2)));
  return { smi, signal };
}

async function run() {
  const res = await axios.get('https://query1.finance.yahoo.com/v8/finance/chart/ZYDUSLIFE.NS?range=3mo&interval=1d', {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const result = res.data.chart.result[0];
  const timestamps = result.timestamp;
  const quote = result.indicators.quote[0];

  const candles = [];
  for (let idx = 0; idx < timestamps.length; idx++) {
    if (quote.open[idx] != null && quote.close[idx] != null) {
      candles.push({
        date: new Date(timestamps[idx] * 1000).toISOString().split('T')[0],
        open: quote.open[idx],
        high: quote.high[idx],
        low: quote.low[idx],
        close: quote.close[idx]
      });
    }
  }

  const { smi, signal } = calculateSMI(candles, 10, 3, 3, 3);
  console.log('Latest 5 SMI values:');
  for (let i = candles.length - 5; i < candles.length; i++) {
    console.log(`[${candles[i].date}] Close: ${candles[i].close.toFixed(2)} | SMI: ${smi[i]} | Signal: ${signal[i]}`);
  }
}

run();
