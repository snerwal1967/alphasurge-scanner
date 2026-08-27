// State Management
let allScannedStocks = [];
let fullUniverseStocks = [];
let filteredStocks = [];
let sortField = 'changePct';
let sortDirection = 'desc';

// Filter States
let filterPct = 2.0;
let filterDirection = 'ALL';
let filterSector = 'ALL';
let filterVolume = 1.0;
let filterSearch = '';
let filterStrategyOnly = false;
let selectedCardFilter = null; // Default to showing all matching stocks

// Sound state
let soundEnabled = true;
let previousSignalSymbols = new Set();

// DOM Elements
const tableBody = document.getElementById('table-body');
const countResults = document.getElementById('count-results');
const lastRefreshed = document.getElementById('last-refreshed');
const clockTime = document.getElementById('clock-time');

// Stat Cards
const statTotalFnO = document.getElementById('stat-total-fno');
const statGainers = document.getElementById('stat-gainers');
const statLosers = document.getElementById('stat-losers');
const statSignals = document.getElementById('stat-signals');
const statTopVolVal = document.getElementById('stat-top-volume-val');
const statTopVolSub = document.getElementById('stat-top-vol-sub');

// Heatmap Container
const heatmapGrid = document.getElementById('heatmap-grid');
const btnResetHeatmap = document.getElementById('btn-reset-heatmap');

// Controls
const inputFilterPct = document.getElementById('filter-pct');
const lblPctVal = document.getElementById('lbl-pct-val');
const selectSector = document.getElementById('filter-sector');
const selectVolume = document.getElementById('filter-volume');
const inputSearch = document.getElementById('search-symbol');
const toggleStrategyOnly = document.getElementById('toggle-strategy-only');

// Buttons & Pills
const presetPills = document.querySelectorAll('.preset-pills .pill');
const directionPills = document.querySelectorAll('.pill-group .btn-pill');
const btnRunScan = document.getElementById('btn-run-scan');
const btnExportCsv = document.getElementById('btn-export-csv');
const btnAudioToggle = document.getElementById('btn-audio-toggle');
const audioIcon = document.getElementById('audio-icon');

// Modals
const modalChartOverlay = document.getElementById('modal-chart-overlay');
const btnCloseChart = document.getElementById('btn-close-chart');

const modalUpstoxOverlay = document.getElementById('modal-upstox-overlay');
const btnUpstoxModal = document.getElementById('btn-upstox-modal');
const btnCloseUpstox = document.getElementById('btn-close-upstox');
const formUpstox = document.getElementById('upstox-form');

const modalTelegramOverlay = document.getElementById('modal-telegram-overlay');
const btnTelegramModal = document.getElementById('btn-telegram-modal');
const btnCloseTelegram = document.getElementById('btn-close-telegram');
const formTelegram = document.getElementById('telegram-form');
const btnTestTelegram = document.getElementById('btn-test-telegram');

const modalAutoTradeOverlay = document.getElementById('modal-autotrade-overlay');
const btnAutoTradeModal = document.getElementById('btn-autotrade-modal');
const btnCloseAutoTrade = document.getElementById('btn-close-autotrade');
const formAutoTrade = document.getElementById('autotrade-form');
const btnResetPaperLog = document.getElementById('btn-reset-paper-log');
const btnSquareOffAll = document.getElementById('btn-squareoff-all');

// Upstox Badge
const upstoxStatusText = document.getElementById('upstox-status-text');
const upstoxDot = document.getElementById('upstox-dot');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  startClock();
  setupEventListeners();
  loadSavedCredentials();
  loadAutoTradeConfig();
  runScanner();
  setInterval(runScanner, 3000);
});

// Live IST Clock
function startClock() {
  setInterval(() => {
    const now = new Date();
    clockTime.innerText = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST';
  }, 1000);
}

// Load Saved Upstox & Telegram Config
async function loadSavedCredentials() {
  try {
    const upstoxRes = await fetch('/api/upstox/config');
    const upstoxData = await upstoxRes.json();
    if (upstoxData.accessToken) {
      document.getElementById('upstox-token').value = upstoxData.accessToken;
      if (upstoxData.apiKey) document.getElementById('upstox-api-key').value = upstoxData.apiKey;
    }
    updateUpstoxStatusBadge(upstoxData.isConnected, upstoxData.feedSource);

    const tgRes = await fetch('/api/telegram/config');
    const tgData = await tgRes.json();
    if (tgData.botToken) document.getElementById('tg-bot-token').value = tgData.botToken;
    if (tgData.chatId) document.getElementById('tg-chat-id').value = tgData.chatId;
    if (tgData.enabled !== undefined) document.getElementById('tg-enable-alerts').checked = tgData.enabled;
  } catch (e) {}
}

