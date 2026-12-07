const fs=require('fs');
const D={bg:'#141917',s:'#1D2321',s2:'#272E2B',line:'#333B37',tx:'#F1F3F0',mu:'#9BA59F',ac:'#5CC8B0',hero:'#2A332F',hl:'#38423E',inc:'#5ED99A',exp:'#F29A86'};
const CATS=[{n:'Food',v:5500,p:34,c:'#D18B2C'},{n:'Shopping',v:4000,p:25,c:'#9B5DB5'},{n:'Bills',v:3000,p:19,c:'#8A7D2B'},{n:'Transport',v:2000,p:13,c:'#2E6DB4'},{n:'Entertainment',v:1500,p:9,c:'#2A9D8F'}];
const INC=[{n:'Salary',v:60000,c:'#5ED99A'},{n:'Interest',v:3000,c:'#4A8FE0'}];
const R_=n=>'₹'+n.toLocaleString('en-IN');
const F=(w,s,f='Inter')=>`font:${w} ${s}px ${f},sans-serif`;
const lbl=(t,x='')=>`<div style="${F(600,12)};color:${D.mu};letter-spacing:.3px;${x}">${t}</div>`;
const money=(c,s,t,x='')=>`<div style="${F(800,s,'Manrope')};letter-spacing:-.6px;color:${c};${x}">${t}</div>`;
const card=(x='')=>`background:${D.s};border:1px solid ${D.line};border-radius:20px;${x}`;
const h=(t,r='')=>`<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="${F(700,16,'Manrope')}">${t}</div>${r}</div>`;
const tabs=()=>`<div style="position:absolute;left:0;right:0;bottom:0;height:70px;background:${D.s};border-top:1px solid ${D.line};display:flex;justify-content:space-around;align-items:center">${['Home','History','Insights','Accounts','Settings'].map(n=>`<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div style="width:54px;height:30px;border-radius:15px;background:${n==='Insights'?'#243A34':'transparent'};display:flex;align-items:center;justify-content:center"><div style="width:18px;height:18px;border-radius:5px;border:2px solid ${n==='Insights'?D.ac:D.mu}"></div></div><div style="${F(600,11)};color:${n==='Insights'?D.tx:D.mu}">${n}</div></div>`).join('')}</div>`;
const top=()=>`<div style="padding:14px 20px 12px;border-bottom:1px solid ${D.line};${F(800,26,'Manrope')};letter-spacing:-.8px">Insights</div>
<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 20px 0"><div style="display:flex;align-items:center;gap:14px;${F(700,20,'Manrope')}"><span style="color:${D.mu}">‹</span>Dec 2026<span style="color:${D.mu}">›</span></div><div style="${F(600,14)};color:${D.ac}">Month ⌄</div></div>`;
const page=(title,body)=>`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title><script src="./support.js"></script></head><body>
<x-dc><helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@700;800&display=swap"><style>body{margin:0}</style></helmet>
<div style="position:relative;width:390px;height:844px;overflow:hidden;background:${D.bg};color:${D.tx};font-family:Inter,sans-serif;box-sizing:border-box">${top()}<div style="padding:0 20px">${body}</div>${tabs()}</div></x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script></body></html>`;
// ring: rounded segments with gaps, same maths as the app
const ring=(size,sw,items,center,gapExtra=5)=>{const R=(size-sw)/2-2,C=2*Math.PI*R,G=sw+gapExtra,tot=items.reduce((a,b)=>a+b.v,0);let o=0;
 const segs=items.map(it=>{const sh=it.v/tot*C,st=o;o+=sh;const len=Math.max(.5,sh-G);return `<circle cx="${size/2}" cy="${size/2}" r="${R}" fill="none" stroke="${it.c}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${C/4-(st+G/2)}"/>`}).join('');
 return `<div style="position:relative;width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${R}" fill="none" stroke="${D.s2}" stroke-width="${sw}"/>${segs}</svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px">${center}</div></div>`};
