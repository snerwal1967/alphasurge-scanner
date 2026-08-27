const axios = require('axios');

async function testGrowwCandles(symbol) {
  // Test daily
  try {
    const res = await axios.get(`https://groww.in/v1/api/stocks_data/v1/candlesticks/exchange/NSE/segment/CASH/${symbol}/daily?stepInMin=1440`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 5000
    });
    console.log(`[Groww ${symbol} Daily] Candles count:`, res.data.candles ? res.data.candles.length : 0);
    if (res.data.candles && res.data.candles.length > 0) {
      console.log('Last candle:', res.data.candles[res.data.candles.length - 1]);
    }
  } catch (err) {
    console.error(`[Groww ${symbol} Daily] Error:`, err.message);
  }

  // Test 5m
  try {
    const res = await axios.get(`https://groww.in/v1/api/stocks_data/v1/candlesticks/exchange/NSE/segment/CASH/${symbol}/latest?stepInMin=5`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 5000
    });
    console.log(`[Groww ${symbol} 5m] Candles count:`, res.data.candles ? res.data.candles.length : 0);
    if (res.data.candles && res.data.candles.length > 0) {
      console.log('Last 5m candle:', res.data.candles[res.data.candles.length - 1]);
    }
  } catch (err) {
    console.error(`[Groww ${symbol} 5m] Error:`, err.message);
  }
}

testGrowwCandles('TORNTPHARM');