// Load Auto-Trading Engine Config & Render Log
async function loadAutoTradeConfig() {
  try {
    const res = await fetch('/api/autotrade/config');
    const data = await res.json();

    document.getElementById('at-mode').value = data.mode || 'PAPER';
    document.getElementById('at-max-trades').value = data.maxTradesPerDay || 5;
    document.getElementById('at-max-loss').value = data.maxDailyLossINR || 15000;
    document.getElementById('at-product').value = data.productType || 'MIS';
    if (document.getElementById('at-trailing-enable')) document.getElementById('at-trailing-enable').checked = data.trailingSlEnabled !== false;
    if (document.getElementById('at-trailing-type')) document.getElementById('at-trailing-type').value = data.trailingType || 'BREAKEVEN_AND_ATR';

    document.getElementById('at-mode-val').innerText = data.mode === 'LIVE' ? 'LIVE UPSTOX AUTO-TRADE' : (data.mode === 'PAPER' ? 'PAPER SIMULATION' : 'OFF');
    document.getElementById('at-executed-val').innerText = `${data.tradesExecutedToday || 0} / ${data.maxTradesPerDay || 5} Trades`;
    document.getElementById('at-positions-count').innerText = `${(data.activePositions || []).length} Positions`;
    document.getElementById('at-trailing-val').innerText = data.trailingSlEnabled !== false ? '🛡️ Break-Even @ T1' : '🔴 Disabled';
    document.getElementById('autotrade-status-desc').innerText = `Mode: ${data.mode === 'LIVE' ? 'Live Upstox API v2 Order Execution' : (data.mode === 'PAPER' ? 'Paper Trading Simulation (Break-Even Trailing SL Active)' : 'Disabled')}`;

    renderAutoTradeLog(data.tradeLog || []);
  } catch (e) {}
}

function renderAutoTradeLog(logItems) {
  const logBody = document.getElementById('autotrade-log-body');
  if (!logBody) return;

  if (!logItems || logItems.length === 0) {
    logBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: 2rem; color: var(--text-muted);">
          🤖 No automated trades executed yet today. Scanner will execute when strategy signals trigger.
        </td>
      </tr>
    `;
    return;
  }

  logBody.innerHTML = '';
  logItems.forEach(item => {
    const isBuy = item.direction === 'BUY';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.timestamp}</td>
      <td><strong>${item.symbol}</strong> <span style="color: var(--purple); font-size: 0.8rem;">(${item.optionRecommendation})</span></td>
      <td><span class="badge ${isBuy ? 'green' : 'red'}">${item.direction}</span></td>
      <td>₹ ${item.entryPrice ? item.entryPrice.toFixed(2) : '--'}</td>
      <td class="text-red">₹ ${item.stopLoss ? item.stopLoss.toFixed(2) : '--'}</td>
      <td class="text-green">₹ ${item.target1 ? item.target1.toFixed(2) : '--'}</td>
      <td><span class="badge ${item.status === 'OPEN' ? 'green' : 'neutral'}">${item.status}</span></td>
      <td><strong style="color: ${item.mode === 'LIVE' ? 'var(--green)' : 'var(--purple)'};">${item.mode}</strong></td>
    `;
    logBody.appendChild(tr);
  });
}

function updateUpstoxStatusBadge(isConnected, feedSource) {
  if (isConnected) {
    upstoxStatusText.innerText = feedSource || 'Upstox v2 API Connected';
    upstoxDot.className = 'badge-dot green';
    document.getElementById('modal-upstox-status').innerText = 'Upstox v2 Live API Connected';
  } else {
    upstoxStatusText.innerText = feedSource || 'Official NSE Live Feed';
    upstoxDot.className = 'badge-dot green';
    document.getElementById('modal-upstox-status').innerText = 'Official NSE Exchange Live Feed Active';
  }
}

// Main Scan Executor
async function runScanner() {
  try {
    btnRunScan.classList.add('loading');
    btnRunScan.innerHTML = '<span class="icon">⌛</span> Scanning...';

    const queryParams = new URLSearchParams({
      minMove: '0.0', // Fetch all 208 stocks from backend
      direction: 'ALL',
      sector: 'ALL',
      minVol: '0.0'
    });

    const response = await fetch(`/api/scan?${queryParams}`);
    const data = await response.json();

    if (data && data.stocks) {
      allScannedStocks = data.stocks;
      fullUniverseStocks = data.allStocks || data.stocks;

      updateSummaryCards(data.summary);
      renderSectorHeatmap(fullUniverseStocks);
      renderTickerTape(fullUniverseStocks);
      applyClientFiltersAndRender();
      checkSoundAlerts(allScannedStocks);
      updateUpstoxStatusBadge(data.summary.isUpstoxConnected, data.summary.feedSource);
      loadAutoTradeConfig();
      lastRefreshed.innerText = `Last updated: ${new Date().toLocaleTimeString('en-IN')}`;
    }
  } catch (err) {
    console.error('Scan failed:', err);
  } finally {
    btnRunScan.classList.remove('loading');
    btnRunScan.innerHTML = '<span class="icon">🔄</span> Scan Now';
  }
}

