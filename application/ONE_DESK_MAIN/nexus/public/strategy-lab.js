'use strict';
/* Luna Desk: deterministic lab client. No trading interfaces or external market-data requests. */
(()=>{
 const $=id=>document.getElementById(id),node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;};
 const NS='http://www.w3.org/2000/svg';let rows=null,source='none',latest=null,toastTimer;
 const percent=n=>n===null||!Number.isFinite(n)?'N/A':(n*100>0?'+':'')+(n*100).toFixed(2)+'%';
 const fixed=n=>n===null||!Number.isFinite(n)?'N/A':n.toFixed(2);
 const notify=message=>{const box=$('toast');box.textContent=message;box.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('visible'),4000);};
 async function api(url,body){const response=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),credentials:'same-origin'}:{cache:'no-store',credentials:'same-origin'});let value;try{value=await response.json();}catch{throw Error('Research service did not return JSON');}if(!response.ok)throw Error(value.error||'Research service unavailable');return value;}
 const state=(message,cls='')=>{$('datasetStatus').className='dataset-status '+cls;$('datasetStatus').replaceChildren(node('span','dataset-dot'),document.createTextNode(' '+message));};
 function parseCsv(text){
  const lines=text.replace(/^\ufeff/,'').replace(/\r/g,'').split('\n').map(l=>l.trim()).filter(Boolean);
  if(lines.length<121||lines.length>1501)throw Error('CSV needs 120–1,500 data observations plus its header.');
  const columns=lines.shift().split(',').map(c=>c.trim().toLowerCase());
  const dateCol=columns.indexOf('date'),priceCol=columns.indexOf('close');
  if(dateCol<0||priceCol<0)throw Error('CSV header must include date,close.');
  return lines.map((line,index)=>{const values=line.split(',');const raw=(values[priceCol]||'').trim();const close=Number(raw);if(!raw||!Number.isFinite(close))throw Error(`Line ${index+2} has invalid close price`);return {date:(values[dateCol]||'').trim(),close};});
 }
 $('csvFile').onchange=async event=>{try{const file=event.target.files?.[0];if(!file)return;if(file.size>300000)throw Error('CSV is too large for the local bounded research experiment');rows=parseCsv(await file.text());source='csv';state(`${file.name} · ${rows.length} observations · locally loaded`,'ready');notify('Dataset loaded. Check its provenance before drawing conclusions.');}catch(e){rows=null;source='none';state('Invalid CSV · '+e.message);notify(e.message);}};
 $('syntheticButton').onclick=()=>{rows=null;source='synthetic';state('SYNTHETIC DEMO · deterministic 340-bar sample','demo');notify('Synthetic fixture selected. This is not real market data.');};
 const decorate=(element,label)=>{element.textContent=label;};
 function resultCard(title,entry,caption){const box=node('article','result-card');box.append(node('h3','',title));const main=node('div','big-return'+(entry.cumulativeReturn===null?'':entry.cumulativeReturn>=0?' positive':' negative'),percent(entry.cumulativeReturn));box.append(main,node('small','',caption));const table=node('dl');for(const [label,value] of [['Annualized return',percent(entry.cagr)],['Annual volatility',percent(entry.volatility)],['Sharpe (0% cash rate)',fixed(entry.sharpe)],['Maximum drawdown',percent(entry.maxDrawdown)],['Position changes',entry.trades]]){const row=node('div');row.append(node('dt','',label),node('dd','',value));table.append(row);}box.append(table);return box;}
 function chart(report){const area=$('experimentChart');area.replaceChildren();const test=report.trace.filter(r=>r.segment==='test');if(!test.length){area.textContent='No held-out observations in report';return;}
  const series=[{key:'strategy',color:'#deb981'},{key:'benchmark',color:'#83d3ef'},{key:'negativeControl',color:'#8995a6'}].map(s=>({...s,values:[1]}));
  for(const row of test)for(const s of series)s.values.push(s.values.at(-1)*(1+row[s.key]));
  const all=series.flatMap(s=>s.values),rawMin=Math.min(...all,1),rawMax=Math.max(...all,1),pad=Math.max(.014,(rawMax-rawMin)*.14),min=rawMin-pad,max=rawMax+pad;
  const w=1090,h=270,l=52,t=20,b=34,r=10,X=i=>l+(w-l-r)*(i/test.length),Y=v=>t+(h-t-b)*(max-v)/(max-min);
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Held-out cumulative wealth of strategy, buy and hold benchmark, and inverse-position negative control. All curves are derived from the actual experiment trace.');
  const line=(tag,attrs,text)=>{const item=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))item.setAttribute(k,String(v));if(text!==undefined)item.textContent=text;svg.append(item);return item;};
  for(let i=0;i<=4;i++){const level=min+(max-min)*i;const y=Y(level);line('path',{d:`M${l},${y} L${w-r},${y}`,stroke:'#334455','stroke-width':1,'stroke-dasharray':'3 7',fill:'none'});line('text',{x:5,y:y+4},percent(level-1));}
  const baseY=Y(1);line('path',{d:`M${l},${baseY} L${w-r},${baseY}`,stroke:'#9c8b68','stroke-width':1,'stroke-dasharray':'5 6',opacity:'.65'});
  for(const s of series){const path=s.values.map((v,i)=>(i?'L':'M')+X(i).toFixed(2)+','+Y(v).toFixed(2)).join(' ');line('path',{d:path,fill:'none',stroke:s.color,'stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'});}
  line('text',{x:l,y:h-8},test[0].date);line('text',{'text-anchor':'end',x:w-r,y:h-8},test.at(-1).date);
  area.append(svg);
 }
 function show(report){latest=report;$('results').classList.remove('hidden');$('resultHeading').textContent='Held-out evaluation · '+(report.synthetic?'synthetic fixture':'imported data');$('sourceTag').textContent=report.dataType;$('sourceTag').title=report.synthetic?'Deterministic example, not live market data':'User-provided data: source provenance has not been verified';$('resultRows').textContent=report.observations;$('resultSplit').textContent=report.splitDate;$('resultLast').textContent=report.lastDate;$('resultHash').textContent=report.fingerprint.slice(0,20)+'…';
  const card=$('resultCards');card.replaceChildren(resultCard('Moving-average crossover',report.result.test.strategy,'Long or flat · net of costs'),resultCard('Buy & hold baseline',report.result.test.buyAndHold,'Comparative exposure'),resultCard('Inverse negative control',report.result.test.negativeControl,'Complementary positions · net of costs'));
  chart(report);$('researchCaveat').textContent=(report.synthetic?'SYNTHETIC DATA: These are purely software-validation results; they are not investment evidence. ':'USER PROVIDED DATA: Verify provenance, corporate actions, sampling, execution costs and point-in-time data before interpreting results. ')+report.disclaimer;
  $('results').scrollIntoView({behavior:'smooth',block:'start'});
 }
 $('runExperiment').onclick=async()=>{if(source==='none')return notify('Import a real CSV or explicitly select synthetic demo data first.');
  const button=$('runExperiment');button.disabled=true;button.textContent='Computing reproducible experiment…';$('runMessage').textContent='Validating chronology, applying costs and calculating holdout metrics…';$('runMessage').classList.remove('error');
  try{const parameters={shortWindow:Number($('shortWindow').value),longWindow:Number($('longWindow').value),feeBps:Number($('feeBps').value)};const report=await api('/api/strategy-lab/run',source==='synthetic'?{synthetic:true,parameters}:{rows,parameters,synthetic:false});$('runMessage').textContent='Experiment archived locally. No trades placed.';show(report);await refreshHistory();notify('Deterministic experiment completed and saved.');}catch(error){$('runMessage').textContent=error.message;$('runMessage').classList.add('error');notify('Experiment blocked: '+error.message);}finally{button.disabled=false;button.textContent='▶ Run reproducible experiment';}
 };
 $('exportReport').onclick=()=>{if(!latest)return notify('No completed experiment to export');const blob=new Blob([JSON.stringify(latest,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='LunaDesk_Lab_'+latest.id+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);};
 async function refreshHistory(){const container=$('historyList');try{const state=await api('/api/strategy-lab');container.replaceChildren();if(!state.history.length){container.append(node('div','skeleton','No prior experiments yet. The laboratory records only actual runs.'));return;}for(const run of state.history){const row=node('article','journal-row'),info=node('div');info.append(node('strong','',run.dataType+' · '+run.observations+' bars'),node('small','',`${run.firstDate} → ${run.lastDate} · Test strategy ${percent(run.test.strategy.cumulativeReturn)} · SHA ${run.fingerprint.slice(0,14)}…`));const button=node('button','','View report ↗');button.onclick=async()=>{try{show(await api('/api/strategy-lab/'+encodeURIComponent(run.id)));}catch(e){notify(e.message);}};row.append(info,button);container.append(row);}}catch(e){container.replaceChildren(node('div','skeleton','Strategy Laboratory service unavailable: '+e.message));}}
 $('refreshHistory').onclick=refreshHistory;refreshHistory();
})();
