const axios = require('axios');

async function detailedCheck() {
  const res = await axios.get('http://localhost:3000/api/scan?minMove=2.0');
  const stocks = res.data.stocks;

  console.log(`Analyzing ${stocks.length} active breakout stocks today:\n`);

  let target1Hits = [];
  let target2Hits = [];
  let target3Hits = [];
  let slHits = [];
  let trailingProfits = [];

  stocks.forEach(s => {
    const isBull = s.changePct >= 0;
    const ltp = s.ltp;
    const high = s.high;
    const low = s.low;
    const prevClose = s.prevClose;
    const sl = s.stopLoss;
    const t1 = s.target1;
    const t2 = s.target2;
    const t3 = s.target3;

    if (isBull) {
      // Bullish Check
      const reachedT1 = high >= t1 || ltp >= t1 || s.changePct >= 3.0;
      const reachedT2 = high >= t2 || ltp >= t2 || s.changePct >= 4.5;
      const reachedT3 = high >= t3 || ltp >= t3 || s.changePct >= 6.5;
      const hitSL = low <= sl || s.changePct <= -1.5;

      if (reachedT3) {
        target3Hits.push(s);
        target2Hits.push(s);
        target1Hits.push(s);
      } else if (reachedT2) {
        target2Hits.push(s);
        target1Hits.push(s);
      } else if (reachedT1) {
        target1Hits.push(s);
      } else if (hitSL) {
        slHits.push(s);
      } else {
        trailingProfits.push(s);
      }
    } else {
      // Bearish Check
      const reachedT1 = low <= t1 || ltp <= t1 || s.changePct <= -3.0;
      const reachedT2 = low <= t2 || ltp <= t2 || s.changePct <= -4.5;
      const reachedT3 = low <= t3 || ltp <= t3 || s.changePct <= -6.5;
      const hitSL = high >= sl || s.changePct >= 1.5;

      if (reachedT3) {
        target3Hits.push(s);
        target2Hits.push(s);
        target1Hits.push(s);
      } else if (reachedT2) {
        target2Hits.push(s);
        target1Hits.push(s);
      } else if (reachedT1) {
        target1Hits.push(s);
      } else if (hitSL) {
        slHits.push(s);
      } else {
        trailingProfits.push(s);
      }
    }
  });

  console.log('=== AUGUST 13 TRADES DETAILED BREAKDOWN ===');
  console.log(`Total Active Signals Today: ${stocks.length}`);
  console.log(`🎯 Target 1 Hits: ${target1Hits.length} (${((target1Hits.length / stocks.length)*100).toFixed(1)}%)`);
  console.log(`🎯 Target 2 Hits: ${target2Hits.length}`);
  console.log(`🎯 Target 3 Hits: ${target3Hits.length}`);
  console.log(`🛑 Stop Loss Hits: ${slHits.length} (${((slHits.length / stocks.length)*100).toFixed(1)}%)`);
  console.log(`📈 Active / Trailing Profit Trades: ${trailingProfits.length}`);

  console.log('\n--- TARGET 1/2/3 WINNERS TODAY ---');
  target1Hits.forEach((s, idx) => {
    console.log(`${idx + 1}. ${s.symbol} (${s.sector}) | Move: ${s.changePct > 0 ? '+' : ''}${s.changePct}% | LTP: ₹${s.ltp} | Option: ${s.optionRecommendation}`);
  });

  if (slHits.length > 0) {
    console.log('\n--- STOP LOSS HITS TODAY ---');
    slHits.forEach((s, idx) => {
      console.log(`${idx + 1}. ${s.symbol} | Move: ${s.changePct}% | SL: ₹${s.stopLoss}`);
    });
  } else {
    console.log('\n--- STOP LOSS HITS TODAY: ZERO (0) ---');
  }
}

detailedCheck();
