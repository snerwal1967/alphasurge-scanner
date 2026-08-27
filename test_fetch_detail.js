const axios = require('axios');

async function testApi() {
  try {
    const res = await axios.get('http://localhost:3000/api/stock-detail/ZYDUSLIFE?timeframe=1d');
    console.log('API Status:', res.status);
    console.log('Candles count:', res.data.candleHistory.length);
    console.log('First 3 candles:', res.data.candleHistory.slice(0, 3));
    console.log('Last 3 candles:', res.data.candleHistory.slice(-3));
  } catch (err) {
    console.error('Error:', err.message);
  }
}

testApi();
