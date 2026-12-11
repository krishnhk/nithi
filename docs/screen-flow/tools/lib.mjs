import puppeteer from 'puppeteer-core';
import fs from 'fs';
export const W=390,H=844;
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function launch(){ return puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-sandbox']}); }
export async function newPage(b,{w=W,h=H}={}){ const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:w,height:h,deviceScaleFactor:2}); p.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,150))); return p; }
// find a visible element by text / aria-label, return its rect (clickable ancestor preferred)
export async function rect(p,spec){
  return p.evaluate((spec)=>{
    const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&r.bottom>0&&r.top<innerHeight;};
    let c=[];
    if(spec.label) c=[...document.querySelectorAll('[aria-label]')].filter(e=>spec.exact===false?e.getAttribute('aria-label').startsWith(spec.label):e.getAttribute('aria-label')===spec.label);
    else if(spec.text) c=[...document.querySelectorAll('div,span')].filter(e=>e.children.length===0&&(e.textContent||'').trim()===spec.text||(spec.sub&&(e.textContent||'').trim()===spec.text));
    else if(spec.at) return {x:spec.at[0],y:spec.at[1],w:spec.at[2],h:spec.at[3]};
    c=c.filter(vis);
    const i=spec.nth??0; let e=i<0?c[c.length+i]:c[i]; if(!e) return null;
    if(spec.text){ const a=e.closest('[role=button],[role=radio],[role=switch],[tabindex="0"],a'); if(a&&vis(a)&&!spec.own) e=a; }
    const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height};
  },spec);
}
export async function tap(p,spec,wait=900){ const r=await rect(p,spec); if(!r) throw new Error('not found '+JSON.stringify(spec)); await p.mouse.click(r.x+r.w/2,r.y+r.h/2); await sleep(wait); }
export async function texts(p){ return p.evaluate(()=>[...document.querySelectorAll('div,span')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.getBoundingClientRect().width>0).map(e=>e.textContent.trim()).slice(0,60)); }
export const meta=fs.existsSync('shots/meta.json')?JSON.parse(fs.readFileSync('shots/meta.json','utf8')):[];
export async function cap(p,id,name,hl=[],{note='',log=false,flow=''}={}){
  const hs=[]; for(const h of hl){ const r=await rect(p,h); if(r) hs.push(r); else console.log('  hl missing',id,JSON.stringify(h)); }
  await p.screenshot({path:`shots/${id}.jpg`,type:'jpeg',quality:88});
  const i=meta.findIndex(m=>m.id===id); const rec={id,name,hl:hs,note,flow}; if(i>=0) meta[i]=rec; else meta.push(rec);
  fs.writeFileSync('shots/meta.json',JSON.stringify(meta,null,1));
  console.log('cap',id,name); if(log) console.log('   ',(await texts(p)).join(' | ').slice(0,500));
}
export const seed=()=>{
  const iso=(d)=>d; const T=(id,type,amount,date,time,title,cat,acc,extra={})=>({id,type,amount,date,time,title,categoryId:cat,accountId:acc,toAccountId:null,note:'',...extra});
  const txns=[
   T('t1','income',85000,'2026-12-01','09:30','December salary','c-salary','a-hdfc'),
   T('t2','income',12000,'2026-12-05','18:10','Logo design project','c-freelance','a-hdfc'),
   T('t3','expense',1850,'2026-12-10','20:15','Dinner at Barbeque Nation','c-food','a-hdfc'),
   T('t4','expense',320,'2026-12-10','08:40','Morning coffee and snacks','c-food','a-cash'),
   T('t5','expense',640,'2026-12-09','19:00','Uber to airport','c-transport','a-hdfc'),
   T('t6','expense',2999,'2026-12-08','13:20','Running shoes','c-shopping','a-hdfc'),
   T('t7','expense',1499,'2026-12-07','10:05','Electricity bill','c-bills','a-hdfc'),
   T('t8','expense',699,'2026-12-06','21:30','Movie tickets','c-ent','a-cash'),
   T('t9','expense',1250,'2026-12-04','14:00','Groceries','c-food','a-cash'),
   T('t10','expense',899,'2026-12-03','11:00','Internet bill','c-bills','a-hdfc'),
   T('t11','expense',1900,'2026-12-02','17:45','Weekend lunch','c-food','a-hdfc'),
   T('t12','transfer',5000,'2026-12-02','12:00','Cash withdrawal',null,'a-hdfc',{toAccountId:'a-cash'}),
   T('t13','income',85000,'2026-11-01','09:30','November salary','c-salary','a-hdfc'),
   T('t14','expense',4200,'2026-11-12','12:00','Groceries','c-food','a-hdfc'),
   T('t15','expense',3100,'2026-11-20','16:00','Shopping','c-shopping','a-hdfc'),
   T('t16','expense',2200,'2026-10-18','16:00','Bills','c-bills','a-hdfc'),
   T('t17','expense',1800,'2026-09-18','16:00','Fuel','c-transport','a-hdfc'),
  ];
  return {state:{
    people:[{id:'p-arun',name:'Arun'},{id:'p-meera',name:'Meera'}],
    ledger:[{id:'l1',personId:'p-arun',amount:925,label:'Dinner at Barbeque Nation',date:'2026-12-10',kind:'split',meta:'',txId:'t3'},{id:'l2',personId:'p-meera',amount:-450,label:'Borrowed for cab',date:'2026-12-06',kind:'loan',meta:''}],
    accounts:[{id:'a-cash',name:'Cash',type:'Cash',institution:'',icon:'mc:cash',color:'#E3920F',opening:2000,archived:false},{id:'a-hdfc',name:'HDFC Savings',type:'Savings account',institution:'HDFC Bank',icon:'mc:bank',color:'#3B82E8',opening:40000,archived:false},{id:'a-wallet',name:'Paytm Wallet',type:'Digital wallet',institution:'Paytm',icon:'mc:wallet-outline',color:'#64748B',opening:1500,archived:false}],
    txns, goals:[], budgets:[{id:'b1',month:'2026-12',categoryId:'c-food',amount:6000},{id:'b2',month:'2026-12',categoryId:'c-shopping',amount:5000},{id:'b3',month:'2026-12',categoryId:'c-bills',amount:2000}],
    notices:[{id:'n1',title:'Arun owes you ₹925',body:'From Dinner at Barbeque Nation',at:new Date().toISOString(),read:false,kind:'owed',personId:'p-arun'}],
    settings:{theme:'light',dateFormat:'DD MMM YYYY',weekStart:'Mon',defaultAccountId:'a-hdfc',reminderOn:false,reminderTime:'21:00',upiId:'harikrishnan@okhdfc',onboarded:true}
  },version:7};
};
export async function openSeeded(p,mod){ const s=seed(); if(mod) mod(s.state); await p.evaluateOnNewDocument(j=>{ if(!sessionStorage.getItem('seeded')){ localStorage.setItem('nithi-data',j); sessionStorage.setItem('seeded','1'); } },JSON.stringify(s)); await p.goto('http://localhost:8099',{waitUntil:'networkidle2',timeout:180000}); await sleep(4500); }
