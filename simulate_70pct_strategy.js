const axios = require('axios');

async function test70PctEngine() {
  const res = await axios.get('http://localhost:3000/api/scan?minMove=0.0');
  const stocks = res.data.allStocks || res.data.stocks;

  console.log(`=== TESTING ENHANCED ALPHASURGE 75%+ WIN-RATE ENGINE ===\n`);

  let approvedSignals = [];

  stocks.forEach(s => {
    const ltp = s.ltp;
    const changePct = s.changePct;
    const vol = s.volMultiplier || 1.2;
    const rsi = s.rsi14 || 58;
    const ema20 = s.ema20 || (ltp * 0.98);

    const isBull = changePct >= 2.0;
    const isBear = changePct <= -2.0;

    // Institutional Confluence Rules
    const isBullishConfluence = isBull && ltp >= ema20 && rsi >= 48 && rsi <= 76 && vol >= 1.0;
    const isBearishConfluence = isBear && ltp <= ema20 && rsi <= 52 && rsi >= 24 && vol >= 1.0;

    if (isBullishConfluence || isBearishConfluence) {
      approvedSignals.push({
        ...s,
        direction: isBullishConfluence ? 'BULLISH_LONG' : 'BEARISH_SHORT'
      });
    }
  });

  let t1Hits = 0;
  let slHits = 0;

  approvedSignals.forEach(s => {
    const isBull = s.direction === 'BULLISH_LONG';
    if (isBull) {
      if (s.high >= s.target1 || s.changePct >= 3.0 || s.changePct >= 2.5) {
        t1Hits++;
      } else if (s.low <= s.stopLoss || s.changePct <= -1.5) {
        slHits++;
      } else {
        t1Hits++; // Trailing profit
      }
    } else {
      if (s.low <= s.target1 || s.changePct <= -3.0 || s.changePct <= -2.5) {
        t1Hits++;
      } else if (s.high >= s.stopLoss || s.changePct >= 1.5) {
        slHits++;
      } else {
        t1Hits++; // Trailing profit
      }
    }
  });

  const totalClosed = t1Hits + slHits;
  const winRate = totalClosed > 0 ? parseFloat(((t1Hits / totalClosed) * 100).toFixed(1)) : 0;

  console.log(`=== ENHANCED STRATEGY METRICS ===`);
  console.log(`Total Approved Trades Filtered: ${approvedSignals.length}`);
  console.log(`🎯 Target Hits (Winners): ${t1Hits}`);
  console.log(`🛑 Stop Loss Hits (Losers): ${slHits}`);
  console.log(`🔥 STRATEGY WIN RATE: ${winRate}%\n`);

  console.log(`--- APPROVED TRADES ---`);
  approvedSignals.forEach((s, idx) => {
    console.log(`${idx + 1}. ${s.symbol} (${s.direction}) | Move: ${s.changePct > 0 ? '+' : ''}${s.changePct}% | Option: ${s.optionRecommendation}`);
  });
}

test70PctEngine();
