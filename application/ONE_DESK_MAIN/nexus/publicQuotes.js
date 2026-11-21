// Read-only Coinbase Exchange spot prices. Never used as Binance strategy inputs.
const PRODUCTS = ['BTC-USD', 'ETH-USD', 'SOL-USD', 'DOGE-USD'];
const quotes = Object.fromEntries(PRODUCTS.map(product => [product, { quote: null, error: null }]));

async function poll() {
  await Promise.all(PRODUCTS.map(async product => {
    try {
      const response = await fetch('https://api.exchange.coinbase.com/products/' + product + '/ticker', {
        signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Solar-Trader-Research/0.2' }
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      const price = Number(data.price), bid = Number(data.bid), ask = Number(data.ask);
      const tradeAt = Date.parse(data.time), receivedAt = Date.now();
      if (![price, bid, ask, tradeAt].every(Number.isFinite) ||
          price <= 0 || bid <= 0 || ask < bid || tradeAt > receivedAt + 5000) {
        throw new Error('Invalid ticker response');
      }
      quotes[product] = { quote: { price, bid, ask, tradeAt, receivedAt }, error: null };
    } catch (error) {
      quotes[product].error = error.message;
    }
  }));
}

function start(intervalMs) {
  async function cycle() {
    await poll();
    setTimeout(cycle, intervalMs);
  }
  void cycle();
}

function read(intervalMs) {
  const now = Date.now();
  return PRODUCTS.map(product => {
    const { quote, error } = quotes[product];
    return { product, quote, state: !quote ? (error ? 'unavailable' : 'waiting') :
      (error || now - quote.tradeAt > 120000 || now - quote.receivedAt > intervalMs + 30000 ? 'stale' : 'fresh') };
  });
}

module.exports = { start, read, PRODUCTS };
