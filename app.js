'use strict';
const $=id=>document.getElementById(id);
let study=null;
const pct=n=>(n*100).toFixed(1)+'%';
const num=(n,d=2)=>Number(n).toFixed(d);
function options(id,items,value){const s=$(id);s.replaceChildren(...items.map(([v,label])=>{const o=document.createElement('option');o.value=String(v);o.textContent=label;return o;}));if(items.some(([v])=>String(v)===String(value)))s.value=String(value);}
function node(name,attrs={},label){const e=document.createElementNS('http://www.w3.org/2000/svg',name);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(label!==undefined)e.textContent=label;return e;}
function chartBase(id,w,h,domain,xDomain,xLabels){const svg=$(id);w=Math.max(320,svg.parentElement.clientWidth||w);svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${w} ${h}`);const left=47,right=w-16,top=22,bottom=h-39;
 const [lo,hi]=domain,dx=Math.max(xDomain[1]-xDomain[0],1e-9);const x=v=>left+(v-xDomain[0])/dx*(right-left),y=v=>bottom-(v-lo)/Math.max(hi-lo,1e-9)*(bottom-top);
 for(let i=0;i<=4;i++){let v=lo+(hi-lo)*i/4;svg.append(node('line',{x1:left,x2:right,y1:y(v),y2:y(v),class:'grid'}));svg.append(node('text',{x:left-8,y:y(v)+4,'text-anchor':'end'},num(v,0)));}
 for(const [v,label] of xLabels)svg.append(node('text',{x:x(v),y:bottom+24,'text-anchor':'middle'},label));
 return{svg,x,y,left,right,top,bottom};}
function linePath(values,x,y){return values.map((v,i)=>(i?'L':'M')+x(i).toFixed(2)+','+y(v).toFixed(2)).join(' ');}
function pathsChart(r){const series=[r.actual,r.summary.low,r.summary.high,...r.paths];const all=series.flat();const min=Math.max(0,Math.min(...all)*.88),max=Math.max(...all)*1.08;const c=chartBase('path-chart',580,300,[min,max],[0,6],r.dates.map((d,i)=>[i,d.slice(5)]));const {svg,x,y}=c;
 const band=r.summary.high.map((v,i)=>`${x(i)},${y(v)}`).concat(r.summary.low.map((v,i)=>[i,v]).reverse().map(([i,v])=>`${x(i)},${y(v)}`)).join(' ');
 svg.append(node('polygon',{points:band,fill:'#dce8f3',opacity:.75}));
 r.paths.forEach(p=>svg.append(node('path',{d:linePath(p,x,y),fill:'none',stroke:'#a3b8cd','stroke-width':.7,opacity:.43})));
 svg.append(node('path',{d:linePath(r.summary.median,x,y),fill:'none',stroke:'#2f61a5','stroke-width':2.4}));svg.append(node('path',{d:linePath(r.actual,x,y),fill:'none',stroke:'#273744','stroke-width':2.1}));
 r.actual.forEach((v,i)=>{const e=node('circle',{cx:x(i),cy:y(v),r:3,fill:'#273744'});e.append(node('title',{},`${r.dates[i]} observed CTII: ${num(v)}`));svg.append(e);});}
function meansChart(r){const samples=r.summary.weekly_mean_samples;let lo=Math.min(...samples,r.threshold,r.actual_weekly_mean),hi=Math.max(...samples,r.threshold,r.actual_weekly_mean);const pad=Math.max((hi-lo)*.05,1);lo=Math.max(0,lo-pad);hi+=pad;const bins=20,step=(hi-lo)/bins,counts=Array.from({length:bins},()=>[0,0]);samples.forEach(v=>{let b=Math.max(0,Math.min(bins-1,Math.floor((v-lo)/step)));counts[b][v>r.threshold?1:0]++;});const max=Math.max(...counts.map(c=>c[0]+c[1]))*1.2;
 const c=chartBase('mean-chart',500,300,[0,max],[lo,hi],Array.from({length:5},(_,i)=>[lo+(hi-lo)*i/4,num(lo+(hi-lo)*i/4,0)]));const {svg,x,y,bottom,top}=c;
 counts.forEach(([normal,event],i)=>{const a=lo+i*step,b=a+step,w=x(b)-x(a)-1;svg.append(node('rect',{x:x(a)+.5,y:y(normal),width:w,height:bottom-y(normal),fill:'#c8d5e1'}));svg.append(node('rect',{x:x(a)+.5,y:y(normal+event),width:w,height:y(normal)-y(normal+event),fill:'#07857e'}));});
 svg.append(node('line',{x1:x(r.threshold),x2:x(r.threshold),y1:top,y2:bottom,stroke:'#b97826','stroke-width':2,'stroke-dasharray':'5 3'}));svg.append(node('line',{x1:x(r.actual_weekly_mean),x2:x(r.actual_weekly_mean),y1:top,y2:bottom,stroke:'#273744','stroke-width':2}));
 svg.append(node('text',{x:47,y:13},'Samples'));}
function currentRun(){return study.runs.find(r=>r.model===$('model-select').value&&String(r.seed??'single')===$('seed-select').value);}
function renderScenario(){const run=currentRun();if(!run)return;const r=run.records.find(r=>r.origin===$('origin-select').value);if(!r)return;const rc=['RA','RB'].includes(run.model);
 $('raw-risk').textContent=pct(r.raw_probability);$('calibrated-risk').textContent=rc?pct(r.probability):'—';$('risk-threshold').textContent=num(r.threshold);$('observed-mean').textContent=num(r.actual_weekly_mean);$('observed-event').textContent=r.event?'Event occurred':'Event did not occur';pathsChart(r);meansChart(r);
 $('scenario-caption').textContent=`Forecast issued ${r.origin}. Target period: ${r.dates[0]} to ${r.dates[6]}.`+(rc?(r.calibration_status==='fitted'?' Calibration adjusts the event probability; the sampled paths remain unchanged.':' Calibration was unavailable for this forecast; the raw probability is retained.'):'');}
function syncRuns(){const oldOrigin=$('origin-select').value,oldSeed=$('seed-select').value;const runs=study.runs.filter(r=>r.model===$('model-select').value);options('seed-select',runs.map(r=>[r.seed??'single',r.seed===null?'Single run':String(r.seed)]),oldSeed);$('seed-select').disabled=runs.length===1;const run=currentRun()??runs[0];options('origin-select',run.records.map(r=>[r.origin,r.origin]),oldOrigin);renderScenario();}
function fillStudy(r){study=r;$('study').hidden=false;$('data-rows').textContent=r.audit.rows.toLocaleString('en-US');$('data-period').textContent=`${r.audit.first_date} – ${r.audit.last_date}`;$('data-evaluation').textContent=`${r.audit.primary_origins} weeks · ${r.audit.event_count} events`;$('comparison-period').textContent=`${r.audit.evaluation_first_origin} – ${r.audit.evaluation_last_origin}`;
 const keys=['crps','energy','weekly_crps','raw_brier','brier','weekly_coverage90'];const minima=Object.fromEntries(keys.slice(0,5).map(k=>[k,Math.min(...r.summary.map(row=>row[k]))]));$('comparison-body').replaceChildren(...r.summary.map(row=>{const tr=document.createElement('tr');if(['RA','RB'].includes(row.model))tr.className='rc';const name=document.createElement('th');name.scope='row';name.textContent=row.name;tr.append(name);keys.forEach(k=>{const td=document.createElement('td');td.textContent=k==='weekly_coverage90'?pct(row[k]):num(row[k],k.includes('brier')?4:2);if(row[k]===minima[k])td.className='best';tr.append(td);});return tr;}));
 $('reference-score').textContent=`Recent 26-week event-frequency benchmark: Brier ${num(r.summary[0].reference_brier,4)}. Observed event rate: ${pct(r.summary[0].event_rate)}.`;options('model-select',r.summary.map(row=>[row.model,row.name]),'RB');syncRuns();$('study').hidden=false;$('load-status').hidden=true;}
$('model-select').addEventListener('change',syncRuns);$('seed-select').addEventListener('change',renderScenario);$('origin-select').addEventListener('change',renderScenario);
fetch('results.json').then(r=>{if(!r.ok)throw new Error('Unable to load results');return r.json();}).then(r=>{if(r.schema!=='ctii-weekly-v1')throw new Error('Unexpected result format');fillStudy(r);}).catch(()=>{$('load-status').textContent='The experiment results could not be loaded. Please reload this page.';});

window.addEventListener('resize',()=>{if(study)renderScenario();});
