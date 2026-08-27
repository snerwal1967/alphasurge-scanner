const axios = require('axios');

const growwSymbolMap = {
  'L&T': 'LT',
  'M&M': 'M_M',
  'BAJAJ-AUTO': 'BAJAJ_AUTO',
  'MCDOWELL-N': 'UNITDSPR'
};

const yahooTfMap = {
  '5m': { i: '5m', r: '5d' },
  '15m': { i: '15m', r: '5d' },
  '1h': { i: '60m', r: '1mo' },
  '1d': { i: '1d', r: '3mo' },
  '1w': { i: '1wk', r: '6mo' },
  '1m': { i: '1mo', r: '2y' },
  '3m': { i: '3mo', r: '5y' }
};

async function testFetch(symbol, timeframe = '1d') {
  const config = yahooTfMap[timeframe] || yahooTfMap['1d'];
  const cleanSym = growwSymbolMap[symbol] || symbol;
  const ticker = cleanSym.endsWith('.NS') ? cleanSym : `${cleanSym.replace('&', '_')}.NS`;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=${config.r}&interval=${config.i}`;

  console.log('Requesting URL:', url);
  try {
    const res = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json'
      },
      timeout: 4500
    });

    console.log('Res data keys:', Object.keys(res.data));
    const result = res.data.chart.result[0];
    const timestamps = result.timestamp || [];
    const quote = (result.indicators && result.indicators.quote && result.indicators.quote[0]) || {};
    
    console.log('Timestamps count:', timestamps.length);
    console.log('Quote open count:', quote.open ? quote.open.length : 0);
  } catch (err) {
    console.error('Fetch error:', err.message);
  }
}

testFetch('ZYDUSLIFE', '1d');
