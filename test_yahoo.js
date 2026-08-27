const axios = require('axios');

async function testFetch(symbol, tfKey) {
  const tfMap = {
    '5m': { i: '5m', r: '5d' },
    '15m': { i: '15m', r: '5d' },
    '1h': { i: '60m', r: '1mo' },
    '1d': { i: '1d', r: '3mo' },
    '1w': { i: '1wk', r: '6mo' },
    '1m': { i: '1mo', r: '2y' },
    '3m': { i: '3mo', r: '5y' }
  };

  const config = tfMap[tfKey] || tfMap['1d'];
  const ticker = symbol.endsWith('.NS') ? symbol : `${symbol.replace('&', '_')}.NS`;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=${config.r}&interval=${config.i}`;

  try {
    const res = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      timeout: 5000
    });

    const result = res.data.chart.result[0];
    const timestamps = result.timestamp || [];
    const quote = result.indicators.quote[0] || {};
    
    const candles = [];
    for (let idx = 0; idx < timestamps.length; idx++) {
      if (quote.open[idx] != null && quote.close[idx] != null) {
        let dateStr = new Date(timestamps[idx] * 1000).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
        if (tfKey === '5m' || tfKey === '15m') {
          dateStr = new Date(timestamps[idx] * 1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        }
        candles.push({
          date: dateStr,
          open: parseFloat(quote.open[idx].toFixed(2)),
          high: parseFloat(quote.high[idx].toFixed(2)),
          low: parseFloat(quote.low[idx].toFixed(2)),
          close: parseFloat(quote.close[idx].toFixed(2)),
          volume: quote.volume[idx] || 0
        });
      }
    }
    console.log(`✅ [${symbol} - ${tfKey}] Fetched ${candles.length} real candles!`);
    console.log('Last 2 candles:', candles.slice(-2));
  } catch (err) {
    console.error(`❌ [${symbol} - ${tfKey}] Error:`, err.message);
  }
}

testFetch('ZYDUSLIFE', '1d');
