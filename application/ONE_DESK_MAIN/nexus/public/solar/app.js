'use strict';

const labels = {
  cash: 'Cash', buy_hold: 'Buy and hold', momentum_50: '50-day momentum',
  breakout_55_20: '55/20-day breakout', reversion_20: '20-day reversion',
  consensus: 'Specialist consensus', without_momentum: 'Consensus without momentum',
  without_breakout: 'Consensus without breakout', without_reversion: 'Consensus without reversion',
  passive_momentum_50: 'Passive · momentum exposure', passive_consensus: 'Passive · consensus exposure'
};
const $ = id => document.getElementById(id);
const market = $('market');
const cost = $('cost');
const strategy = $('strategy');
const canvas = $('curve');
let chart = [];
const percent = (value, signed = false) => value == null ? '—' :
  (signed && value > 0 ? '+' : '') + (value * 100).toFixed(1) + '%';
const decimal = value => value == null ? '—' : value.toFixed(2);

function row(values) {
  const tr = document.createElement('tr');
  for (const value of values) {
    const cell = document.createElement('td');
    cell.textContent = value;
    tr.append(cell);
  }
  return tr;
}

function lineChart() {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height || !chart.length) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.scale(scale, scale);
  const points = chart.flatMap(line => line.points.map(point => point[1] * 100));
  const low = Math.min(...points, 100);
  const high = Math.max(...points, 101);
  const values = chart[0].points;
  const left = 45, right = width - 8, top = 13, bottom = height - 32;
  const x = index => left + (right - left) * index / (values.length - 1);
  const y = value => top + (bottom - top) * (high - value) / (high - low);
  ctx.font = '11px system-ui';
  ctx.fillStyle = '#a5b2c3';
  ctx.strokeStyle = '#303946';
  for (let i = 0; i <= 4; i++) {
    const value = low + (high - low) * i / 4;
    const at = y(value);
    ctx.fillText(value.toFixed(0), 0, at + 4);
    ctx.beginPath();
    ctx.moveTo(left, at);
    ctx.lineTo(right, at);
    ctx.stroke();
  }
  const ticks = width < 420 ? 3 : 5;
  for (let i = 0; i < ticks; i++) {
    const index = Math.round((values.length - 1) * i / (ticks - 1));
    const month = values[index][0].slice(0, 7);
    ctx.fillText(month, Math.min(right - 42, x(index)), height - 8);
  }
  for (const line of chart.slice().reverse()) {
    ctx.strokeStyle = line.color;
    ctx.lineWidth = line.width;
    ctx.setLineDash(line.dash || []);
    ctx.beginPath();
    line.points.forEach((point, i) => {
      if (i) ctx.lineTo(x(i), y(point[1] * 100));
      else ctx.moveTo(x(i), y(point[1] * 100));
    });
    ctx.stroke();
  }
}