// Render Sector Momentum Heatmap Grid
function renderSectorHeatmap(stocks) {
  if (!stocks || stocks.length === 0) return;

  const sectorMap = {};

  stocks.forEach(stock => {
    const sec = stock.sector || 'Services';
    if (!sectorMap[sec]) {
      sectorMap[sec] = {
        name: sec,
        total: 0,
        gainers: 0,
        losers: 0,
        sumChangePct: 0,
        topStock: stock
      };
    }

    const secObj = sectorMap[sec];
    secObj.total += 1;
    secObj.sumChangePct += stock.changePct;
    if (stock.changePct >= 2.0) secObj.gainers += 1;
    if (stock.changePct <= -2.0) secObj.losers += 1;

    if (Math.abs(stock.changePct) > Math.abs(secObj.topStock.changePct)) {
      secObj.topStock = stock;
    }
  });

  const sectorsList = Object.values(sectorMap).map(s => ({
    ...s,
    avgChangePct: parseFloat((s.sumChangePct / s.total).toFixed(2))
  })).sort((a, b) => b.avgChangePct - a.avgChangePct);

  heatmapGrid.innerHTML = '';

  sectorsList.forEach(sec => {
    const isStrongGreen = sec.avgChangePct >= 1.5;
    const isGreen = sec.avgChangePct > 0;
    const isStrongRed = sec.avgChangePct <= -1.5;
    const isRed = sec.avgChangePct < 0;

    let cardClass = '';
    let badgeClass = 'neutral';
    if (isStrongGreen) { cardClass = 'sector-bullish-strong'; badgeClass = 'green'; }
    else if (isGreen) { cardClass = 'sector-bullish'; badgeClass = 'green'; }
    else if (isStrongRed) { cardClass = 'sector-bearish-strong'; badgeClass = 'red'; }
    else if (isRed) { cardClass = 'sector-bearish'; badgeClass = 'red'; }

    const isActive = filterSector === sec.name;
    if (isActive) cardClass += ' active-sector-filter';

    const card = document.createElement('div');
    card.className = `heatmap-card ${cardClass}`;
    card.title = `Click to filter F&O table for ${sec.name}`;

    card.innerHTML = `
      <div class="hm-top-row">
        <span class="hm-sector-name">${sec.name}</span>
        <span class="hm-move-badge ${badgeClass}">${sec.avgChangePct >= 0 ? '+' : ''}${sec.avgChangePct}%</span>
      </div>
      <div class="hm-mid-row">
        <span class="hm-stock-count">${sec.total} Stocks</span>
        <span>🟢 ${sec.gainers} | 🔴 ${sec.losers}</span>
      </div>
      <div class="hm-bottom-row">
        <span style="color: var(--text-muted);">Top Leader:</span>
        <span class="hm-top-stock-name">${sec.topStock.symbol} (${sec.topStock.changePct >= 0 ? '+' : ''}${sec.topStock.changePct}%)</span>
      </div>
    `;

    card.addEventListener('click', () => {
      if (filterSector === sec.name) {
        filterSector = 'ALL';
        selectSector.value = 'ALL';
      } else {
        filterSector = sec.name;
        selectSector.value = sec.name;
        selectedCardFilter = null;
        clearActiveCardStyles();
      }
      renderSectorHeatmap(fullUniverseStocks);
      applyClientFiltersAndRender();
    });

    heatmapGrid.appendChild(card);
  });
}

// Update Top Stat Cards
function updateSummaryCards(summary) {
  if (!summary) return;
  statTotalFnO.innerText = summary.totalFnOStocks || 208;
  statGainers.innerText = summary.above2PctGainers || 0;
  statLosers.innerText = summary.above2PctLosers || 0;

  const totalSignals = (summary.above2PctGainers || 0) + (summary.above2PctLosers || 0);
  statSignals.innerText = totalSignals;

  if (allScannedStocks.length > 0) {
    const topVol = [...allScannedStocks].sort((a, b) => b.volMultiplier - a.volMultiplier)[0];
    if (topVol) {
      statTopVolVal.innerText = `${topVol.symbol}`;
      statTopVolSub.innerText = `${topVol.volMultiplier}x Vol (${topVol.changePct >= 0 ? '+' : ''}${topVol.changePct}%)`;
    }
  }
}

// Render Interactive Ticker Tape
function renderTickerTape(stocks) {
  const tickerContent = document.getElementById('ticker-content');
  if (!tickerContent || !stocks || stocks.length === 0) return;

  const topMovers = [...stocks].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)).slice(0, 25);
  let html = '';

  const renderItems = () => {
    return topMovers.map(s => {
      const isGreen = s.changePct >= 0;
      const colorClass = isGreen ? 'text-green' : 'text-red';
      const icon = isGreen ? '▲' : '▼';
      return `
        <div class="ticker-item">
          <strong>${s.symbol}</strong>
          <span class="${colorClass}">${icon} ${isGreen ? '+' : ''}${s.changePct.toFixed(2)}%</span>
          <span style="color: var(--text-muted);">₹${s.ltp.toFixed(2)}</span>
        </div>
      `;
    }).join('');
  };

  html = renderItems() + renderItems();
  tickerContent.innerHTML = html;
}

