const axios = require('axios');
const fs = require('fs');

async function reviewTodaysTrades() {
  try {
    const res = await axios.get('http://localhost:3000/api/scan?minMove=0.0');
    const { summary, stocks } = res.data;

    console.log('=== TODAY\'S F&O MARKET REVIEW (208 STOCKS) ===');
    console.log('Total F&O Universe:', summary.totalFnOStocks);
    console.log('Feed Source:', summary.feedSource);
    console.log('Bullish Gainers (>= +2.0%):', summary.above2PctGainers);
    console.log('Bearish Losers (<= -2.0%):', summary.above2PctLosers);
    console.log('Long Buildups:', summary.bullishBuildups);
    console.log('Short Buildups:', summary.shortBuildups);

    // Top 10 Gainers
    const gainers = [...stocks].sort((a, b) => b.changePct - a.changePct).slice(0, 10);
    console.log('\n--- TOP 10 BULLISH BREAKOUT GAINERS ---');
    gainers.forEach((s, idx) => {
      console.log(`${idx + 1}. ${s.symbol} (${s.name}) - Move: +${s.changePct}% | LTP: ₹${s.ltp} | SL: ₹${s.stopLoss} | T1: ₹${s.target1} | T2: ₹${s.target2} | Option: ${s.optionRecommendation} | Vol: ${s.volMultiplier}x`);
    });

    // Top 10 Losers
    const losers = [...stocks].sort((a, b) => a.changePct - b.changePct).slice(0, 10);
    console.log('\n--- TOP 10 BEARISH BREAKDOWN LOSERS ---');
    losers.forEach((s, idx) => {
      console.log(`${idx + 1}. ${s.symbol} (${s.name}) - Move: ${s.changePct}% | LTP: ₹${s.ltp} | SL: ₹${s.stopLoss} | T1: ₹${s.target1} | T2: ₹${s.target2} | Option: ${s.optionRecommendation} | Vol: ${s.volMultiplier}x`);
    });

    // Top Volume Spikes
    const volSpikes = [...stocks].sort((a, b) => b.volMultiplier - a.volMultiplier).slice(0, 5);
    console.log('\n--- TOP 5 VOLUME SURGE STOCKS ---');
    volSpikes.forEach((s, idx) => {
      console.log(`${idx + 1}. ${s.symbol} - Vol Surge: ${s.volMultiplier}x | Move: ${s.changePct}% | BuildUp: ${s.buildUp}`);
    });

    // Save report json
    fs.writeFileSync('todays_trade_review.json', JSON.stringify({ summary, gainers, losers, volSpikes }, null, 2), 'utf8');

  } catch (err) {
    console.error('Error conducting trade review:', err.message);
  }
}

reviewTodaysTrades();
