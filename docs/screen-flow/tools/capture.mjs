import {launch,newPage,cap,tap,rect,sleep,openSeeded,texts,meta} from './lib.mjs';
import fs from 'fs';
const b=await launch();
const only=process.argv[2];
const fresh=async(mod)=>{const p=await newPage(b); await openSeeded(p,mod); return p;};
const A=(l)=>({label:l}), AP=(l)=>({label:l,exact:false}), X=(t,o={})=>({text:t,...o});
const type=async(p,spec,txt)=>{await tap(p,spec,300); await p.keyboard.type(txt,{delay:20}); await sleep(300);};
const back=async(p)=>{await tap(p,A('Back'),700);};
const flows={
async OB(){
  const go=async(p)=>{ await p.goto('http://localhost:8099',{waitUntil:'networkidle2',timeout:180000}); await sleep(4500); };
  const p=await newPage(b); await go(p);
  await cap(p,'OB1','Welcome: intro',[X('Get started'),X('Skip')],{flow:'OB'}); await tap(p,X('Get started'));
  await cap(p,'OB2','Welcome: new or returning',[X('Start fresh'),X('Restore a backup')],{flow:'OB'}); await tap(p,X('Start fresh'));
  await type(p,A('Cash balance'),'2000');
  await cap(p,'OB3','Welcome: cash and UPI',[X('Next'),X('Add a bank or wallet')],{flow:'OB'});
  await tap(p,X('Next'));
  await cap(p,'OB4','Welcome: daily reminder',[X('Start tracking')],{flow:'OB'}); await tap(p,X('Start tracking'),1800);
  await cap(p,'OB5','Home (new install)',[],{flow:'OB'});
  const q=await newPage(b); await go(q);
  await tap(q,X('Get started')); await tap(q,X('Start fresh')); await type(q,A('Cash balance'),'2000'); await tap(q,X('Add a bank or wallet'),1200);
  await cap(q,'OB3a','New account',[X('Add account',{own:true,nth:0})],{flow:'OB'});
  await tap(q,A('Account name'),300); await q.keyboard.type('HDFC Savings'); await sleep(300);
  await tap(q,X('Add account',{own:true,nth:0}),900);
  await cap(q,'OB3b','New account: validation error',[A('Balance today')],{flow:'OB'});
  await type(q,A('Balance today'),'0');
  await tap(q,X('Add account',{own:true,nth:0}),1500);
  await cap(q,'OB3c','Account added',[X('Done')],{flow:'OB'});
  await tap(q,X('Done'),1500);
  await cap(q,'OB3d','Accounts (after Done)',[],{flow:'OB'});
},
async TAB(){
  const p=await fresh();
  await cap(p,'TB1','Home',[AP('Notifications'),X('Transactions')],{flow:'TB'});
  await tap(p,X('Transactions')); await cap(p,'TB2','Transactions',[X('Insights')],{flow:'TB'});
  await tap(p,X('Insights')); await cap(p,'TB3','Insights',[X('Budgets')],{flow:'TB'});
  await tap(p,X('Budgets')); await cap(p,'TB4','Budgets',[X('More')],{flow:'TB'});
  await tap(p,X('More')); await cap(p,'TB5','More',[X('Settings')],{flow:'TB'});
  await tap(p,X('Home')); await tap(p,AP('Notifications'),1200); await cap(p,'TB6','Notifications',[A('More options',{nth:0}),{text:'Arun owes you ₹925',nth:0}],{flow:'TB'});
  await tap(p,A('More options'),600); await cap(p,'TB6a','Notification menu',[],{flow:'TB',log:true});
},
async YR(){
  const p=await newPage(b,{w:844,h:390}); await openSeeded(p); await p.goto('http://localhost:8099/yearly',{waitUntil:'networkidle2'}); await sleep(5000);
  await cap(p,'YR1','Yearly graph (landscape)',[],{flow:'YR',log:true});
},
async TX(){
  const p=await fresh(); await tap(p,X('Transactions'));
  await cap(p,'TX1','Transactions',[A('Add transaction'),{text:'Dinner at Barbeque Nation'}],{flow:'TX'});
  await tap(p,A('Add transaction'),1200);
  await cap(p,'TX2','New transaction',[A('Amount')],{flow:'TX',log:true});
  await type(p,A('Amount'),'450'); await type(p,A('Description'),'Lunch with team');
  await cap(p,'TX3','New transaction: amount',[A('Category')],{flow:'TX',log:true});
  await tap(p,A('Category'),900);
  await cap(p,'TX4','Category sheet',[X('Food',{nth:0})],{flow:'TX',log:true});
  await tap(p,X('Food',{nth:0}),900);
  await cap(p,'TX5','New transaction: filled',[X('Add expense'),A('Date')],{flow:'TX'});
  // date popup + account sheet branches
  const d=await rect(p,A('Date')); if(d){ await tap(p,A('Date'),900); await cap(p,'TX5a','Choose date',[],{flow:'TX'}); await p.mouse.click(195,30); await sleep(600); }
  await tap(p,X('Add expense'),1200);
  await cap(p,'TX6','Transactions: saved',[{text:'Lunch with team'}],{flow:'TX',log:true});
  await tap(p,{text:'Lunch with team'},1200);
  await cap(p,'TX7','Edit transaction',[A('Delete transaction')],{flow:'TX',log:true});
  await tap(p,A('Delete transaction'),900);
  await cap(p,'TX8','Delete this transaction?',[X('Yes, delete',{own:true,nth:0})],{flow:'TX',log:true});
},
async TXL(){ // lent / borrowed / split
  const p=await fresh(); await tap(p,X('Transactions')); await tap(p,A('Add transaction'),1200);
  await cap(p,'TL1','New transaction: type tabs',[X('Lent')],{flow:'TL',log:true});
  await tap(p,X('Lent'),600); await type(p,A('Amount'),'1500');
  await cap(p,'TL2','Lent: choose person',[A('Lent to')],{flow:'TL',log:true});
  await tap(p,A('Lent to'),900); await cap(p,'TL3','Lent to: person sheet',[A('Arun')],{flow:'TL',log:true});
  await tap(p,A('Arun'),800); await cap(p,'TL4','Lent: filled',[X('Save lent')],{flow:'TL',log:true});
  await tap(p,X('Save lent'),450); await cap(p,'TL5','After saving a loan (toast)',[],{flow:'TL'});
  await tap(p,A('Add transaction'),1200).catch(()=>{});
  await cap(p,'TL6','Back on form',[],{flow:'TL',log:true});
},
async SPL(){
  const p=await fresh(); await tap(p,X('Transactions')); await tap(p,A('Add transaction'),1200);
  await type(p,A('Amount'),'1200');
  await cap(p,'SP1','Expense form with split option',[A('Split with people')],{flow:'SP',log:true});
  await tap(p,A('Split with people'),900);
  await cap(p,'SP2','Split: search or add people',[A('Search or add a person')],{flow:'SP',log:true});
  await type(p,A('Search or add a person'),'Ar'); await sleep(400);
  await cap(p,'SP2a','Split: suggestions',[A('Add Arun')],{flow:'SP'});
  await tap(p,A('Add Arun'),800);
  await cap(p,'SP3','Split: person added (equal)',[X('Exact')],{flow:'SP',log:true});
  await tap(p,X('Exact'),700); await cap(p,'SP4','Split: exact amounts',[],{flow:'SP',log:true});
  await tap(p,X('Shares'),700); await cap(p,'SP5','Split: shares',[A('Paid by')],{flow:'SP'});
  await tap(p,A('Paid by'),800).catch(()=>{}); await cap(p,'SP5a','Split: paid by',[],{flow:'SP'}); await p.mouse.click(195,30); await sleep(600);
  await tap(p,X('Add and split with Arun'),500).catch(()=>{}); await cap(p,'SP6','Split: category required',[A('Category')],{flow:'SP'});
  await tap(p,A('Category'),900); await tap(p,X('Food',{nth:0}),900); await tap(p,X('Add and split with Arun'),450).catch(()=>{}); await cap(p,'SP7','People (after split saved)',[],{flow:'SP'});
},
async AC(){
  const p=await fresh(); await tap(p,X('More')); await tap(p,A('Accounts'),1200);
  await cap(p,'AC1','Accounts',[A('HDFC Savings',{nth:0}),A('Add account',{nth:0})],{flow:'AC'});
  await tap(p,A('HDFC Savings',{nth:0}),1200);
  await cap(p,'AC2','Account detail',[A('Edit account'),A('Archive account')],{flow:'AC'});
  await tap(p,A('Archive account'),900); await cap(p,'AC3','Archive account?',[X('Archive',{own:true,nth:0})],{flow:'AC'});
  await tap(p,X('Cancel'),600); await tap(p,A('Edit account'),1200);
  await cap(p,'AC4','Edit account',[X('Save changes')],{flow:'AC'});
  await p.goBack(); await sleep(800); await p.goBack(); await sleep(1000);
  await tap(p,A('Add account',{nth:0}),1200);
  await cap(p,'AC5','New account',[X('Add account',{own:true,nth:0})],{flow:'AC'});
  await tap(p,X('Add account',{own:true,nth:0}),900); await cap(p,'AC7','New account: validation error',[A('Account name')],{flow:'AC'});
  await tap(p,A('Account name'),300); await p.keyboard.type('SBI Salary'); await type(p,A('Balance today'),'12000');
  await cap(p,'AC8','New account: filled',[X('Add account',{own:true,nth:0})],{flow:'AC'});
  await tap(p,X('Add account',{own:true,nth:0}),1500); await cap(p,'AC6','Account added',[X('Done')],{flow:'AC'});
},
async FR(){
  const p=await fresh(s=>s.people.push({id:'p-karan',name:'Karan'})); await tap(p,X('More')); await tap(p,A('People'),1200);
  await cap(p,'FR1','People',[A('Arun'),A('Add person',{nth:0})],{flow:'FR'});
  await tap(p,A('Add person',{nth:0}),900); await cap(p,'FR1a','Add person',[X('Add person',{own:true,nth:-1})],{flow:'FR'});
  await tap(p,A('Close'),600);
  await tap(p,A('Arun'),1200); await cap(p,'FR2','Person detail: owes you',[X('Remind'),X('Settle up')],{flow:'FR'});
  await tap(p,X('Remind'),1200); await cap(p,'FR3','Remind',[X('Share on WhatsApp'),X('Copy text')],{flow:'FR'});
  await tap(p,X('Copy text'),350); await cap(p,'FR3a','Remind: message copied',[],{flow:'FR'});
  await p.goBack(); await sleep(900);
  await tap(p,X('Settle up'),1200); await tap(p,X('Full'),500); await cap(p,'FR4','Settle up',[X('Full'),X('Record ₹925 received')],{flow:'FR'});
  await tap(p,X('Record ₹925 received'),450); await cap(p,'FR4a','Settled: toast',[],{flow:'FR'});
  await p.goto('http://localhost:8099/person/p-karan',{waitUntil:'networkidle2'}); await sleep(2500);
  await cap(p,'FR6','Person detail: settled',[A('Remove person')],{flow:'FR'});
  await tap(p,A('Remove person'),900); await cap(p,'FR5','Remove person?',[X('Yes, remove',{own:true,nth:0})],{flow:'FR'});
},
async CT(){
  const p=await fresh(); await tap(p,X('Insights')); 
  await cap(p,'CT1','Insights',[{text:'Transportation'}],{flow:'CT'});
  await tap(p,{text:'Transportation',nth:0},1200); await cap(p,'CT2','Category drill-down',[{text:'Uber to airport'}],{flow:'CT'});
  await tap(p,{text:'Uber to airport'},1200); await cap(p,'CT3','Edit transaction',[],{flow:'CT'});
},
async CM(){
  const p=await fresh(); await tap(p,X('More')); await tap(p,A('Categories'),1200);
  await cap(p,'CM1','Manage categories',[A('Add category')],{flow:'CM'});
  await tap(p,A('Add category'),1200); await cap(p,'CM2','New category',[A('Name')],{flow:'CM'});
  await tap(p,A('Name'),300); await p.keyboard.type('Health'); await sleep(300);
  await cap(p,'CM3','New category: filled',[X('Add category',{own:true,nth:0})],{flow:'CM'});
  await tap(p,X('Add category',{own:true,nth:0}),1200); await cap(p,'CM4','Manage categories: added',[A('Edit Health'),A('Remove Health')],{flow:'CM'});
  await tap(p,A('Remove Health'),900); await cap(p,'CM5','Remove category?',[X('Yes, remove',{own:true,nth:0})],{flow:'CM'});
  await tap(p,X('Cancel'),600); await tap(p,A('Edit Health'),1200); await cap(p,'CM6','Edit category',[X('Save changes')],{flow:'CM'});
},
async BD(){
  const p=await fresh(); await tap(p,X('Budgets'));
  await cap(p,'BD1','Budgets',[A('Add a budget'),AP('Food')],{flow:'BD'});
  await tap(p,A('Add a budget'),1200); await cap(p,'BD2','New budget',[X('All spending'),X('Add budget',{own:true,nth:0})],{flow:'BD'});
  await p.goBack(); await sleep(900);
  await tap(p,AP('Food'),1200); await cap(p,'BD3','Budget detail',[A('Delete budget')],{flow:'BD',log:true});
  await tap(p,A('Delete budget'),900); await cap(p,'BD4','Delete this budget?',[X('Yes, delete',{own:true,nth:0})],{flow:'BD',log:true});
},
async ST(){
  const p=await fresh(); await tap(p,X('More')); await cap(p,'ST0','More',[A('Configuration'),A('Settings')],{flow:'ST'}); await tap(p,A('Settings'),1200);
  await cap(p,'ST1','Settings',[X('App lock'),X('Export data')],{flow:'ST',log:true});
  await tap(p,X('Export data'),900); await cap(p,'ST4','Export data',[X('Export as CSV')],{flow:'ST'}); await p.mouse.click(195,30); await sleep(700);
  await p.evaluate(()=>{document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&getComputedStyle(e).overflowY!=='visible')e.scrollTop=9999});}); await sleep(500);
  await cap(p,'ST5','Settings: bottom',[X('Erase all data')],{flow:'ST'});
  await tap(p,X('Erase all data'),900); await cap(p,'ST6','Erase all data?',[X('Erase everything')],{flow:'ST'});
},
async CF(){
  const p=await fresh(); await tap(p,X('More')); await tap(p,A('Configuration'),1200);
  await cap(p,'CF1','Configuration',[X('Currency'),X('UPI ID'),X('Default account')],{flow:'CF',log:true});
  await tap(p,X('Currency'),900); await cap(p,'CF2','Currency',[A('Search currency')],{flow:'CF'}); await p.mouse.click(195,30); await sleep(700);
  await tap(p,X('UPI ID'),900); await cap(p,'CF3','UPI ID',[],{flow:'CF'}); await p.mouse.click(195,30); await sleep(700);
  await tap(p,X('Default account'),900); await cap(p,'CF4','Default account',[],{flow:'CF'});
},
async AL(){
  const p=await fresh(); await tap(p,X('More')); await tap(p,A('Settings'),1200); await tap(p,X('App lock'),1200);
  await cap(p,'AL1','App lock: set a PIN',[],{flow:'AL',log:true});
  const key=async k=>tap(p,A(k),150);
  for(const k of '1234') await key(k); await sleep(700);
  await cap(p,'AL2','App lock: confirm PIN',[],{flow:'AL',log:true});
  for(const k of '1234') await key(k); await sleep(1500);
  await cap(p,'AL3','App lock: on',[X('Change PIN'),X('Turn off app lock')],{flow:'AL',log:true});
  await tap(p,X('Change PIN'),900); await cap(p,'AL4','Change PIN: enter current',[],{flow:'AL'}); await tap(p,A('Cancel'),700);
  await tap(p,X('Turn off app lock'),900); await cap(p,'AL5','Turn off: enter PIN',[],{flow:'AL'});
  await tap(p,A('Cancel'),500);
  // lock screen: reload with PIN set
  await p.reload({waitUntil:'networkidle2'}); await sleep(4500); await cap(p,'AL6','PIN lock screen (on open)',[],{flow:'AL',log:true});
  for(const k of '1111') await key(k); await sleep(900); await cap(p,'AL7','Wrong PIN',[],{flow:'AL',log:true});
},
async TG(){
  const p=await fresh(s=>{ s.txns.find(t=>t.id==='t3').tags=['dinner','friends']; s.txns.find(t=>t.id==='t4').tags=['coffee']; s.txns.find(t=>t.id==='t9').tags=['home']; s.txns.find(t=>t.id==='t11').tags=['friends']; });
  await tap(p,X('Transactions')); await cap(p,'TG1','Transactions: tags on rows',[{text:'Dinner at Barbeque Nation'}],{flow:'TG'});
  await tap(p,X('More')); await tap(p,A('Tags'),1200); await cap(p,'TG2','Tags',[A('Search tags'),A('Rename friends')],{flow:'TG',log:true});
  await tap(p,{text:'friends',nth:0},1200); await cap(p,'TG3','Tag detail',[],{flow:'TG',log:true});
  await p.goBack(); await sleep(900); await tap(p,A('Rename friends'),900); await cap(p,'TG4','Rename tag',[],{flow:'TG'}); await p.mouse.click(195,30); await sleep(600);
  await tap(p,A('Remove friends'),900); await cap(p,'TG5','Remove tag?',[],{flow:'TG'}); await p.mouse.click(195,30); await sleep(600);
  await p.goto('http://localhost:8099',{waitUntil:'networkidle2'}); await sleep(3500);
  await tap(p,X('Transactions')); await tap(p,A('Add transaction'),1200); await type(p,A('Amount'),'300');
  await tap(p,AP('Tags:'),900); await cap(p,'TG6','Form: tags popup',[A('Search or add a tag')],{flow:'TG',log:true});
  await p.goto('http://localhost:8099',{waitUntil:'networkidle2'}); await sleep(3500);
  await tap(p,X('Insights')); await tap(p,A('Group by tag'),1000); await cap(p,'TG7','Insights: by tag',[A('Group by category')],{flow:'TG',log:true});
},
async SE(){
  const p=await fresh(); await tap(p,X('Transactions')); await tap(p,A('Search'),700);
  await cap(p,'SE1','Transactions: search open',[A('Search transactions')],{flow:'SE'});
  await type(p,A('Search transactions'),'din'); await sleep(600); await cap(p,'SE2','Search: results',[],{flow:'SE',log:true});
  await type(p,A('Search transactions'),'zzz'); await sleep(600); await cap(p,'SE3','Search: no matches',[],{flow:'SE'});
},
async LF(){
  const p=await fresh(); await tap(p,X('More')); await tap(p,A('People'),1200); await tap(p,A('Arun'),1200);
  await tap(p,AP('Lent or borrowed'),1200).catch(async()=>{ await cap(p,'LFx','debug',[],{log:true}); });
  await cap(p,'FR7','New loan with a person',[],{flow:'FR',log:true});
},
async RP(){
  const rep=(id,title,amount,start,extra={})=>({id,freq:'monthly',every:1,start,lastDay:false,auto:false,active:true,done:0,type:'expense',amount,time:'09:00',title,categoryId:'c-bills',accountId:'a-hdfc',toAccountId:null,note:'',...extra});
  const p=await fresh(s=>{ s.repeats=[rep('r-rent','Rent',15000,'2026-12-10'),rep('r-net','Netflix',649,'2027-01-05',{categoryId:'c-ent'}),rep('r-gym','Gym',1200,'2027-01-02',{active:false,categoryId:'c-ent'})]; });
  await tap(p,X('More')); await tap(p,A('Repeats'),1200);
  await cap(p,'RP1','Repeats: due',[A('Add repeat'),A('Add Rent')],{flow:'RP'});
  await tap(p,A('Add Rent'),1500);
  await cap(p,'RP2','Add payment from a repeat',[A('Description'),X('Add expense')],{flow:'RP',log:true});
  await tap(p,X('Cancel'),1200).catch(()=>back(p));
  await tap(p,X('Upcoming'),800); await cap(p,'RP3','Repeats: upcoming',[AP('Netflix')],{flow:'RP'});
  await tap(p,X('Paused'),800); await cap(p,'RP4','Repeats: paused',[AP('Gym')],{flow:'RP'});
  await tap(p,X('Upcoming'),600); await tap(p,AP('Netflix'),1500); await cap(p,'RP5','Edit repeat',[X('Save changes')],{flow:'RP',log:true});
  await p.goBack(); await sleep(900);
  await tap(p,A('Add repeat'),1500); await cap(p,'RP6','New repeat',[A('Repeat')],{flow:'RP',log:true});
  await tap(p,A('Repeat'),1500); await cap(p,'RP7','Repeat schedule',[X('Done')],{flow:'RP',log:true});
},
async NT(){
  const p=await fresh(); await tap(p,AP('Notifications'),1200);
  await cap(p,'NT1','Notifications',[{text:'Arun owes you ₹925',nth:0}],{flow:'NT'});
  await tap(p,{text:'Arun owes you ₹925',nth:0},1200); await cap(p,'NT2','Remind (from notification)',[],{flow:'NT'});
},
};
for(const k of Object.keys(flows)){ if(only&&!only.split(',').includes(k)) continue; try{ await flows[k](); }catch(e){ console.log('FLOW',k,'FAILED',e.message.slice(0,200)); } }
await b.close();