// Client-Side Filter & Sort Table Engine
function applyClientFiltersAndRender() {
  filteredStocks = allScannedStocks.filter(stock => {
    const absMove = Math.abs(stock.changePct);
    const isMoveMatch = absMove >= filterPct;

    let isDirectionMatch = true;
    if (filterDirection === 'BULLISH') isDirectionMatch = stock.changePct >= filterPct;
    else if (filterDirection === 'BEARISH') isDirectionMatch = stock.changePct <= -filterPct;

    let isSectorMatch = true;
    if (filterSector !== 'ALL') isSectorMatch = stock.sector === filterSector;

    const isVolMatch = stock.volMultiplier >= filterVolume;

    let isSearchMatch = true;
    if (filterSearch.trim() !== '') {
      const q = filterSearch.toLowerCase().trim();
      isSearchMatch = stock.symbol.toLowerCase().includes(q) ||
                      stock.name.toLowerCase().includes(q) ||
                      stock.sector.toLowerCase().includes(q);
    }

    let isStrategyMatch = true;
    if (filterStrategyOnly) {
      isStrategyMatch = stock.strategyPassed;
    }

    // Card Specific Filter Overrides
    if (selectedCardFilter === 'gainers') {
      return stock.changePct >= 2.0;
    } else if (selectedCardFilter === 'losers') {
      return stock.changePct <= -2.0;
    } else if (selectedCardFilter === 'signals') {
      return Math.abs(stock.changePct) >= 2.0;
    } else if (selectedCardFilter === 'total') {
      return true; // Display all 208 stocks
    }

    return isMoveMatch && isDirectionMatch && isSectorMatch && isVolMatch && isSearchMatch && isStrategyMatch;
  });

  // Sort Filtered Results
  filteredStocks.sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];
    if (typeof valA === 'string') valA = valA.toLowerCase();
    if (typeof valB === 'string') valB = valB.toLowerCase();
    if (sortDirection === 'asc') return valA > valB ? 1 : -1;
    return valA < valB ? 1 : -1;
  });

  renderTable(filteredStocks);
}

// Render Results Table Rows
function renderTable(stocks) {
  countResults.innerText = stocks.length;
  tableBody.innerHTML = '';

  if (stocks.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="12" style="text-align: center; padding: 3rem; color: var(--text-muted);">
          ⚡ No F&O stocks match the current filter criteria (≥ ${filterPct}% move, ${filterSector} Sector).
        </td>
      </tr>
    `;
    return;
  }

  stocks.forEach(stock => {
    const isGreen = stock.changePct >= 0;
    const moveColor = isGreen ? 'text-green' : 'text-red';
    const moveSign = isGreen ? '+' : '';

    let buildupClass = 'short-covering';
    if (stock.buildUp === 'Long Buildup') buildupClass = 'long-buildup';
    else if (stock.buildUp === 'Short Buildup') buildupClass = 'short-buildup';
    else if (stock.buildUp === 'Long Unwinding') buildupClass = 'long-unwinding';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <div class="stock-cell">
          <span class="stock-symbol">${stock.symbol}</span>
          <span class="stock-sector">${stock.sector} • Lot: ${stock.lotSize}</span>
        </div>
      </td>
      <td class="price-cell">₹ ${stock.ltp.toFixed(2)}</td>
      <td class="price-cell ${moveColor}" style="font-size: 1rem; font-weight: 700;">
        ${moveSign}${stock.changePct.toFixed(2)}%
      </td>
      <td>
        <span class="badge-buildup ${buildupClass}">${stock.buildUp}</span>
      </td>
      <td class="price-cell" style="font-weight: 600;">
        ${stock.volMultiplier >= 1.2 ? '🔥 ' : ''}${stock.volMultiplier}x
      </td>
      <td class="price-cell">${stock.rsi14}</td>
      <td>
        <span style="font-size: 0.78rem; color: ${stock.ltp >= stock.ema20 ? 'var(--green)' : 'var(--red)'}">
          ${stock.ltp >= stock.ema20 ? '▲ > 20 EMA' : '▼ < 20 EMA'}
        </span>
      </td>
      <td class="price-cell">₹ ${stock.ltp.toFixed(2)}</td>
      <td class="price-cell text-red">₹ ${stock.stopLoss.toFixed(2)}</td>
      <td class="price-cell text-green">₹ ${stock.target1.toFixed(2)} / ${stock.target2.toFixed(2)}</td>
      <td>
        <span style="font-weight: 600; color: var(--purple); font-family: 'JetBrains Mono', monospace;">
          ${stock.optionRecommendation}
        </span>
      </td>
      <td>
        <div style="display: flex; gap: 4px; align-items: center;">
          <button class="btn btn-sm btn-buy-upstox" data-symbol="${stock.symbol}" data-key="${stock.instrumentKey}" data-qty="${stock.lotSize}" style="background: #10b981; color: #fff; border: none; font-weight: 700; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">
            ⚡ BUY
          </button>
          <button class="btn btn-sm btn-sell-upstox" data-symbol="${stock.symbol}" data-key="${stock.instrumentKey}" data-qty="${stock.lotSize}" style="background: #ef4444; color: #fff; border: none; font-weight: 700; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">
            ⚡ SELL
          </button>
          <button class="btn btn-secondary btn-sm btn-view-chart" data-symbol="${stock.symbol}">
            📊 Chart
          </button>
        </div>
      </td>
    `;
    tableBody.appendChild(tr);
  });

  // Attach Detail Chart Event Handlers
  document.querySelectorAll('.btn-view-chart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const sym = e.target.getAttribute('data-symbol');
      openStockDetailModal(sym);
    });
  });

  // Attach Manual Order Event Handlers
  document.querySelectorAll('.btn-buy-upstox').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const sym = e.target.getAttribute('data-symbol');
      const key = e.target.getAttribute('data-key');
      const qty = parseInt(e.target.getAttribute('data-qty')) || 1;
      await triggerManualUpstoxOrder(sym, 'BUY', qty, key);
    });
  });

  document.querySelectorAll('.btn-sell-upstox').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const sym = e.target.getAttribute('data-symbol');
      const key = e.target.getAttribute('data-key');
      const qty = parseInt(e.target.getAttribute('data-qty')) || 1;
      await triggerManualUpstoxOrder(sym, 'SELL', qty, key);
    });
  });
}