const ringCenter=`${lbl('Spent','font-size:12px')}${money(D.tx,28,'₹16,000')}${lbl('5 categories')}`;
const row=(c,i,bar)=>`<div style="padding:13px 0;${i?`border-top:1px solid ${D.line}`:''}"><div style="display:flex;align-items:center;gap:12px"><div style="width:10px;height:10px;border-radius:5px;background:${c.c};flex:none"></div><div style="flex:1;${F(600,15)}">${c.n}</div><div style="${F(500,13)};color:${D.mu}">${c.p}%</div><div style="${F(700,15,'Manrope')};min-width:70px;text-align:right">${R_(c.v)}</div></div>${bar?`<div style="height:5px;border-radius:3px;background:${D.s2};margin-top:10px"><div style="width:${c.p*100/34}%;height:100%;border-radius:3px;background:${c.c}"></div></div>`:''}</div>`;
const list=(bar)=>CATS.map((c,i)=>row(c,i,bar)).join('');
const V=[];
// 1 Hero + ring
V.push(['Hero + ring',`<div style="margin-top:14px;background:${D.hero};border:1px solid ${D.hl};border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:14px">
<div>${lbl('Net savings','opacity:.7')}${money(D.inc,36,'+₹47,000','margin-top:4px')}<div style="${F(500,13)};color:${D.mu};margin-top:2px">75% of income saved</div></div>
<div style="display:flex;border-top:1px solid ${D.hl};padding-top:14px"><div style="flex:1">${lbl('Income')}${money(D.inc,18,'+₹63,000','margin-top:4px')}</div><div style="flex:1;border-left:1px solid ${D.hl};padding-left:16px">${lbl('Expenses')}${money(D.exp,18,'−₹16,000','margin-top:4px')}</div></div></div>
<div style="margin-top:20px">${h('Where it went')}</div><div style="display:flex;justify-content:center;padding:14px 0 4px">${ring(190,14,CATS,ringCenter)}</div><div>${list(false)}</div>`]);
// 2 Gauge
const gx=(a)=>{const r=84,cx=110,cy=104;return [cx-r*Math.cos(a),cy-r*Math.sin(a)]};
const ga=Math.PI*0.75,[ex,ey]=gx(Math.PI-ga);
V.push(['Savings gauge',`<div style="display:flex;flex-direction:column;align-items:center;padding-top:14px"><svg width="220" height="124" viewBox="0 0 220 124"><path d="M26 104 A84 84 0 0 1 194 104" fill="none" stroke="${D.s2}" stroke-width="16" stroke-linecap="round"/><path d="M26 104 A84 84 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${D.inc}" stroke-width="16" stroke-linecap="round"/></svg>
<div style="margin-top:-62px;display:flex;flex-direction:column;align-items:center;gap:2px">${money(D.tx,34,'75%')}${lbl('of income saved')}</div>
<div style="margin-top:22px;text-align:center">${lbl('Net savings')}${money(D.inc,28,'+₹47,000','margin-top:2px')}</div></div>
<div style="${card('padding:16px;margin-top:18px;display:flex;flex-direction:column;gap:14px')}">${[['Income',63000,100,D.inc],['Expenses',16000,25,D.exp]].map(([n,v,p,c])=>`<div><div style="display:flex;justify-content:space-between;margin-bottom:7px"><div style="${F(600,13)};color:${D.mu}">${n}</div><div style="${F(700,15,'Manrope')};color:${c}">${R_(v)}</div></div><div style="height:8px;border-radius:4px;background:${D.s2}"><div style="width:${p}%;height:100%;border-radius:4px;background:${c}"></div></div></div>`).join('')}</div>
<div style="margin-top:20px">${h('Where it went','<div style="'+F(600,13)+';color:'+D.mu+'">₹16,000</div>')}</div><div>${list(true)}</div>`]);
// 3 Stacked bar
V.push(['Stacked bar',`<div style="padding-top:18px">${lbl('Net savings')}${money(D.inc,38,'+₹47,000','margin-top:4px')}<div style="${F(500,13)};color:${D.mu};margin-top:2px">75% of income saved</div></div>
<div style="display:flex;margin-top:18px;border-top:1px solid ${D.line};border-bottom:1px solid ${D.line}"><div style="flex:1;padding:14px 0">${lbl('Income')}${money(D.inc,18,'+₹63,000','margin-top:4px')}</div><div style="flex:1;padding:14px 0 14px 18px;border-left:1px solid ${D.line}">${lbl('Expenses')}${money(D.exp,18,'−₹16,000','margin-top:4px')}</div></div>
<div style="margin-top:22px">${h('Where it went','<div style="'+F(600,13)+';color:'+D.mu+'">₹16,000</div>')}</div>
<div style="display:flex;height:16px;gap:3px;margin:14px 0 6px">${CATS.map(c=>`<div style="flex:${c.v};background:${c.c};border-radius:6px"></div>`).join('')}</div>
<div>${list(false)}</div>`]);
// 4 KPI tiles + ring card
V.push(['KPI tiles + legend',`<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px"><div style="${card('padding:14px 16px')}">${lbl('Income')}${money(D.inc,20,'+₹63,000','margin-top:6px')}</div><div style="${card('padding:14px 16px')}">${lbl('Expenses')}${money(D.exp,20,'−₹16,000','margin-top:6px')}</div></div>
<div style="${card('padding:16px;margin-top:10px')}"><div style="display:flex;justify-content:space-between;align-items:baseline">${lbl('Net savings')}<div style="${F(700,13)};color:${D.inc}">75% saved</div></div>${money(D.inc,32,'+₹47,000','margin-top:4px')}<div style="height:8px;border-radius:4px;background:${D.s2};margin-top:12px"><div style="width:75%;height:100%;border-radius:4px;background:${D.inc}"></div></div></div>
<div style="${card('padding:18px 16px;margin-top:10px')}">${h('Where it went')}<div style="display:flex;align-items:center;gap:16px;margin-top:14px">${ring(140,12,CATS,`${money(D.tx,20,'₹16k')}${lbl('spent')}`,4)}<div style="flex:1;display:flex;flex-direction:column;gap:9px">${CATS.map(c=>`<div style="display:flex;align-items:center;gap:8px"><div style="width:8px;height:8px;border-radius:4px;background:${c.c}"></div><div style="flex:1;${F(600,13)}">${c.n}</div><div style="${F(500,12.5)};color:${D.mu}">${c.p}%</div></div>`).join('')}</div></div></div>`]);
// 5 Treemap
V.push(['Category blocks',`<div style="padding-top:16px;display:flex;justify-content:space-between;align-items:flex-end"><div>${lbl('Net savings')}${money(D.inc,32,'+₹47,000','margin-top:4px')}</div><div style="display:inline-flex;gap:4px;align-items:center;background:${D.inc};color:#06241A;${F(700,13)};padding:6px 12px;border-radius:999px">↗ 75%</div></div>
<div style="display:flex;margin-top:14px;padding:12px 0;border-top:1px solid ${D.line};border-bottom:1px solid ${D.line}"><div style="flex:1">${lbl('Income')}${money(D.inc,16,'+₹63,000','margin-top:3px')}</div><div style="flex:1">${lbl('Expenses')}${money(D.exp,16,'−₹16,000','margin-top:3px')}</div></div>
<div style="margin-top:20px">${h('Where it went')}</div>
<div style="display:grid;grid-template-columns:1.25fr 1fr;grid-template-rows:118px 82px 82px;gap:6px;margin-top:12px">
${CATS.map((c,i)=>{const pos=['grid-column:1;grid-row:1/3;','grid-column:2;grid-row:1;','grid-column:2;grid-row:2;','grid-column:1;grid-row:3;','grid-column:2;grid-row:3;'][i];return `<div style="${pos}background:${c.c}33;border:1px solid ${c.c}66;border-radius:16px;padding:12px;display:flex;flex-direction:column;justify-content:space-between"><div style="${F(600,13)};color:${c.c}">${c.n}</div><div><div style="${F(800,i===0?22:16,'Manrope')}">${R_(c.v)}</div><div style="${F(500,12)};color:${D.mu}">${c.p}%</div></div></div>`}).join('')}</div>`]);
// 6 Weekly trend + top list
const W=[['1–7',3200],['8–14',5100],['15–21',2900],['22–28',3600],['29–31',1200]],mx=5100;
V.push(['Weekly trend',`<div style="padding-top:16px;display:flex;justify-content:space-between;align-items:flex-end"><div>${lbl('Net savings')}${money(D.inc,32,'+₹47,000','margin-top:4px')}<div style="${F(500,13)};color:${D.mu};margin-top:2px">75% of income saved</div></div></div>
<div style="${card('padding:16px;margin-top:16px')}">${h('Spending by week','<div style="'+F(600,13)+';color:'+D.mu+'">₹16,000</div>')}<div style="display:flex;align-items:flex-end;gap:10px;height:120px;margin-top:14px">${W.map(([k,v],i)=>`<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;justify-content:flex-end;height:100%"><div style="${F(600,11)};color:${i===1?D.tx:D.mu}">${(v/1000).toFixed(1)}k</div><div style="width:100%;height:${v/mx*78}px;border-radius:8px;background:${i===1?D.ac:D.s2}"></div><div style="${F(500,11)};color:${D.mu}">${k}</div></div>`).join('')}</div></div>
<div style="margin-top:18px">${h('Top categories')}</div><div>${CATS.slice(0,4).map((c,i)=>row(c,i,true)).join('')}</div>`]);
const names=['Ins1','Ins2','Ins3','Ins4','Ins5','Ins6'],boards={};
V.forEach(([t,b],i)=>{fs.writeFileSync(`project/${names[i]}.dc.html`,page('Insights — '+t,b));boards[`${names[i]}.dc.html`]={x:(i%3)*470,y:Math.floor(i/3)*964,w:390,h:844,title:`${i+1} · ${t}`,is_interactive:false}});
fs.writeFileSync('project/canvas.json',JSON.stringify({v:3,createdOnFiles:{v:1,at:new Date().toISOString()},title:'NITHI — Insights screen redesign',launch:{view:'canvas'},pages:[],boards,order:names.map(n=>n+'.dc.html'),notes:{},designSystems:[]}));
console.log('ok',V.length);
