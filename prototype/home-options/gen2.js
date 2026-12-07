const fs=require('fs');
const D={bg:'#141917',s:'#1D2321',s2:'#272E2B',line:'#333B37',tx:'#F1F3F0',mu:'#9BA59F',ac:'#5CC8B0',inc:'#5BD492',exp:'#F29A82',hero:'#2A332F'};
const L={bg:'#F6F5F1',s:'#FFFFFF',s2:'#EFEEE8',line:'#E6E4DD',tx:'#111412',mu:'#6F726D',ac:'#0E5A4B',inc:'#14784A',exp:'#B9513B',hero:'#111412'};
const cats=[["Food","#E0A23B",5500,34],["Shopping","#B06FD8",4000,25],["Bills","#C9B23A",3000,19],["Transportation","#4A8FE0",2000,13],["Entertainment","#2FB59B",1500,9]];
const eye=c=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
const tabs=(P,act)=>`<div style="position:absolute;left:0;right:0;bottom:0;height:72px;background:${P.s};border-top:1px solid ${P.line};display:flex;justify-content:space-around;align-items:center">${['Home','History','Insights','Accounts'].map(n=>`<div style="font:600 11px Inter,sans-serif;color:${n===act?P.ac:P.mu};display:flex;flex-direction:column;align-items:center;gap:5px"><div style="width:20px;height:20px;border-radius:6px;border:2px solid ${n===act?P.ac:P.mu}"></div>${n}</div>`).join('')}</div>`;
const fab=P=>`<div style="position:absolute;right:20px;bottom:92px;width:56px;height:56px;border-radius:18px;background:${P.ac};display:flex;align-items:center;justify-content:center;color:${P===D?'#04211A':'#fff'};font:400 30px Inter,sans-serif">+</div>`;
const head=(P,sub)=>`<div style="padding:18px 20px 14px"><div style="font:600 40px/46px Fredoka,sans-serif;color:${P===D?'#5CC8B0':'#218372'}">nithi</div><div style="font:500 13px Inter,sans-serif;color:${P.mu}">${sub||'Monday, 7 December'}</div></div>`;
const page=(title,P,body)=>`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title><script src="./support.js"></script></head><body>
<x-dc><helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Inter:wght@400;500;600&family=Manrope:wght@700;800&display=swap"><style>body{margin:0}</style></helmet>
<div style="position:relative;width:390px;height:844px;overflow:hidden;background:${P.bg};color:${P.tx};font-family:Inter,sans-serif;box-sizing:border-box">${body}</div></x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":844}}'>
class Component extends DCLogic { renderVals(){ return {}; } }
</script></body></html>`;
const card=(P,extra='')=>`background:${P.s};border:1px solid ${P.line};border-radius:20px;${extra}`;
const lbl=(P,t,x='')=>`<div style="font:600 12px Inter,sans-serif;color:${P.mu};letter-spacing:.3px;${x}">${t}</div>`;
const money=(c,s,t)=>`<div style="font:800 ${s}px Manrope,sans-serif;letter-spacing:-.5px;color:${c}">${t}</div>`;


