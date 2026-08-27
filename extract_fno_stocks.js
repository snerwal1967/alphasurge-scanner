const axios = require('axios');
const zlib = require('zlib');
const fs = require('fs');

async function extractAllFnOStocks() {
  console.log('Downloading official Upstox Instrument Master...');
  try {
    const res = await axios.get('https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz', {
      responseType: 'arraybuffer',
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 15000
    });

    const decompressed = zlib.gunzipSync(res.data);
    const instruments = JSON.parse(decompressed.toString('utf8'));

    console.log(`Total instruments in Upstox Master: ${instruments.length}`);

    // Map NSE Equity items by symbol name for company_name & instrument_key
    const nseEqMap = new Map();
    instruments.forEach(item => {
      if (item.segment === 'NSE_EQ' && item.instrument_type === 'EQ') {
        const sym = item.trading_symbol || item.name;
        if (sym) nseEqMap.set(sym, item);
      }
    });

    // Filter for all unique active NSE F&O Stock Futures
    const futstkMap = new Map();
    instruments.forEach(item => {
      if (item.segment === 'NSE_FO' && item.instrument_type === 'FUT' && item.asset_type === 'EQUITY') {
        const symbol = item.trading_symbol.split(' ')[0];
        if (symbol && !futstkMap.has(symbol)) {
          const eqItem = nseEqMap.get(symbol);
          const companyName = eqItem ? (eqItem.company_name || eqItem.name || symbol) : (item.name || symbol);
          const instrumentKey = eqItem ? eqItem.instrument_key : `NSE_EQ|${symbol}`;

          futstkMap.set(symbol, {
            symbol,
            name: companyName,
            lotSize: item.lot_size || 100,
            instrumentKey
          });
        }
      }
    });

    console.log(`Successfully extracted ${futstkMap.size} unique active NSE Stock Futures!`);

    const fnoStocksList = [];

    for (const [symbol, info] of futstkMap.entries()) {
      let sector = 'Banking & Financials';
      const sUpper = symbol.toUpperCase();
      if (sUpper.includes('BANK') || sUpper.includes('FIN') || sUpper.includes('INSUR') || sUpper.includes('CAP') || sUpper.includes('PFC') || sUpper.includes('REC') || sUpper.includes('LICI') || sUpper.includes('SBI')) sector = 'Banking & Financials';
      else if (sUpper.includes('TECH') || sUpper.includes('INFY') || sUpper.includes('TCS') || sUpper.includes('WIPRO') || sUpper.includes('COFORGE') || sUpper.includes('BSOFT') || sUpper.includes('LTIM') || sUpper.includes('PERSISTENT') || sUpper.includes('MPHASIS')) sector = 'Information Technology';
      else if (sUpper.includes('AUTO') || sUpper.includes('MOTOR') || sUpper.includes('MARUTI') || sUpper.includes('BAJAJ') || sUpper.includes('EICHER') || sUpper.includes('HERO') || sUpper.includes('BOSCH') || sUpper.includes('ASHOK')) sector = 'Automobile';
      else if (sUpper.includes('STEEL') || sUpper.includes('MIN') || sUpper.includes('COAL') || sUpper.includes('HINDALCO') || sUpper.includes('VEDL') || sUpper.includes('SAIL') || sUpper.includes('ZINC') || sUpper.includes('JINDAL') || sUpper.includes('NMDC')) sector = 'Metals & Mining';
      else if (sUpper.includes('OIL') || sUpper.includes('PETRO') || sUpper.includes('GAS') || sUpper.includes('ONGC') || sUpper.includes('BPCL') || sUpper.includes('RELIANCE') || sUpper.includes('IOC') || sUpper.includes('GAIL')) sector = 'Oil & Gas';
      else if (sUpper.includes('PHARMA') || sUpper.includes('DRREDDY') || sUpper.includes('CIPLA') || sUpper.includes('DIVIS') || sUpper.includes('SUN') || sUpper.includes('LAB') || sUpper.includes('LUPIN') || sUpper.includes('ALKEM') || sUpper.includes('BIOCON')) sector = 'Pharma & Healthcare';
      else if (sUpper.includes('POWER') || sUpper.includes('NTPC') || sUpper.includes('ENERGY') || sUpper.includes('GRID') || sUpper.includes('TATAPWR') || sUpper.includes('SJVN') || sUpper.includes('NHPC')) sector = 'Power & Energy';
      else if (sUpper.includes('CEM') || sUpper.includes('GRASIM') || sUpper.includes('ACC') || sUpper.includes('AMBUJA') || sUpper.includes('ULTRAC')) sector = 'Cement & Construction';
      else if (sUpper.includes('CHEM') || sUpper.includes('FERT') || sUpper.includes('SRF') || sUpper.includes('UPL') || sUpper.includes('ATUL')) sector = 'Chemicals';
      else if (sUpper.includes('TEL') || sUpper.includes('MEDIA') || sUpper.includes('TV') || sUpper.includes('TOWER') || sUpper.includes('PVR') || sUpper.includes('NAUKRI') || sUpper.includes('BHARTI')) sector = 'Telecom & Media';
      else if (sUpper.includes('PROP') || sUpper.includes('DLF') || sUpper.includes('REAL') || sUpper.includes('ESTATE') || sUpper.includes('LODHA') || sUpper.includes('OBEROI')) sector = 'Real Estate';
      else sector = 'Services';

      fnoStocksList.push({
        symbol,
        name: info.name,
        sector,
        lotSize: info.lotSize,
        instrumentKey: info.instrumentKey
      });
    }

    fnoStocksList.sort((a, b) => a.symbol.localeCompare(b.symbol));

    console.log(`Generated master catalog of ${fnoStocksList.length} active NSE F&O stocks!`);
    console.log('LICI present:', fnoStocksList.find(s => s.symbol === 'LICI'));
    console.log('LICHSGFIN present:', fnoStocksList.find(s => s.symbol === 'LICHSGFIN'));

    fs.writeFileSync('fno_stocks_master.json', JSON.stringify(fnoStocksList, null, 2), 'utf8');
    console.log('fno_stocks_master.json updated successfully!');

  } catch (err) {
    console.error('Error:', err.message);
  }
}

extractAllFnOStocks();
