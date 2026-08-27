const axios = require('axios');

async function getOfficialNSEData() {
  const client = axios.create({
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Connection': 'keep-alive'
    },
    timeout: 10000
  });

  try {
    // 1. Visit NSE India Homepage to capture Session Cookies
    const resHome = await client.get('https://www.nseindia.com');
    const cookies = resHome.headers['set-cookie']
      ? resHome.headers['set-cookie'].map(c => c.split(';')[0]).join('; ')
      : '';

    console.log('Session Cookies Acquired:', cookies ? 'YES' : 'NO');

    // 2. Query Official NSE F&O Live Equity Market API
    const resFO = await client.get('https://www.nseindia.com/api/equity-stockIndices?index=SECURITIES%20IN%20FO', {
      headers: {
        'Cookie': cookies,
        'Accept': 'application/json, text/plain, */*',
        'Referer': 'https://www.nseindia.com/market-data/live-equity-market?symbol=SECURITIES%20IN%20FO'
      }
    });

    if (resFO.data && resFO.data.data) {
      console.log(`Success! Fetched ${resFO.data.data.length} official F&O stocks from nseindia.com`);
      const sample = resFO.data.data.slice(0, 5).map(s => ({
        symbol: s.symbol,
        ltp: s.lastPrice,
        prevClose: s.previousClose,
        pChange: s.pChange,
        open: s.open,
        high: s.dayHigh,
        low: s.dayLow,
        volume: s.totalTradedVolume
      }));
      console.log('Sample Official NSE Data:', sample);
      return resFO.data.data;
    }
  } catch (err) {
    console.error('NSE Official Fetch Error:', err.message);
  }
  return null;
}

getOfficialNSEData();
