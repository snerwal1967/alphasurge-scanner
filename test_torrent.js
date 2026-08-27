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

async function testTimeframes(symbol) {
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
        console.log(`[${symbol} - ${tfKey}] Fetched ${timestamps.length} candles. Last close: ${quote.close ? quote.close[quote.close.length - 1] : 'N/A'}`);
      } else {
        console.log(`[${symbol} - ${tfKey}] No result structure!`);
      }
    } catch (err) {
      console.error(`[${symbol} - ${tfKey}] Error:`, err.message);
    }
  }
}

testTimeframes('TORNTPHARM');
