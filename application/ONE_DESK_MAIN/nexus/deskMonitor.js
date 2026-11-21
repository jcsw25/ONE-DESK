const coinbase = require('./publicQuotes');
const CHECK_MS = 30 * 60 * 1000;
const CALENDAR = 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm';
const NEWS = 'https://www.federalreserve.gov/feeds/press_all.xml';
const checkpoints = new Map();
let snapshot = { checkedAt: null, products: [], news: [], events: [] };

async function read(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.text();
}

const decode = text => text.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&(amp|quot|apos|lt|gt|#39);/g, (_, name) => ({
    amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', '#39': "'"
  })[name]);

function headlines(xml) {
  if (!xml.includes('<rss')) throw Error('Unexpected RSS response');
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const get = tag => decode(item.match(new RegExp('<'+tag+'>([\\s\\S]*?)<\\/'+tag+'>'))?.[1] || '').trim();
    const url = get('link'), publishedAt = Date.parse(get('pubDate'));
    return { title: get('title'), url, publishedAt };
  }).filter(x => x.title && x.url.startsWith('https://www.federalreserve.gov/') &&
    Number.isFinite(x.publishedAt) && x.publishedAt <= Date.now())
    .sort((a,b) => b.publishedAt-a.publishedAt).slice(0,4);
}

function events(html) {
  const rows = [...html.matchAll(/(\d{4}) FOMC Meetings<\/a>([\s\S]*?)(?=\d{4} FOMC Meetings<\/a>|$)/g)];
  if (!rows.length) throw Error('Unexpected calendar response');
  return rows.flatMap(([,year, section]) =>
    [...section.matchAll(/fomc-meeting__month[^>]*><strong>([A-Za-z]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>(\d{1,2})(?:-(\d{1,2}))?/g)]
      .map(([,month,first,last]) => ({
        title: 'FOMC meeting', url: CALENDAR,
        startsAt: Date.parse(`${month} ${first}, ${year} UTC`),
        endsAt: Date.parse(`${month} ${last || first}, ${year} UTC`)
      }))).filter(x => x.endsAt >= Date.now()-86400000 && x.endsAt>=x.startsAt)
      .sort((a,b) => a.startsAt-b.startsAt).slice(0,3);
}

function build(getDesk) {
  async function check() {
    const [news, calendar, ...products] = await Promise.allSettled([
      read(NEWS).then(headlines), read(CALENDAR).then(events),
      ...coinbase.PRODUCTS.map(async symbol => {
        const { bars, quote } = await getDesk(symbol, true);
        const today = Math.floor(Date.now()/86400000)*86400;
        const sample = bars.filter(b => b[0]<today).sort((a,b)=>a[0]-b[0]).slice(-50);
        const history = sample.length === 50 && sample.at(-1)[0] === today-86400 &&
          sample.every((b,i) => Number.isFinite(b[4]) && b[4]>0 && (!i || b[0]-sample[i-1][0]===86400));
        const quoteFresh = Math.abs(Date.now()-Date.parse(quote.time))<120000 &&
          Number(quote.bid)>0 && Number(quote.ask)>=Number(quote.bid);
        return { history, quoteFresh };
      })
    ]);
    snapshot = {
      checkedAt: Date.now(),
      products: products.map((result,i) => ({ symbol: coinbase.PRODUCTS[i], ...(
        result.status === 'fulfilled' ? result.value : { history:false, quoteFresh:false }) })),
      news: news.status === 'fulfilled' ? news.value : [],
      events: calendar.status === 'fulfilled' ? calendar.value : [],
      newsOnline: news.status === 'fulfilled', calendarOnline: calendar.status === 'fulfilled'
    };
  }
  async function run() {
    try { await check(); } finally { setTimeout(run,CHECK_MS); }
  }
  function status() {
    const now=Date.now();
    const markets=coinbase.read(30000);
    const alerts=[];
    for(const {product,quote,state} of markets){
      if(state!=='fresh')continue;
      const points=(checkpoints.get(product)||[]).filter(x=>now-x.tradeAt<32*60000);
      if(!points.length || points.at(-1).tradeAt<quote.tradeAt)points.push(quote);
      checkpoints.set(product,points);
      const prior=points.find(x=>quote.tradeAt-x.tradeAt>=28*60000);
      if(!prior)continue;
      const change=quote.price/prior.price-1;
      if(Math.abs(change)>=.02)alerts.push({product,change,at:quote.tradeAt,minutes:Math.round((quote.tradeAt-prior.tradeAt)/60000)});
    }
    return {...snapshot,markets,alerts,checkedEveryMinutes:30};
  }
  function start(){
    void run();
    setInterval(status,30000);
  }
  return {start,status};
}
module.exports = {build,headlines,events};
