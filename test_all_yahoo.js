const axios = require('axios');
const fs = require('fs');

const stocks = JSON.parse(fs.readFileSync('fno_stocks_master.json'));

const tickerMap = {
  'MCDOWELL-N': 'UNITDSPR.NS',
  'DALMIA': 'DALMIASUG.NS',
  'LALPATH': 'LALPATHLAB.NS',
  'NIFTY': '^NSEI',
  'BANKNIFTY': '^NSEBANK',
  'FINNIFTY': 'NIFTY_FIN_SERVICE.NS',
  'MIDCPNIFTY': 'NIFTY_MID_SELECT.NS',
  'L&T': 'LT.NS',
  'M&M': 'M%26M.NS',
  'BAJAJ-AUTO': 'BAJAJ-AUTO.NS',
  'TATAMOTORS': 'TATAMOTORS.NS',
  'LTIM': 'LTIM.NS',
  'ZOMATO': 'ZOMATO.NS'
};

async function fetchRealQuote(stock) {
  const symbol = stock.symbol;
  const ticker = tickerMap[symbol] || `${encodeURIComponent(symbol)}.NS`;
  
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=5d`;
    const res = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 4000
    });
    
    if (res.data && res.data.chart && res.data.chart.result && res.data.chart.result[0]) {
      const meta = res.data.chart.result[0].meta;
      const ltp = meta.regularMarketPrice;
      const prevClose = meta.chartPreviousClose || meta.previousClose;
      if (ltp && prevClose) {
        const changePct = parseFloat((((ltp - prevClose) / prevClose) * 100).toFixed(2));
        return { symbol, ltp, prevClose, changePct, source: 'Yahoo Live NSE', ok: true };
      }
    }
  } catch (e) {
    // Try query2 as secondary fallback
    try {
      const url2 = `https://query2.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=5d`;
      const res2 = await axios.get(url2, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        },
        timeout: 4000
      });
      if (res2.data && res2.data.chart && res2.data.chart.result && res2.data.chart.result[0]) {
        const meta = res2.data.chart.result[0].meta;
        const ltp = meta.regularMarketPrice;
        const prevClose = meta.chartPreviousClose || meta.previousClose;
        if (ltp && prevClose) {
          const changePct = parseFloat((((ltp - prevClose) / prevClose) * 100).toFixed(2));
          return { symbol, ltp, prevClose, changePct, source: 'Yahoo Live NSE (q2)', ok: true };
        }
      }
    } catch (e2) {
      // Return false to fallback
    }
  }
  return { symbol, ok: false };
}

async function testBatchAll() {
  console.log('Testing live fetch across all', stocks.length, 'stocks...');
  const batchSize = 15;
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < stocks.length; i += batchSize) {
    const chunk = stocks.slice(i, i + batchSize);
    const resList = await Promise.all(chunk.map(fetchRealQuote));
    resList.forEach(r => {
      if (r.ok) {
        successCount++;
      } else {
        failCount++;
        console.log('Failed:', r.symbol);
      }
    });
  }

  console.log(`Summary: ${successCount} Live NSE Quotes Fetched, ${failCount} Failed.`);
}

testBatchAll();