async function triggerManualUpstoxOrder(symbol, transactionType, quantity, instrumentKey) {
  try {
    const baseUrl = window.location.origin.startsWith('http') ? window.location.origin : 'http://localhost:3000';
    const res = await fetch(`${baseUrl}/api/upstox/manual-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol,
        transactionType,
        quantity,
        productType: 'I',
        instrumentKey
      })
    });

    const contentType = res.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      alert(`⚠️ Server Notice: Upstox API server is running at http://localhost:3000. Please open the dashboard at http://localhost:3000`);
      return;
    }

    const data = await res.json();
    if (data.success) {
      alert(`⚡ MANUAL ${transactionType} ORDER PLACED FOR #${symbol}!\nOrder ID: ${data.orderId}`);
    } else {
      alert(`⚠️ UPSTOX ORDER NOTICE FOR #${symbol}:\n${data.message}`);
    }
  } catch (err) {
    alert(`Error connecting to scanner: ${err.message}`);
  }
}

// Audio Alerts for New Breakouts
function checkSoundAlerts(stocks) {
  if (!soundEnabled) return;
  const currentSignalSymbols = new Set(
    stocks.filter(s => Math.abs(s.changePct) >= 2.0).map(s => s.symbol)
  );

  let hasNew = false;
  currentSignalSymbols.forEach(sym => {
    if (!previousSignalSymbols.has(sym)) {
      hasNew = true;
    }
  });

  if (hasNew && previousSignalSymbols.size > 0) {
    const audio = document.getElementById('audio-alert');
    if (audio) audio.play().catch(() => {});
  }
  previousSignalSymbols = currentSignalSymbols;
}

