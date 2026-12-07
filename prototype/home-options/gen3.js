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

const dn=(sz,sw,ctr)=>{const r=(sz-sw)/2,C=2*Math.PI*r;let o=0;const arcs=cats.map(c=>{const l=C*c[3]/100;const s=`<circle cx="${sz/2}" cy="${sz/2}" r="${r}" fill="none" stroke="${c[1]}" stroke-width="${sw}" stroke-dasharray="${l-2} ${C-l+2}" stroke-dashoffset="${C/4-o}"/>`;o+=l;return s}).join("");return `<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" role="img" aria-label="Spending split donut">${arcs}${ctr?`<text x="${sz/2}" y="${sz/2-2}" text-anchor="middle" font-family="Manrope" font-weight="800" font-size="15" fill="${D.tx}">₹16,000</text><text x="${sz/2}" y="${sz/2+14}" text-anchor="middle" font-family="Inter" font-size="10" fill="${D.mu}">spent</text>`:""}</svg>`};
const pill=`<div style="display:inline-flex;gap:6px;align-items:center;background:#1A3826;color:${D.inc};padding:6px 12px;border-radius:999px;font:600 12.5px Inter,sans-serif">▲ ₹47,000 saved in December</div>`;
const rows=(n)=>cats.slice(0,n).map((c,i)=>`<div style="display:flex;align-items:center;gap:10px;padding:11px 0;${i?`border-top:1px solid ${D.line}`:""}"><div style="width:10px;height:10px;border-radius:5px;background:${c[1]}"></div><div style="flex:1;font:600 14px Inter,sans-serif">${c[0]}</div><div style="font:500 12.5px Inter,sans-serif;color:${D.mu}">${c[3]}%</div><div style="width:70px;text-align:right;font:700 14px Manrope,sans-serif">${inr(c[2])}</div></div>`).join("");
// H: hero card, centered balance, strip inside card, donut + rows
const H=page("Home H — Card + focus",D,`${head(D)}<div style="padding:0 20px;display:flex;flex-direction:column;gap:14px">
<div style="background:${D.hero};border:1px solid #38423E;border-radius:24px;padding:20px 0 0;display:flex;flex-direction:column;align-items:center;gap:8px"><div style="font:600 12px Inter,sans-serif;color:#F1F3F0;opacity:.65">Total available balance</div><div style="display:flex;align-items:center;gap:12px">${money("#F1F3F0",44,"₹ ****")}${eye("#F1F3F0")}</div>${pill}
<div style="display:flex;width:100%;margin-top:16px;border-top:1px solid rgba(255,255,255,.14)">${[["Income",inr(63000),D.inc],["Expenses",inr(16000),D.exp],["Rate","75%",D.tx]].map((t,i)=>`<div style="flex:1;padding:14px 0 16px 16px;${i?"border-left:1px solid rgba(255,255,255,.14);":""}display:flex;flex-direction:column;gap:5px">${lbl(D,t[0])}${money(t[2],17,t[1])}</div>`).join("")}</div></div>
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px">${sub(D,"Spending mix")}${lbl(D,"December 2026")}</div>
<div style="display:flex;gap:18px;align-items:center">${dn(120,14,true)}<div style="flex:1">${rows(4)}</div></div></div>${fab(D)}${tabs(D,"Home")}`);
// I: focus top, 2x2 tiles, donut-less bars rows in card
const I=page("Home I — Focus + tiles",D,`${head(D)}<div style="padding:8px 20px 0;display:flex;flex-direction:column;align-items:center;gap:8px">${lbl(D,"Total available balance")}<div style="display:flex;align-items:center;gap:12px">${money(D.tx,46,"₹ ****")}${eye(D.mu)}</div>${pill}</div>
<div style="padding:20px 20px 0;display:grid;grid-template-columns:1fr 1fr;gap:10px">${[["Income","+"+inr(63000),D.inc],["Expenses","−"+inr(16000),D.exp],["Net savings","+"+inr(47000),D.inc],["Savings rate","75%",D.tx]].map(t=>`<div style="${card(D,"padding:13px 14px;display:flex;flex-direction:column;gap:6px")}">${lbl(D,t[0])}${money(t[2],19,t[1])}</div>`).join("")}</div>
<div style="padding:20px 20px 0"><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">${sub(D,"Spending mix")}${lbl(D,"December 2026")}</div>${split(12)}<div style="margin-top:4px">${rows(5)}</div></div>${fab(D)}${tabs(D,"Home")}`);
// J: hero card split: balance left, donut right; strip; bars
const J=page("Home J — Card + donut",D,`${head(D)}<div style="padding:0 20px;display:flex;flex-direction:column;gap:14px">
<div style="background:${D.hero};border:1px solid #38423E;border-radius:24px;padding:18px;display:flex;align-items:center;gap:12px"><div style="flex:1;display:flex;flex-direction:column;gap:8px"><div style="display:flex;align-items:center;gap:8px"><div style="font:600 12px Inter,sans-serif;color:#F1F3F0;opacity:.65">Total balance</div>${eye("#F1F3F0")}</div>${money("#F1F3F0",34,"₹ ****")}<div style="font:600 12px Inter,sans-serif;color:${D.inc}">▲ ₹47,000 saved</div></div>${dn(110,13,true)}</div>
<div style="display:flex;border-top:1px solid ${D.line};border-bottom:1px solid ${D.line}">${[["Income",inr(63000),D.inc],["Expenses",inr(16000),D.exp],["Rate","75%",D.tx]].map((t,i)=>`<div style="flex:1;padding:14px 0 14px ${i?14:0}px;${i?`border-left:1px solid ${D.line};`:""}display:flex;flex-direction:column;gap:5px">${lbl(D,t[0])}${money(t[2],18,t[1])}</div>`).join("")}</div>
<div style="display:flex;justify-content:space-between;align-items:baseline">${sub(D,"Where it went")}${lbl(D,"December 2026")}</div>
<div style="display:flex;flex-direction:column;gap:14px">${cats.map(c=>`<div><div style="display:flex;justify-content:space-between;font:600 13.5px Inter,sans-serif;margin-bottom:6px"><span>${c[0]}</span><span style="color:${D.mu};font-weight:500">${inr(c[2])} · ${c[3]}%</span></div><div style="height:6px;border-radius:3px;background:${D.s2}"><div style="width:${c[3]*2.8}%;height:6px;border-radius:3px;background:${c[1]}"></div></div></div>`).join("")}</div></div>${fab(D)}${tabs(D,"Home")}`);
const files={"Main.dc.html":H,"HomeI.dc.html":I,"HomeJ.dc.html":J};
const names={"Main.dc.html":"H · Card + focus","HomeI.dc.html":"I · Focus + tiles","HomeJ.dc.html":"J · Card + donut"};
const boards={},order=[];let x=0;
for(const [f,h] of Object.entries(files)){fs.writeFileSync("project/"+f,h);boards[f]={x,y:0,w:390,h:844,title:names[f]};order.push(f);x+=470;}
fs.writeFileSync("project/canvas.json",JSON.stringify({v:3,createdOnFiles:{v:1,at:new Date().toISOString()},title:"NITHI — Home screen design options",launch:{view:"canvas"},pages:[],boards,order,notes:{},designSystems:[]}));