const inr=n=>"₹"+n.toLocaleString("en-IN");
const sub=(P,t)=>`<div style="font:700 16px Manrope,sans-serif;color:${P.tx}">${t}</div>`;
const split=(h)=>`<div style="display:flex;height:${h}px;border-radius:${h/2}px;overflow:hidden;gap:2px">${cats.map(c=>`<div style="flex:${c[2]};background:${c[1]}"></div>`).join("")}</div>`;
// E: Month card
const E=page("Home E — Month card",D,`${head(D)}<div style="padding:0 20px;display:flex;flex-direction:column;gap:12px">
<div style="${card(D,"padding:18px;display:flex;flex-direction:column;gap:6px")}"><div style="display:flex;justify-content:space-between;align-items:center">${lbl(D,"Total available balance")}${eye(D.mu)}</div>${money(D.tx,38,"₹ ****")}</div>
<div style="background:${D.hero};border:1px solid #38423E;border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:14px"><div style="display:flex;justify-content:space-between;align-items:baseline">${lbl(D,"December 2026")}<div style="font:600 12px Inter,sans-serif;color:${D.mu}">Day 7 of 31</div></div>
<div><div style="font:500 12.5px Inter,sans-serif;color:${D.mu}">Saved so far</div>${money(D.inc,34,"+₹47,000")}</div>
<div style="display:flex;height:8px;border-radius:4px;overflow:hidden;background:#38423E"><div style="width:75%;background:${D.inc}"></div></div>
<div style="display:flex;justify-content:space-between;font:500 12.5px Inter,sans-serif"><span style="color:${D.mu}">Income <b style="color:${D.tx}">${inr(63000)}</b></span><span style="color:${D.mu}">Spent <b style="color:${D.tx}">${inr(16000)}</b></span><span style="color:${D.mu}">Rate <b style="color:${D.tx}">75%</b></span></div></div>
${sub(D,"Top spending")}
<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${cats.slice(0,4).map(c=>`<div style="${card(D,"padding:14px;display:flex;flex-direction:column;gap:10px")}"><div style="width:30px;height:30px;border-radius:10px;background:${c[1]}26;display:flex;align-items:center;justify-content:center"><div style="width:10px;height:10px;border-radius:5px;background:${c[1]}"></div></div><div><div style="font:600 13px Inter,sans-serif;color:${D.mu}">${c[0]}</div>${money(D.tx,18,inr(c[2]))}</div></div>`).join("")}</div></div>${fab(D)}${tabs(D,"Home")}`);
// F: Statement (editorial)
const F=page("Home F — Statement",D,`${head(D)}<div style="padding:12px 20px 0;display:flex;flex-direction:column;gap:4px">${lbl(D,"Total available balance")}<div style="display:flex;align-items:center;gap:12px">${money(D.tx,48,"₹ ****")}${eye(D.mu)}</div></div>
<div style="margin:22px 20px 0;padding:18px 0;border-top:1px solid ${D.line};border-bottom:1px solid ${D.line};font:500 19px/1.5 Manrope,sans-serif;color:${D.mu}">In December you earned <b style="color:${D.inc}">${inr(63000)}</b>, spent <b style="color:${D.exp}">${inr(16000)}</b> and kept <b style="color:${D.tx}">75%</b>.</div>
<div style="margin:0 20px;display:flex;gap:10px;padding-top:16px">${[["Daily average",inr(2286)],["Biggest spend","Food"],["Days left","24"]].map(t=>`<div style="flex:1;${card(D,"padding:12px;display:flex;flex-direction:column;gap:6px")}">${lbl(D,t[0],"font-size:11px")}<div style="font:700 15px Manrope,sans-serif">${t[1]}</div></div>`).join("")}</div>
<div style="padding:22px 20px 0">${split(12)}<div style="margin-top:6px">${cats.map((c,i)=>`<div style="display:flex;align-items:center;gap:10px;padding:12px 0;${i?`border-top:1px solid ${D.line}`:""}"><div style="width:10px;height:10px;border-radius:5px;background:${c[1]}"></div><div style="flex:1;font:600 14.5px Inter,sans-serif">${c[0]}</div><div style="font:500 12.5px Inter,sans-serif;color:${D.mu}">${c[3]}%</div><div style="width:72px;text-align:right;font:700 14.5px Manrope,sans-serif">${inr(c[2])}</div></div>`).join("")}</div></div>${fab(D)}${tabs(D,"Home")}`);
// G: Colour hero panel
const G=page("Home G — Colour hero",D,`<div style="background:${D.ac};color:#04211A;border-radius:0 0 32px 32px;padding:18px 20px 26px;display:flex;flex-direction:column;gap:4px"><div style="font:600 40px/46px Fredoka,sans-serif">nithi</div><div style="font:500 13px Inter,sans-serif;opacity:.75">Monday, 7 December</div><div style="margin-top:22px;display:flex;justify-content:space-between;align-items:center"><div style="font:600 12px Inter,sans-serif;opacity:.7">Total available balance</div>${eye("#04211A")}</div>${money("#04211A",44,"₹ ****")}</div>
<div style="margin:-22px 20px 0;display:flex;background:${D.s};border:1px solid ${D.line};border-radius:20px;box-shadow:0 8px 24px rgba(0,0,0,.35)">${[["Income",inr(63000),D.inc],["Spent",inr(16000),D.exp],["Saved","75%",D.tx]].map((t,i)=>`<div style="flex:1;padding:14px 12px;${i?`border-left:1px solid ${D.line};`:""}display:flex;flex-direction:column;gap:5px">${lbl(D,t[0])}${money(t[2],16,t[1])}</div>`).join("")}</div>
<div style="padding:24px 20px 0;display:flex;flex-direction:column;gap:14px"><div style="display:flex;justify-content:space-between;align-items:baseline">${sub(D,"Spending mix")}${lbl(D,"December 2026")}</div>${split(14)}
<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 16px">${cats.map(c=>`<div style="display:flex;align-items:center;gap:8px"><div style="width:10px;height:10px;border-radius:5px;background:${c[1]}"></div><div style="flex:1;font:600 13.5px Inter,sans-serif">${c[0]}</div><div style="font:500 12.5px Inter,sans-serif;color:${D.mu}">${c[3]}%</div></div>`).join("")}</div></div>${fab(D)}${tabs(D,"Home")}`);
const files={"Main.dc.html":E,"HomeF.dc.html":F,"HomeG.dc.html":G};
const names={"Main.dc.html":"E · Month card","HomeF.dc.html":"F · Statement","HomeG.dc.html":"G · Colour hero"};
const boards={},order=[];let x=0;
for(const [f,h] of Object.entries(files)){fs.writeFileSync("project/"+f,h);boards[f]={x,y:0,w:390,h:844,title:names[f]};order.push(f);x+=470;}
fs.writeFileSync("project/canvas.json",JSON.stringify({v:3,createdOnFiles:{v:1,at:new Date().toISOString()},title:"NITHI — Home screen design options",launch:{view:"canvas"},pages:[],boards,order,notes:{},designSystems:[]}));
