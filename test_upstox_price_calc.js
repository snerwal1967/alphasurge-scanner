const axios = require('axios');
const fs = require('fs');
const path = require('path');

const fnoStocksMaster = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'fno_stocks_master.json'), 'utf8')
);

async function testUpstoxPriceCalc() {
  const token = 'eyJ0eXAiOiJKV1QiLCJrZXlfaWQiOiJza192MS4wIiwiYWxnIjoiSFMyNTYifQ.eyJzdWIiOiIxMTgwMzkiLCJqdGkiOiI2YTdlODk0YTJkN2UxZDI1M2E5NDg2NjMiLCJpc011bHRpQ2xpZW50IjpmYWxzZSwiaXNQbHVzUGxhbiI6dHJ1ZSwiaWF0IjoxNzg2Njc3NTc4LCJpc3MiOiJ1ZGFwaS1nYXRld2F5LXNlcnZpY2UiLCJleHAiOjE3ODY3NDQ4MDB9.hnZmDGc_7TeBKbC-OdyoKPKtOyMRY5yFN9tAPPhua_0';

  const chunkSize = 40;
  let gainersCount = 0;
  let losersCount = 0;

  for (let i = 0; i < fnoStocksMaster.length; i += chunkSize) {
    const chunk = fnoStocksMaster.slice(i, i + chunkSize);
    const keys = chunk.map(s => s.instrumentKey).join(',');

    try {
      const res = await axios.get('https://api.upstox.com/v2/market-quote/quotes', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        },
        params: { instrument_key: keys }
      });

      const qData = res.data.data || {};

      chunk.forEach(s => {
        const altKey1 = s.instrumentKey.replace('|', ':');
        const altKey2 = `NSE_EQ:${s.symbol}`;
        const altKey3 = `NSE_FO:${s.symbol}`;

        const q = qData[s.instrumentKey] || qData[altKey1] || qData[altKey2] || qData[altKey3] ||
                  Object.values(qData).find(v => v.symbol === s.symbol);

        if (q && q.last_price > 0) {
          const ltp = q.last_price;
          const netChange = q.net_change !== undefined ? q.net_change : 0;
          const prevClose = netChange !== 0 ? (ltp - netChange) : (q.ohlc ? q.ohlc.close : ltp);
          const changePct = prevClose > 0 ? parseFloat(((netChange / prevClose) * 100).toFixed(2)) : 0;

          if (changePct >= 2.0) gainersCount++;
          if (changePct <= -2.0) losersCount++;
        }
      });
    } catch (e) {}
  }

  console.log(`Upstox Live Quotes Calc Result -> Gainers (>= +2%): ${gainersCount} | Losers (<= -2%): ${losersCount}`);
}

testUpstoxPriceCalc();
