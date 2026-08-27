const axios = require('axios');
const zlib = require('zlib');

async function inspectMaster() {
  const res = await axios.get('https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz', {
    responseType: 'arraybuffer',
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const decompressed = zlib.gunzipSync(res.data);
  const instruments = JSON.parse(decompressed.toString('utf8'));

  console.log('Sample item:', instruments[0]);
  const exchanges = new Set(instruments.map(i => i.exchange));
  const types = new Set(instruments.map(i => i.instrument_type));
  console.log('Exchanges:', Array.from(exchanges));
  console.log('Types:', Array.from(types));

  // Find sample F&O futures item
  const sampleFut = instruments.find(i => i.segment === 'NSE_FO' || (i.trading_symbol && i.trading_symbol.includes('FUT')));
  console.log('Sample FUT item:', sampleFut);
}

inspectMaster();