// Event Listeners Setup
function setupEventListeners() {
  // Preset Pills (0%, 1.5%, 2.0%, 3.0%, 5.0%)
  presetPills.forEach(pill => {
    pill.addEventListener('click', () => {
      presetPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      filterPct = parseFloat(pill.getAttribute('data-pct'));
      inputFilterPct.value = filterPct;
      lblPctVal.innerText = `≥ ${filterPct.toFixed(1)}%`;
      selectedCardFilter = null;
      clearActiveCardStyles();
      applyClientFiltersAndRender();
    });
  });

  // Range Slider
  inputFilterPct.addEventListener('input', (e) => {
    filterPct = parseFloat(e.target.value);
    lblPctVal.innerText = `≥ ${filterPct.toFixed(1)}%`;
    presetPills.forEach(p => p.classList.remove('active'));
    selectedCardFilter = null;
    clearActiveCardStyles();
    applyClientFiltersAndRender();
  });

  // Direction Pills
  directionPills.forEach(btn => {
    btn.addEventListener('click', () => {
      directionPills.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filterDirection = btn.getAttribute('data-direction');
      selectedCardFilter = null;
      clearActiveCardStyles();
      applyClientFiltersAndRender();
    });
  });

  // Sector Dropdown
  selectSector.addEventListener('change', (e) => {
    filterSector = e.target.value;
    selectedCardFilter = null;
    clearActiveCardStyles();
    renderSectorHeatmap(fullUniverseStocks);
    applyClientFiltersAndRender();
  });

  // Volume Dropdown
  selectVolume.addEventListener('change', (e) => {
    filterVolume = parseFloat(e.target.value);
    applyClientFiltersAndRender();
  });

  // Search Input
  inputSearch.addEventListener('input', (e) => {
    filterSearch = e.target.value;
    applyClientFiltersAndRender();
  });

  // Strategy Only Toggle
  toggleStrategyOnly.addEventListener('change', (e) => {
    filterStrategyOnly = e.target.checked;
    selectedCardFilter = null;
    clearActiveCardStyles();
    applyClientFiltersAndRender();
  });

  // Action Buttons
  btnRunScan.addEventListener('click', runScanner);
  btnExportCsv.addEventListener('click', exportResultsToCsv);

  // Audio Toggle
  btnAudioToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    audioIcon.innerText = soundEnabled ? '🔔' : '🔕';
  });

  // Interactive Stat Cards Click Listeners
  document.getElementById('card-total-fno').addEventListener('click', () => {
    toggleCardFilter('total', 'card-total-fno');
  });
  document.getElementById('card-gainers').addEventListener('click', () => {
    toggleCardFilter('gainers', 'card-gainers');
  });
  document.getElementById('card-losers').addEventListener('click', () => {
    toggleCardFilter('losers', 'card-losers');
  });
  document.getElementById('card-signals').addEventListener('click', () => {
    toggleCardFilter('signals', 'card-signals');
  });

  // Reset Sector Heatmap Button
  btnResetHeatmap.addEventListener('click', () => {
    filterSector = 'ALL';
    selectSector.value = 'ALL';
    renderSectorHeatmap(fullUniverseStocks);
    applyClientFiltersAndRender();
  });

  // Auto-Trading Button & Controls
  btnAutoTradeModal.addEventListener('click', () => modalAutoTradeOverlay.classList.add('active'));
  btnCloseAutoTrade.addEventListener('click', () => modalAutoTradeOverlay.classList.remove('active'));

  formAutoTrade.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mode = document.getElementById('at-mode').value;
    const maxTradesPerDay = document.getElementById('at-max-trades').value;
    const maxDailyLossINR = document.getElementById('at-max-loss').value;
    const productType = document.getElementById('at-product').value;
    const trailingSlEnabled = document.getElementById('at-trailing-enable') ? document.getElementById('at-trailing-enable').checked : true;
    const trailingType = document.getElementById('at-trailing-type') ? document.getElementById('at-trailing-type').value : 'BREAKEVEN_AND_ATR';

    try {
      const res = await fetch('/api/autotrade/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, maxTradesPerDay, maxDailyLossINR, productType, trailingSlEnabled, trailingType })
      });
      const data = await res.json();
      if (data.success) {
        alert(`🤖 Auto-Trading & Trailing SL Settings Saved!`);
        modalAutoTradeOverlay.classList.remove('active');
        loadAutoTradeConfig();
      }
    } catch (err) {
      alert('Failed to save Auto-Trade settings.');
    }
  });

  btnResetPaperLog.addEventListener('click', async () => {
    if (confirm('Reset paper trading log and portfolio?')) {
      await fetch('/api/autotrade/reset-paper', { method: 'POST' });
      loadAutoTradeConfig();
    }
  });

  btnSquareOffAll.addEventListener('click', async () => {
    if (confirm('🚨 EMERGENCY SQUARE OFF: Close all active positions?')) {
      const res = await fetch('/api/autotrade/squareoff-all', { method: 'POST' });
      const data = await res.json();
      alert(data.message);
      loadAutoTradeConfig();
    }
  });

  // Table Column Sorting
  document.querySelectorAll('.scanner-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const field = th.getAttribute('data-sort');
      if (sortField === field) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        sortField = field;
        sortDirection = 'desc';
      }

      document.querySelectorAll('.scanner-table th').forEach(h => h.classList.remove('sorted', 'asc', 'desc'));
      th.classList.add('sorted', sortDirection);
      applyClientFiltersAndRender();
    });
  });

  // Modal Controls
  btnCloseChart.addEventListener('click', () => modalChartOverlay.classList.remove('active'));

  btnUpstoxModal.addEventListener('click', () => modalUpstoxOverlay.classList.add('active'));
  btnCloseUpstox.addEventListener('click', () => modalUpstoxOverlay.classList.remove('active'));

  btnTelegramModal.addEventListener('click', () => modalTelegramOverlay.classList.add('active'));
  btnCloseTelegram.addEventListener('click', () => modalTelegramOverlay.classList.remove('active'));

  // Form Submissions
  formUpstox.addEventListener('submit', async (e) => {
    e.preventDefault();
    const apiKey = document.getElementById('upstox-api-key').value.trim();
    const accessToken = document.getElementById('upstox-token').value.trim();

    if (!accessToken) {
      alert('Please enter a valid Upstox Access Token.');
      return;
    }

    try {
      const res = await fetch('/api/upstox/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, accessToken })
      });
      const resData = await res.json();
      if (resData.success) {
        alert('Upstox API token saved permanently!');
        modalUpstoxOverlay.classList.remove('active');
        runScanner();
      } else {
        alert(`Upstox connection error: ${resData.message}`);
      }
    } catch (err) {
      alert('Error connecting Upstox API.');
    }
  });

  formTelegram.addEventListener('submit', async (e) => {
    e.preventDefault();
    const botToken = document.getElementById('tg-bot-token').value.trim();
    const chatId = document.getElementById('tg-chat-id').value.trim();
    const enabled = document.getElementById('tg-enable-alerts').checked;

    if (!botToken || !chatId) {
      alert('Please enter both Telegram Bot Token and Chat ID.');
      return;
    }

    try {
      const res = await fetch('/api/telegram/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken, chatId, enabled })
      });
      const resData = await res.json();
      if (resData.success) {
        alert('Telegram credentials saved permanently!');
        modalTelegramOverlay.classList.remove('active');
      }
    } catch (err) {
      alert('Error saving Telegram credentials.');
    }
  });

  btnTestTelegram.addEventListener('click', async () => {
    const botToken = document.getElementById('tg-bot-token').value.trim();
    const chatId = document.getElementById('tg-chat-id').value.trim();

    if (!botToken || !chatId) {
      alert('Please enter both Bot Token and Chat ID to send a test message.');
      return;
    }

    btnTestTelegram.innerText = '⌛ Sending...';
    try {
      const res = await fetch('/api/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken, chatId })
      });
      const resData = await res.json();
      if (resData.success) {
        alert('✅ Test message sent successfully to your Telegram!');
      } else {
        alert(`❌ Telegram Test Failed: ${resData.message}`);
      }
    } catch (err) {
      alert('Failed to send Telegram test message.');
    } finally {
      btnTestTelegram.innerText = '🧪 Send Test Message';
    }
  });
}

