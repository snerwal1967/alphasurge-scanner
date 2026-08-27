const axios = require('axios');

async function testGFinance(sym) {
  try {
    const res = await axios.get(`https://www.google.com/finance/quote/${sym}:NSE`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 5000
    });
    const html = res.data;
    const priceMatch = html.match(/data-last-price="([0-9.,]+)"/);
    const prevCloseMatch = html.match(/data-previous-close="([0-9.,]+)"/);
    if (priceMatch) {
      const ltp = parseFloat(priceMatch[1].replace(/,/g, ''));
      const prevClose = prevCloseMatch ? parseFloat(prevCloseMatch[1].replace(/,/g, '')) : ltp;
      const pct = parseFloat((((ltp - prevClose) / prevClose) * 100).toFixed(2));
      console.log(`G-FINANCE SUCCESS [${sym}]: LTP = ₹${ltp}, PrevClose = ₹${prevClose}, % Move = ${pct >= 0 ? '+' : ''}${pct}%`);
      return { sym, ltp, prevClose, pct, ok: true };
    } else {
      console.log(`G-FINANCE NO MATCH [${sym}]`);
      return { sym, ok: false };
    }
  } catch (e) {
    console.log(`G-FINANCE FAIL [${sym}]: ${e.message}`);
    return { sym, ok: false };
  }
}

async function run() {
  console.log('Testing Google Finance Live Feed for NSE stocks...');
  const testSymbols = ['TATAMOTORS', 'LTIM', 'ZOMATO', 'TITAN', 'RELIANCE', 'HDFCBANK', 'NTPC', 'POLYCAB'];
  await Promise.all(testSymbols.map(testGFinance));
}

run();
