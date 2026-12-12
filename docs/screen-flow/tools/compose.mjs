import fs from 'fs'; import path from 'path'; import puppeteer from 'puppeteer-core';
import {SECTIONS} from './layout.mjs';
const meta=Object.fromEntries(JSON.parse(fs.readFileSync('shots/meta.json','utf8')).map(m=>[m.id,m]));
const OUT=process.argv[2]; fs.mkdirSync(OUT,{recursive:true});
const RED='#e60000', BG='#dcdcdc', PX=340, PY=640, S=0.5, LM=70;
const P=[]; // primitives
const sec=[]; let y=300; let maxCol=0;
const geo=(n,top)=>{ const [id,r,c,span]=n; const m=meta[id]; const land=!!span; const sw=land?422:195, sh=land?195:422;
  const w=land?sw+76:sw+20, h=land?sh+24:sh+84; const x=LM+c*PX, yy=top+r*PY+(land?60:0);
  const sx=x+(land?38:10), sy=yy+(land?12:38); return {id,r,c,x,y:yy,w,h,sx,sy,sw,sh,land,m}; };
const hlAbs=(g,i)=>{ const h=g.m.hl[i]; return h?{x:g.sx+h.x*S,y:g.sy+h.y*S,w:h.w*S,h:h.h*S}:null; };
let page=0;
// header
P.push({t:'text',x:LM,y:40,w:900,text:'NITHI mobile app screen flow',size:64,weight:300,color:'#222'});
P.push({t:'text',x:LM,y:128,w:1200,text:'Screens captured from the running app (Expo web build at 390 x 844, sample data, light theme except first-run onboarding), refreshed 12 Dec 2026. Every arrow is a real tap or navigation found in the code and exercised in the build.',size:20,color:'#444'});
// legend
const LY=190;
P.push({t:'line',pts:[[LM,LY+20],[LM+90,LY+20]],dash:false}); P.push({t:'text',x:LM+100,y:LY+8,w:260,text:'Tap that navigates to the next screen',size:16,color:'#222'});
P.push({t:'line',pts:[[LM+420,LY+20],[LM+510,LY+20]],dash:true}); P.push({t:'text',x:LM+520,y:LY+8,w:380,text:'Conditional, error, optional or gesture path',size:16,color:'#222'});
P.push({t:'rect',x:LM+930,y:LY+4,w:46,h:30,r:6,fill:'none',stroke:RED,sw:3}); P.push({t:'text',x:LM+990,y:LY+8,w:260,text:'Tapped control',size:16,color:'#222'});
P.push({t:'circle',x:LM+1180,y:LY+2,d:34,fill:RED,text:'1',color:'#fff'}); P.push({t:'text',x:LM+1224,y:LY+8,w:300,text:'Step number (restarts per flow)',size:16,color:'#222'});
P.push({t:'rect',x:LM,y:LY+52,w:2380,h:1,r:0,fill:'#b8b8b8',stroke:'none',sw:0});
for(const s of SECTIONS){
  const top=y; const gs=s.nodes.map(n=>geo(n,top+130)); const byId=Object.fromEntries(gs.map(g=>[g.id,g]));
  const rows=Math.max(...s.nodes.map(n=>n[1]))+1; const height=130+rows*PY+10;
  P.push({t:'text',x:LM,y:top+10,w:1800,text:s.title,size:40,weight:400,color:'#222'});
  P.push({t:'rect',x:LM,y:top+72,w:2380,h:1,r:0,fill:'#b8b8b8',stroke:'none',sw:0});
  gs.forEach((g,i)=>{ maxCol=Math.max(maxCol,g.c+(g.land?2:0));
    P.push({t:'rect',x:g.x,y:g.y,w:g.w,h:g.h,r:g.land?24:30,fill:'#fff',stroke:'#9a9a9a',sw:2});
    if(g.land) P.push({t:'circle',x:g.x+g.w-34,y:g.y+g.h/2-14,d:28,fill:'#fff',stroke:'#9a9a9a'}); else { P.push({t:'circle',x:g.x+g.w/2-14,y:g.y+g.h-42,d:28,fill:'#fff',stroke:'#9a9a9a'}); P.push({t:'rect',x:g.x+g.w/2-18,y:g.y+17,w:36,h:5,r:3,fill:'#cfcfcf',stroke:'none',sw:0}); }
    P.push({t:'img',x:g.sx,y:g.sy,w:g.sw,h:g.sh,id:g.id});
    g.m.hl.forEach((_,k)=>{ const a=hlAbs(g,k); P.push({t:'rect',x:a.x-3,y:a.y-3,w:a.w+6,h:a.h+6,r:8,fill:'none',stroke:RED,sw:2.5}); });
    P.push({t:'circle',x:g.x-6,y:g.y-20,d:34,fill:RED,text:String(i+1),color:'#fff'});
    P.push({t:'text',x:g.x-10,y:g.y+g.h+10,w:g.w+20,text:g.m.name,size:15,weight:600,color:'#222',align:'center'});
    P.push({t:'text',x:g.x-10,y:g.y+g.h+30,w:g.w+20,text:g.id,size:12,color:'#777',align:'center'});
  });
  for(const [id,text] of s.entries||[]){ const g=byId[id]; P.push({t:'text',x:g.x+34,y:g.y-26,w:g.w+120,text:'▶ '+text,size:13,weight:600,color:RED}); }
  const used={};
  for(const [a,b,hi,label,st] of s.edges){
    const g=byId[a], t=byId[b], h=hi>=0?hlAbs(g,hi):null; const dash=st==='dot';
    const sy0=h?h.y+h.h/2:g.y+g.h*0.45, sx0=h?h.x+h.w+3:g.x+g.w;
    const adj=t.r===g.r&&t.c===g.c+(g.land?2:1)&&!t.land;
    const key=g.r+'-'+(g.r<t.r?'d':'u'); used[key]=(used[key]||0)+1; const off=(used[key]-1)*22;
    let pts, lab;
    if(adj||(t.r===g.r&&t.c===g.c+1)){ const gx=g.x+g.w+(PX-g.w)/2, ty=t.sy+110+off; pts=[[sx0,sy0],[gx,sy0],[gx,ty],[t.x-2,ty]]; lab=Math.abs(ty-sy0)>50?[gx,(sy0+ty)/2]:[gx,Math.min(sy0,ty)-26]; }
    else if(t.r>g.r){ const cy=g.y+g.h+58+off, ex=g.x+g.w+22+off; const tx=t.x+t.w/2+(off?off/2:0); pts=[[sx0,sy0],[ex,sy0],[ex,cy],[tx,cy],[tx,t.y-8]]; lab=[(ex+tx)/2,cy]; if(Math.abs(ex-tx)<40) lab=[ex+60,cy+14]; }
    else { const cy=g.y-34-off, ex=g.x+g.w+22+off; const tx=t.x+t.w/2; pts=[[sx0,sy0],[ex,sy0],[ex,cy],[tx,cy],[tx,t.y-8]]; lab=[(ex+tx)/2,cy]; }
    P.push({t:'line',pts,dash}); if(label) P.push({t:'text',x:lab[0]-62,y:lab[1]-(label.length>26?22:10),w:124,text:label,size:12.5,weight:600,color:RED,align:'center',bg:BG});
  }
  for(const [r,c,text] of s.notes||[]){ P.push({t:'rect',x:LM+c*PX+4,y:top+130+r*PY+44,w:9,h:9,r:5,fill:'#222',stroke:'none',sw:0}); P.push({t:'text',x:LM+c*PX+22,y:top+130+r*PY+36,w:270,text,size:14,color:'#222'}); }
  sec.push({title:s.title,top,height}); y+=height+30;
}
// not-verified block
P.push({t:'text',x:LM,y:y+10,w:1800,text:'Not Verified / not captured',size:40,weight:400,color:'#222'});
P.push({t:'rect',x:LM,y:y+72,w:2380,h:1,r:0,fill:'#b8b8b8',stroke:'none',sw:0});
const NV=['Restore a backup (Welcome) and Import data (Settings): open the phone file picker, which the web build cannot drive.','Share on WhatsApp (Remind) and Export data (Settings): hand off to the OS share sheet.','"Add an account first" popup: needs an install with no active account; the Cash account always exists here.','"Can\'t remove category" popup: only reachable for a custom category that has transactions.','Yearly graph by rotation: native only. Captured by opening /yearly in a landscape window.','Daily-reminder time picker and theme switch in Settings, and Edit category after save: not walked through.','The 15 minute re-lock after leaving the app: logic only, the lock screen was captured by reloading the page.','Real device behaviour (notification permission, OS notification taps, Android back button) was not run.'];
NV.forEach((t,i)=>P.push({t:'text',x:LM+20,y:y+100+i*34,w:2100,text:'•  '+t,size:18,color:'#222'}));
y+=100+NV.length*34+60;
const W=LM*2+(Math.max(maxCol,6)+1)*PX, H=y;
fs.writeFileSync(OUT+'/prims.json',JSON.stringify({W,H,P,sec}));
// ---------- HTML
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const shots=path.resolve('shots').split(path.sep).join('/');
let h=`<!doctype html><meta charset=utf8><style>body{margin:0;background:${BG};font-family:Helvetica,Arial,sans-serif;width:${W}px;height:${H}px;position:relative;overflow:hidden}div,img{position:absolute;box-sizing:border-box}svg{position:absolute;left:0;top:0}</style><body>`;
let chips='';
let svg=`<svg width="${W}" height="${H}"><defs><marker id="a" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L10,5 L0,10 z" fill="${RED}"/></marker></defs>`;
for(const p of P){
 if(p.t==='rect') h+=`<div style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;border-radius:${p.r}px;background:${p.fill==='none'?'transparent':p.fill};${p.stroke!=='none'?`border:${p.sw||1}px solid ${p.stroke}`:''}"></div>`;
 else if(p.t==='img') h+=`<img src="file:///${shots}/${p.id}.jpg" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;border-radius:3px">`;
 else if(p.t==='circle') h+=`<div style="left:${p.x}px;top:${p.y}px;width:${p.d}px;height:${p.d}px;border-radius:50%;background:${p.fill};${p.stroke?`border:2px solid ${p.stroke};`:''}color:${p.color||'#000'};font:700 ${p.d*0.5}px Helvetica;display:flex;align-items:center;justify-content:center">${p.text?esc(p.text):''}</div>`;
 else if(p.t==='text'&&p.bg) chips+=`<div style="left:${p.x}px;top:${p.y}px;width:${p.w}px;font-size:${p.size}px;font-weight:${p.weight||400};color:${p.color};text-align:center;line-height:1.2;"><span style="background:${p.bg};padding:1px 3px;box-decoration-break:clone;-webkit-box-decoration-break:clone">${esc(p.text)}</span></div>`;
 else if(p.t==='text') h+=`<div style="left:${p.x}px;top:${p.y}px;width:${p.w}px;font-size:${p.size}px;font-weight:${p.weight||400};color:${p.color};text-align:${p.align||'left'};line-height:1.25;${p.bg?`background:${p.bg};padding:1px 2px;`:''}">${esc(p.text)}</div>`;
 else if(p.t==='line') svg+=`<polyline points="${p.pts.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${RED}" stroke-width="2.5" ${p.dash?'stroke-dasharray="3 7" stroke-linecap="round"':''} stroke-linejoin="round" ${p.pts.length>2||Math.abs(p.pts[1][0]-p.pts[0][0])>20?'marker-end="url(#a)"':''}/>`;
}
// svg drawn above shots but below chips: place svg before text chips by splitting
const html=h+svg+'</svg>'+chips+'</body>';
fs.writeFileSync(OUT+'/flow.html',html);
console.log('W',W,'H',H,'sections',sec.length);