// Toggle Stat Card Filter Active State
function toggleCardFilter(filterType, cardId) {
  clearActiveCardStyles();
  const cardElem = document.getElementById(cardId);

  if (selectedCardFilter === filterType) {
    selectedCardFilter = null; // Toggle OFF
  } else {
    selectedCardFilter = filterType;
    if (cardElem) cardElem.classList.add('card-active-filter');

    if (filterType === 'total') {
      filterPct = 0.0;
      inputFilterPct.value = 0.0;
      lblPctVal.innerText = '≥ 0.0%';
      filterDirection = 'ALL';
      filterSector = 'ALL';
      selectSector.value = 'ALL';
      presetPills.forEach(p => p.classList.remove('active'));
      const pill0 = document.querySelector('.preset-pills .pill[data-pct="0.0"]');
      if (pill0) pill0.classList.add('active');
      directionPills.forEach(b => b.classList.remove('active'));
      const allDirPill = document.querySelector('.pill-group .btn-pill[data-direction="ALL"]');
      if (allDirPill) allDirPill.classList.add('active');
    }
  }

  applyClientFiltersAndRender();
}

function clearActiveCardStyles() {
  document.querySelectorAll('.stat-card').forEach(c => c.classList.remove('card-active-filter'));
}

// Open Stock Detail Modal with Chart
async function openStockDetailModal(symbol) {
  try {
    modalChartOverlay.classList.add('active');
    document.getElementById('modal-stock-title').innerText = `${symbol} (Loading...)`;

    const res = await fetch(`/api/stock-detail/${symbol}`);
    const data = await res.json();

    if (data && data.marketData) {
      const m = data.marketData;
      document.getElementById('modal-stock-title').innerText = `${m.symbol} (${data.stockInfo.name})`;
      document.getElementById('modal-stock-sector').innerText = m.sector;
      document.getElementById('m-ltp').innerText = `₹ ${m.ltp.toFixed(2)}`;

      const mChange = document.getElementById('m-change');
      const isGreen = m.changePct >= 0;
      mChange.innerText = `${isGreen ? '+' : ''}${m.changePct.toFixed(2)}%`;
      mChange.className = `val ${isGreen ? 'text-green' : 'text-red'}`;

      document.getElementById('m-rsi').innerText = m.rsi14;
      document.getElementById('m-atr').innerText = `₹ ${m.atr14.toFixed(2)}`;
      document.getElementById('m-lot').innerText = `${m.lotSize} Shares`;

      document.getElementById('m-entry').innerText = `₹ ${m.ltp.toFixed(2)}`;
      document.getElementById('m-sl').innerText = `₹ ${m.stopLoss.toFixed(2)}`;
      document.getElementById('m-sl-pts').innerText = `Risk: ₹ ${Math.abs(m.ltp - m.stopLoss).toFixed(2)}`;
      document.getElementById('m-t1').innerText = `₹ ${m.target1.toFixed(2)}`;
      document.getElementById('m-t2').innerText = `Target 2: ₹ ${m.target2.toFixed(2)} | T3: ₹ ${m.target3.toFixed(2)}`;
      document.getElementById('m-option').innerText = m.optionRecommendation;

      // Update Calculator
      updatePositionCalculator(m.ltp, m.stopLoss, m.lotSize);
      renderCandleChartCanvas(data.candleHistory);
    }
  } catch (err) {
    console.error('Failed to load stock detail:', err);
  }
}

