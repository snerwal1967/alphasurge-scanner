const axios = require('axios');

async function parseGFinance(sym) {
  try {
    const res = await axios.get(`https://www.google.com/finance/quote/${sym}:NSE`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 6000
    });
    const html = res.data;
    
    // Google Finance embeds [<price>, <change>, <pct_change>] or class "YMlKec fxANb" for price
    // Or in data attributes / script tags
    const priceRegex = /<div class="YMlKec fxANb"[^>]*>₹?([0-9,]+(?:\.[0-9]+)?)<\/div>/;
    const priceMatch = html.match(priceRegex);

    // Percentage move regex: <div class="jwAAb P22vbb"...>+2.85%</div>
    const pctRegex = /aria-label="[A-Za-z0-9 ]*by ([0-9.]+)%"/i;
    const pctMatch = html.match(pctRegex);

    // Prev close label: Previous close
    const prevCloseRegex = /<div class="P6afve">Previous close<\/div>\s*<div class="P6afve">₹?([0-9,]+(?:\.[0-9]+)?)<\/div>/i;
    const prevCloseMatch = html.match(prevCloseRegex);

    let ltp = 0;
    let changePct = 0;
    let prevClose = 0;

    if (priceMatch) {
      ltp = parseFloat(priceMatch[1].replace(/,/g, ''));
    }

    if (pctMatch) {
      changePct = parseFloat(pctMatch[1]);
      // Check direction (down/up)
      if (html.includes(`aria-label="Decrease by ${pctMatch[1]}%"`)) {
        changePct = -changePct;
      }
    }

    if (prevCloseMatch) {
      prevClose = parseFloat(prevCloseMatch[1].replace(/,/g, ''));
    } else if (ltp && changePct) {
      prevClose = parseFloat((ltp / (1 + changePct / 100)).toFixed(2));
    }

    console.log(`PARSED [${sym}]: LTP = ₹${ltp}, Change = ${changePct >= 0 ? '+' : ''}${changePct}%, PrevClose = ₹${prevClose}`);
    return { sym, ltp, changePct, prevClose, ok: true };
  } catch (e) {
    console.error(`ERROR [${sym}]:`, e.message);
    return { sym, ok: false };
  }
}

async function main() {
  const symbols = ['TITAN', 'RELIANCE', 'NTPC', 'POLYCAB', 'LICHSGFIN', 'TORNTPOWER', 'TATAMOTORS', 'INFY'];
  for (const s of symbols) {
    await parseGFinance(s);
  }
}

main();