fetch('/lab-data.json').then(response => {
  if (!response.ok) throw new Error('Historical results unavailable');
  return response.json();
}).then(report => {
  const protocol = report.protocol;
  const primary = report.intervals[protocol.primary_cost_bps][0];
  const lastDay = new Date(Date.parse(protocol.sample_end_exclusive) - 86400000).toISOString().slice(0, 10);
  $('period').textContent = 'Binance daily spot · ' + protocol.sample_start + ' to ' + lastDay + ' UTC';
  $('decision-title').textContent = primary.low > 0 ? 'Consensus clears the research threshold' : 'Momentum remains the benchmark';
  $('decision-context').textContent = 'Four markets · ' + protocol.primary_cost_bps +
    ' bps per side · ' + primary.block_days + '-day paired blocks';
  $('delta').textContent = percent(primary.estimate, true);
  $('interval').textContent = percent(primary.low, true) + ' to ' + percent(primary.high, true);
  $('method').textContent = protocol.execution + ' ' + protocol.statistic;
  $('passive-method').textContent = protocol.exposure_comparator;
  for (const symbol of protocol.assets) market.add(new Option(symbol.replace('USDT', ' / USDT'), symbol));
  for (const bps of protocol.cost_bps_per_side) cost.add(new Option(bps + ' bps', bps));
  for (const [key, label] of Object.entries(labels)) strategy.add(new Option(label, key));
  cost.value = String(protocol.primary_cost_bps);
  strategy.value = 'consensus';

  function render() {
    const rules = report.results[market.value][cost.value];
    const selected = strategy.value;
    const data = rules[selected];
    const passive = selected === 'consensus' || selected === 'momentum_50' ? 'passive_' + selected : 'buy_hold';
    const lines = [
      [selected, '#f6c468', 2.4, []], ['momentum_50', '#86cdb9', 1.8, []], [passive, '#94a6c4', 1.4, [5, 4]]
    ];
    chart = lines.filter(([key], i) => lines.findIndex(line => line[0] === key) === i)
      .map(([key, color, width, dash]) => ({ key, color, width, dash, points: [[protocol.sample_start, 1], ...rules[key].equity] }));
    $('legend').replaceChildren(...chart.map(line => {
      const span = document.createElement('span');
      span.style.setProperty('--line', line.color);
      span.textContent = labels[line.key];
      return span;
    }));
    canvas.setAttribute('aria-label', 'Historical equity for ' + labels[selected] + ' on ' + market.value);
    $('metrics').replaceChildren(...[
      ['Net return', percent(data.net, true)], ['Max drawdown', percent(data.drawdown)],
      ['Sharpe', decimal(data.sharpe)], ['Time in market', percent(data.exposure)],
      ['Trades', data.trades ?? '—'], ['Win rate', percent(data.win_rate)]
    ].map(([key, value]) => {
      const wrapper = document.createElement('div');
      const label = document.createElement('dt');
      const metric = document.createElement('dd');
      label.textContent = key.toUpperCase();
      metric.textContent = value;
      wrapper.append(label, metric);
      return wrapper;
    }));
    $('comparison-context').textContent = market.value + ' · ' + cost.value + ' bps per side';
    $('comparison').replaceChildren(...Object.entries(rules).map(([key, value]) => {
      const tr = row([labels[key], percent(value.net, true), percent(value.drawdown), decimal(value.sharpe),
        percent(value.exposure), value.trades ?? '—', percent(value.win_rate)]);
      tr.classList.toggle('active', key === selected);
      tr.cells[1].classList.add(value.net < 0 ? 'down' : 'up');
      return tr;
    }));
    $('trade-context').textContent = labels[selected] + ' · ' + (data.trade_log.length ?
      data.trade_log.length + ' round trips' : 'No discrete round trips');
    $('trades').replaceChildren(...data.trade_log.map(([entry, exit, value]) => row([entry, exit, percent(value, true)])));
    lineChart();
  }

  $('workspace').hidden = false;
  [market, cost, strategy].forEach(select => select.addEventListener('change', render));
  new ResizeObserver(lineChart).observe(canvas);
  render();
}).catch(() => {
  $('error').hidden = false;
  $('period').textContent = 'Binance daily spot';
  $('error').textContent = 'Historical results could not load. Serve this page through the Luna Desk server.';
});


async function refreshTerminal() {
  const target = $('terminal-status');
  try {
    const markets = await Promise.all(['BTC', 'ETH'].map(async symbol => {
      const response = await fetch('/api/state?asset=' + symbol, { signal: AbortSignal.timeout(4000) });
      if (!response.ok) throw new Error('Terminal unavailable');
      return response.json();
    }));
    const label = market => {
      if (!market.feedReceivedAt || market.dataStale ||
          Date.now() - market.feedReceivedAt > (market.scanSeconds + 60) * 1000) return 'awaiting fresh prices';
      return 'received ' + new Date(market.feedReceivedAt).toISOString().slice(11, 19) + ' UTC';
    };
    target.textContent = (markets[0].mock ? 'Demo terminal' : 'Signal terminal') + ' · scan every ' +
      markets[0].scanSeconds + 's · ' + markets.map(m => m.asset.key + ' ' + label(m)).join(' · ');
  } catch {
    target.textContent = 'Signal terminal unavailable';
  }
}
refreshTerminal();
setInterval(refreshTerminal, 15000);


async function refreshQuotes() {
  const monitor = $('market-monitor');
  try {
    const response = await fetch('/api/market-monitor', { signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error('Market monitor unavailable');
    const data = await response.json();
    monitor.hidden = !data.enabled;
    $('public-quotes').replaceChildren(...data.markets.map(({product, quote, state}) => row([
      product, quote ? quote.price.toLocaleString('en-US', { maximumFractionDigits: 4 }) : '—',
      quote ? (10000 * (quote.ask - quote.bid) / ((quote.ask + quote.bid) / 2)).toFixed(2) + ' bps' : '—',
      quote ? new Date(quote.tradeAt).toISOString().slice(11,19) : '—', state
    ])));
  } catch {
    if (!monitor.hidden) $('public-quotes').replaceChildren(row(['Feed unavailable', '—', '—', '—', '—']));
  }
}
refreshQuotes();
setInterval(refreshQuotes, 15000);


fetch('/portfolio-data.json').then(response => {
  if (!response.ok) throw new Error('Portfolio results unavailable');
  return response.json();
}).then(data => {
  $('portfolio-stress').replaceChildren(...Object.entries(data.results).map(([key, value]) => {
    const [delay, costs] = key.split('/');
    const { momentum_50: momentum, consensus } = value.strategies;
    return row([delay === '0d' ? 'Next open' : 'One extra day', costs.replace('bps', ' bps'),
      percent(momentum.net, true), percent(consensus.net, true), percent(momentum.drawdown)]);
  }));
}).catch(() => {
  $('portfolio-stress').replaceChildren(row(['Results unavailable', '—', '—', '—', '—']));
});
