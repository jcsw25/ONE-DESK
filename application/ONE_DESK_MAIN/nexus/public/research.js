const summary = document.getElementById('research-summary');
const resultTable = document.getElementById('research-results');
const asset = document.getElementById('research-asset');
const formatPercent = value => (100 * value).toFixed(1) + '%';
const labels = {
  cash: 'Cash', buy_hold: 'Buy and hold', momentum_50: '50-day momentum',
  breakout_55_20: '55/20-day breakout', reversion_20: '20-day reversion',
  consensus: 'Specialist consensus'
};

fetch('/research-summary.json')
  .then(response => {
    if (!response.ok) throw new Error('Missing report');
    return response.json();
  })
  .then(rows => {
    function render() {
      const selected = rows.filter(row => row.symbol === asset.value);
      resultTable.replaceChildren(...selected.map(row => {
        const tr = document.createElement('tr');
        const cells = [labels[row.rule], formatPercent(row.net), row.trades, row.winningYears + '/5'];
        for (const value of cells) {
          const td = document.createElement('td');
          td.textContent = value;
          tr.append(td);
        }
        return tr;
      }));
    }
    asset.addEventListener('change', render);
    render();
  })
  .catch(() => { summary.textContent = 'Historical benchmark results are unavailable.'; });