// Position Calculator Logic
function updatePositionCalculator(ltp, stopLoss, lotSize) {
  const inputCap = document.getElementById('calc-capital');
  const inputRisk = document.getElementById('calc-risk-pct');
  const lblMaxRisk = document.getElementById('calc-max-risk');
  const lblLots = document.getElementById('calc-lots');
  const lblTotalRisk = document.getElementById('calc-risk-total');

  const recalculate = () => {
    const capital = parseFloat(inputCap.value) || 500000;
    const riskPct = parseFloat(inputRisk.value) || 2.0;
    const maxRiskAmt = capital * (riskPct / 100);

    const perShareRisk = Math.abs(ltp - stopLoss) || (ltp * 0.015);
    const oneLotRisk = perShareRisk * lotSize;

    let recLots = Math.floor(maxRiskAmt / oneLotRisk);
    if (recLots < 1) recLots = 1;

    const actualRisk = oneLotRisk * recLots;

    lblMaxRisk.innerText = `₹ ${maxRiskAmt.toLocaleString('en-IN')}`;
    lblLots.innerText = `${recLots} Lot (${recLots * lotSize} Qty)`;
    lblTotalRisk.innerText = `₹ ${actualRisk.toLocaleString('en-IN')}`;
  };

  inputCap.oninput = recalculate;
  inputRisk.oninput = recalculate;
  recalculate();
}

// Render HTML5 Canvas Price Chart
function renderCandleChartCanvas(candles) {
  const canvas = document.getElementById('stockCandleChart');
  if (!canvas || !candles || candles.length === 0) return;
  const ctx = canvas.getContext('2d');

  canvas.width = canvas.parentElement.clientWidth || 800;
  canvas.height = 260;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const padding = { top: 20, right: 30, bottom: 30, left: 50 };
  const chartW = canvas.width - padding.left - padding.right;
  const chartH = canvas.height - padding.top - padding.bottom;

  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const minP = Math.min(...lows) * 0.99;
  const maxP = Math.max(...highs) * 1.01;

  const getY = (price) => chartH - ((price - minP) / (maxP - minP)) * chartH + padding.top;
  const candleW = Math.max(3, (chartW / candles.length) - 4);

  // Grid Lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    const priceVal = maxP - ((maxP - minP) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(canvas.width - padding.right, y);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono';
    ctx.fillText(`₹${priceVal.toFixed(0)}`, 8, y + 4);
  }

  // Draw Candles
  candles.forEach((c, idx) => {
    const x = padding.left + idx * (chartW / candles.length) + (chartW / candles.length) / 2;
    const isUp = c.close >= c.open;

    ctx.strokeStyle = isUp ? '#10b981' : '#ef4444';
    ctx.fillStyle = isUp ? '#10b981' : '#ef4444';

    // Wick
    ctx.beginPath();
    ctx.moveTo(x, getY(c.high));
    ctx.lineTo(x, getY(c.low));
    ctx.stroke();

    // Body
    const yOpen = getY(c.open);
    const yClose = getY(c.close);
    const bodyH = Math.max(2, Math.abs(yClose - yOpen));
    ctx.fillRect(x - candleW / 2, Math.min(yOpen, yClose), candleW, bodyH);
  });
}

// Export Table Results to CSV
function exportResultsToCsv() {
  if (filteredStocks.length === 0) {
    alert('No stocks available to export.');
    return;
  }

  const headers = ['Symbol', 'Company Name', 'Sector', 'LTP (INR)', '24h Change (%)', 'Derivatives BuildUp', 'Volume Multiplier', 'RSI (14)', 'Stop Loss (INR)', 'Target 1 (INR)', 'Target 2 (INR)', 'Option Contract Recommendation'];
  const csvRows = [headers.join(',')];

  filteredStocks.forEach(s => {
    const row = [
      `"${s.symbol}"`,
      `"${s.name}"`,
      `"${s.sector}"`,
      s.ltp,
      s.changePct,
      `"${s.buildUp}"`,
      s.volMultiplier,
      s.rsi14,
      s.stopLoss,
      s.target1,
      s.target2,
      `"${s.optionRecommendation}"`
    ];
    csvRows.push(row.join(','));
  });

  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `NSE_FNO_AlphaSurge_Scanner_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
}
