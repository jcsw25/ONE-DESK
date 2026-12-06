'use strict';
const query=new URLSearchParams(location.search),symbol=query.get('symbol')||'',range=query.get('range')||'1M';
const caseId=query.get('case');if(caseId)document.getElementById('gdCanvas').seriesSource=(symbol,range)=>fetch('/api/governance/gd112-room',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'chart-series',id:caseId,symbol,range})});
document.getElementById('instrument').textContent=symbol||'Choose a market';
if(symbol){document.querySelector('[data-range="'+(['1D','5D','1M','6M','1Y'].includes(range)?range:'1M')+'"]').setAttribute('aria-pressed','true');document.dispatchEvent(new CustomEvent('gd05:instrument',{detail:symbol}));}
document.getElementById('gdRanges').addEventListener('click',e=>{const r=e.target.dataset.range;if(r)parent.postMessage({type:'gd112-range',range:r},location.origin);});
