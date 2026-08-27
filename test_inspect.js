const axios = require('axios');

async function testInspect() {
  try {
    const res = await axios.get('https://www.google.com/finance/quote/RELIANCE:NSE', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    const html = res.data;
    console.log('HTML Length:', html.length);
    // Find price patterns in html
    const matches = html.match(/₹[0-9,]+(?:\.[0-9]{2})?/g);
    console.log('Rupee matches in HTML:', matches ? matches.slice(0, 10) : 'None');

    const classMatches = html.match(/class="[a-zA-Z0-9 ]*YMlKec[a-zA-Z0-9 ]*"[^>]*>([^<]+)</g);
    console.log('YMlKec class matches:', classMatches ? classMatches.slice(0, 5) : 'None');
  } catch (e) {
    console.error('Error:', e.message);
  }
}

testInspect();
