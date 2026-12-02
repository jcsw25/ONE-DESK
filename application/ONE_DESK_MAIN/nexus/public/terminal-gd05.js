'use strict';
(() => {
  const assets = [
    ['Equities','NASDAQ:AAPL','Apple'], ['ETFs','AMEX:SPY','SPDR S&P 500'],
    ['Indices','TVC:SPX','S&P 500'], ['FX','FX:EURUSD','Euro / US dollar'],
    ['Crypto','COINBASE:BTCUSD','Bitcoin / US dollar'], ['Futures','CME_MINI:ES1!','E-mini S&P 500'],
    ['Commodities','COMEX:GC1!','Gold futures'], ['Rates','TVC:US10Y','US 10-year yield'],
    ['Indices','NASDAQ:NDX','Nasdaq 100'],['Indices','TVC:DJI','Dow Jones'],['Indices','CBOE:VIX','Volatility index'],['Indices','TVC:DXY','US dollar index'],
    ['Equities','NASDAQ:MSFT','Microsoft'],['Equities','NASDAQ:NVDA','NVIDIA'],['Equities','NASDAQ:TSLA','Tesla'],['Equities','NASDAQ:NFLX','Netflix'],['Equities','NASDAQ:AMZN','Amazon'],['Equities','NASDAQ:GOOGL','Alphabet'],['Equities','ASX:BHP','BHP Australia'],
    ['ETFs','NASDAQ:QQQ','Nasdaq 100 ETF'],['ETFs','AMEX:IWM','Russell 2000 ETF'],['FX','FX:GBPUSD','British pound'],['FX','FX:USDJPY','Japanese yen'],['FX','FX:AUDUSD','Australian dollar'],
    ['Crypto','COINBASE:ETHUSD','Ether'],['Crypto','COINBASE:SOLUSD','Solana'],['Commodities','NYMEX:CL1!','WTI crude'],['Commodities','COMEX:SI1!','Silver'],['Futures','CME_MINI:NQ1!','E-mini Nasdaq'],['Rates','TVC:US30Y','US 30-year yield']
  ];
  const el = id => document.getElementById(id);
  const symbolPattern = /^[A-Z0-9_]{1,24}:[A-Z0-9_.!/-]{1,44}$/;
  function select(group, symbol, name) {
    document.dispatchEvent(new CustomEvent('gd05:instrument',{detail:symbol}));
    el('gdAsset').textContent = group.toUpperCase();
    el('gdName').textContent = name;
    el('gdSymbol').value = symbol;
    el('gdExternal').href = 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(symbol);
    for (const b of el('gdUniverse').children) b.setAttribute('aria-pressed', String(b.dataset.symbol === symbol));
    // The vendor script runs in an opaque sandbox, without access to local ONE DESK APIs or storage.
    const config = {symbol,interval:'D',allow_symbol_change:true,autosize:true,theme:'dark',style:'1',
      locale:'en',timezone:'Etc/UTC',backgroundColor:'#101510',gridColor:'rgba(128,160,103,0.10)',
      withdateranges:true,hide_side_toolbar:false,save_image:false};
    const mountChart=()=>{
      const widget=new URL('https://www.tradingview-widget.com/embed-widget/advanced-chart/');
      widget.searchParams.set('locale','en');widget.hash=JSON.stringify(config);
      el('gdChart').src=widget.href;
    };
    el('gdTV').ontoggle=()=>{if(el('gdTV').open)mountChart()};if(el('gdTV').open)mountChart();
  }
  for (const [group,symbol,name] of assets) {
    const b=document.createElement('button'), label=document.createElement('strong'), ticker=document.createElement('span');
    label.textContent=symbol.split(':').at(-1); ticker.textContent='Loading';ticker.className='gd-price';b.title=name;b.dataset.group=group; b.dataset.symbol=symbol;
    b.append(label,ticker);b.onclick=()=>select(group,symbol,name);el('gdUniverse').append(b);
  }
  for(const group of new Set(assets.map(a=>a[0])))el('gdGroup').add(new Option(group,group));
  el('gdGroup').onchange=()=>{for(const b of el('gdUniverse').children)b.hidden=el('gdGroup').value!=='All markets'&&el('gdGroup').value!==b.dataset.group};
  let updating=false;
  async function watchlist(){
    if(updating||document.hidden)return;updating=true;
    const queue=[...el('gdUniverse').children].filter(b=>!b.hidden);
    async function next(){while(queue.length){const b=queue.shift(),price=b.querySelector('.gd-price');
      try{const res=await fetch('/api/gd05/history?'+new URLSearchParams({symbol:b.dataset.symbol,range:'5D'}));if(!res.ok)throw Error();const data=await res.json(),bar=data.bars.at(-1);
       const day=t=>new Date(t).toISOString().slice(0,10),prior=data.bars.findLast(x=>day(x.time)<day(bar.time));const change=prior?.close?(bar.close/prior.close-1)*100:null;
       price.textContent=bar.close.toLocaleString(undefined,{maximumFractionDigits:4})+(change===null?'':'  '+(change>=0?'+':'')+change.toFixed(2)+'%');price.dataset.move=change===null?'':change>=0?'up':'down';b.title=data.symbol+' · '+new Date(bar.time).toUTCString()+' · '+data.source+' · change from prior UTC day close';}
      catch{price.textContent='Unavailable';delete price.dataset.move}
    }}
    try{await Promise.all([next(),next(),next()])}finally{updating=false}
  }
  watchlist();setInterval(watchlist,120000);
  el('gdLookup').onsubmit = event => {
    event.preventDefault();const input=el('gdSymbol'),symbol=input.value.trim().toUpperCase();
    if(!(symbolPattern.test(symbol)||/^[A-Z0-9^][A-Z0-9.^=-]{0,30}$/.test(symbol))){input.setCustomValidity('Use EXCHANGE:SYMBOL, for example ASX:BHP.');input.reportValidity();return}
    select('Symbol lookup',symbol,symbol);
  };
  el('gdSymbol').oninput=e=>e.target.setCustomValidity('');
  function workspace(markets) {
    el('gdMarkets').setAttribute('aria-pressed',String(markets));
    el('gdExecution').setAttribute('aria-pressed',String(!markets));
    el('gdResearch').hidden=!markets;el('gdPaper').hidden=markets;
    if(!markets)window.dispatchEvent(new Event('resize'));
  }
  el('gdMarkets').onclick=()=>workspace(true);el('gdExecution').onclick=()=>workspace(false);
  if(location.hash && el(decodeURIComponent(location.hash.slice(1)))) workspace(false);
  function expanded(on){
    document.body.classList.toggle('gd-expanded',on);
    el('gdFull').setAttribute('aria-pressed',String(on));
    el('gdFull').textContent=on?'Exit full screen':'Full screen';
  }
  el('gdFull').onclick=async()=>{
    if(document.body.classList.contains('gd-expanded')){
      expanded(false);if(document.fullscreenElement)await document.exitFullscreen();return;
    }
    expanded(true);
    try{await document.documentElement.requestFullscreen()}catch{/* Keep the full-window terminal when native fullscreen is unavailable. */}
  };
  document.addEventListener('fullscreenchange',()=>expanded(Boolean(document.fullscreenElement)));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!document.fullscreenElement)expanded(false)});
  select(...assets[0]);
  async function observation(card) {
    const {market,symbol}=card.dataset;
    const caption=card.querySelector('small'),value=card.querySelector('strong');
    try{
      const response=await fetch('/api/gd05/markets/series?'+new URLSearchParams({market,symbol,interval:'3600'}));
      if(!response.ok)throw Error('Provider unavailable');
      const record=await response.json(), last=record.rows.at(-1);
      if(!last||!Number.isFinite(last.value))throw Error('No observation');
      value.textContent=last.value.toLocaleString('en-US',{maximumFractionDigits:market==='fx'?5:2})+(market==='rates'?'%':'');
      caption.textContent=record.source+' · '+new Date(last.time).toISOString().slice(0,market==='crypto'?16:10).replace('T',' ');
      const points=record.rows.slice(-32).map(x=>x.value);
      if(points.length<2)return;
      const lo=Math.min(...points),hi=Math.max(...points);
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),line=document.createElementNS(svg.namespaceURI,'polyline');
      svg.setAttribute('viewBox','0 0 160 30');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
      line.setAttribute('points',points.map((v,i)=>[i*160/(points.length-1),28-(v-lo)*26/(hi-lo||1)].join(',')).join(' '));svg.append(line);card.querySelector('svg')?.remove();card.append(svg);
    }catch{value.textContent='Unavailable';caption.textContent='Provider request unavailable';card.querySelector('svg')?.remove()}
  }
  function refresh(){if(!document.hidden)document.querySelectorAll('.gd-reference article').forEach(observation)}
  refresh();setInterval(refresh,300000);
})();
(()=>{
 const el=id=>document.getElementById(id),chat=()=>el('gdLiveChat').contentWindow.oneDeskTerminalChat;
 const note=text=>el('gdDraftStatus').textContent=text;
 el('gdAnalyse').onclick=()=>{
  const evidence=el('gdCanvas').marketEvidence;
  if(!evidence){note('Chart evidence is unavailable. Choose an instrument with observed bars, or ask G-Dragon a question directly.');return}
  const message='Analyse '+evidence.symbol+' on the '+evidence.range+' chart. Give a LONG or SHORT research verdict if justified, or explain why the evidence is insufficient. Cite dated chart levels, a countercase, horizon and invalidation level. Date your assessment as of the last supplied bar. Finish your verdict in this reply using the supplied observations; distinguish them from inference. ONE DESK chart data: '+JSON.stringify(evidence);
  note(chat()?.draft('Dimon',message)?'Market evidence is attached in the chat draft. Select Send to ask G-Dragon.':'Waiting for the conversation or an existing draft. Try again when ready.');
 };
 function roster(){const agents=chat()?.contacts()||[];if(!agents.length)return;const sel=el('gdRelay'),prior=sel.value;sel.replaceChildren(...agents.map(a=>new Option(a.name,a.id)));if(agents.some(a=>a.id===prior))sel.value=prior}
 el('gdLiveChat').addEventListener('load',roster);el('gdRelay').onfocus=roster;const timer=setInterval(()=>{roster();if(el('gdRelay').options.length)clearInterval(timer)},1500);
 el('gdForward').onclick=()=>{const response=chat()?.lastCEO(),target=el('gdRelay').value;if(!response||!target){note('Open G-Dragon’s thread and wait for his reply before forwarding.');return}
  note(chat().draft(target,'Forwarded from G-Dragon’s market discussion. Review this assessment from your own specialty:\n'+response)?'Handoff prepared in the recipient’s real conversation. Select Send to request their review.':'Handoff could not be prepared.')};
 el('gdBackCEO').onclick=()=>chat()?.open('Dimon');
})();
