const axios = require('axios');

const yahooTfMap = {
  '5m': { i: '5m', r: '5d' },
  '15m': { i: '15m', r: '5d' },
  '1h': { i: '60m', r: '1mo' },
  '1d': { i: '1d', r: '3mo' },
  '1w': { i: '1wk', r: '6mo' },
  '1m': { i: '1mo', r: '2y' },
  '3m': { i: '3mo', r: '5y' }
};

async function testFetchClean(symbol, ltp = 2117.50) {
  for (const tfKey of Object.keys(yahooTfMap)) {
    const config = yahooTfMap[tfKey];
    const ticker = `${symbol}.NS`;
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=${config.r}&interval=${config.i}`;

    try {
      const res = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'application/json'
        },
        timeout: 4500
      });

      if (res.data && res.data.chart && res.data.chart.result && res.data.chart.result[0]) {
        const result = res.data.chart.result[0];
        const timestamps = result.timestamp || [];
        const quote = (result.indicators && result.indicators.quote && result.indicators.quote[0]) || {};
        
        const validCandles = [];
        for (let idx = 0; idx < timestamps.length; idx++) {
          if (quote.open && quote.open[idx] != null && quote.close && quote.close[idx] != null && quote.high && quote.high[idx] != null && quote.low && quote.low[idx] != null) {
            validCandles.push({
              time: timestamps[idx],
              open: quote.open[idx],
              high: quote.high[idx],
              low: quote.low[idx],
              close: quote.close[idx],
              volume: quote.volume ? quote.volume[idx] || 0 : 0
            });
          }
        }

        if (validCandles.length > 0) {
          const lastRawClose = validCandles[validCandles.length - 1].close;
          const scale = ltp ? (ltp / lastRawClose) : 1;
          
          const scaledCandles = validCandles.map(c => ({
            date: new Date(c.time * 1000).toLocaleString('en-IN'),
            open: parseFloat((c.open * scale).toFixed(2)),
            high: parseFloat((c.high * scale).toFixed(2)),
            low: parseFloat((c.low * scale).toFixed(2)),
            close: parseFloat((c.close * scale).toFixed(2)),
            volume: c.volume
          }));

          console.log(`✅ [${symbol} - ${tfKey}] Valid candles: ${scaledCandles.length} | Scale: ${scale.toFixed(4)} | Last 2 close:`, scaledCandles.slice(-2).map(c => `${c.date}: ${c.close}`));
        } else {
          console.log(`⚠️ [${symbol} - ${tfKey}] 0 valid candles after null filtering!`);
        }
      }
    } catch (err) {
      console.error(`❌ [${symbol} - ${tfKey}] Error:`, err.message);
    }
  }
}

testFetchClean('TORNTPHARM', 2117.50);
