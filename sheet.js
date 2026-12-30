const live=location.protocol==='https:'||location.protocol==='http:';
const liveHome=location.origin;
let filter='',bankConnected=false,loadingBank=false;
const sheet=$('sheet'),main=document.querySelector('main');
const draftText=obj=>obj.manual?obj.raw:format(obj.parts);
const fresh=()=>({parts:[],pos:0,manual:false,raw:'',custom:[],past:[],future:[]});
const sections=()=>[...new Set(tasks.map(t=>t.section))].reverse();
function status(i){return solved.has(i)?'Solved':draftText(drafts[i]).trim()?'In progress':'Not started'}
function printExercises(){
 const tabs=['',...sections()];
 $('sheetTabs').innerHTML=tabs.map((name,i)=>'<button data-tab="'+i+'" class="'+(name===filter?'active':'')+'">'+esc(name||'All questions')+' · '+tasks.filter(t=>!name||t.section===name).length+'</button>').join('');
 $('sheetTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>openSheet(tabs[+b.dataset.tab]));
 $('sheetRows').innerHTML=tasks.map((task,i)=>({task,i})).filter(({task})=>!filter||task.section===filter).reverse().sort((a,b)=>{
   const order=sections();return order.indexOf(a.task.section)-order.indexOf(b.task.section)||a.i-b.i;
 }).map(({task:t,i})=>{
  return '<article class="exercise card"><div><div class="spread dim"><span>'+pad(i+1)+'　'+esc(t.difficulty)+'</span><span id="state'+i+'" class="status '+(solved.has(i)?'done':'')+'">'+status(i)+'</span></div><h3>'+esc(t.title)+'</h3><p>'+esc(t.prompt)+'</p><details><summary>Tables & expected output '+icon('down',14)+'</summary><div class="subtitle">Expected output</div>'+table(t.columns,t.expect[0])+t.names.map(n=>'<div class="subtitle">'+esc(n)+'</div>'+table(schema[n].cols,schema[n].rows,schema[n])+Object.entries(schema[n].keys).map(([c,ref])=>'<div class="relation">'+esc(c)+' → '+esc(ref)+'</div>').join('')).join('')+'</details></div><div><label for="ans'+i+'">Your SQL</label><textarea spellcheck="false" data-answer="'+i+'" id="ans'+i+'" placeholder="Type here or use the block builder…">'+esc(draftText(drafts[i]))+'</textarea><div class="spread"><span class="dim">Draft in this browser</span><button class="solve" data-solve="'+i+'">'+icon('blocks',15)+' Open puzzle</button></div></div></article>';
 }).join('');
}
$('sheetRows').onclick=e=>{
 const b=e.target.closest('[data-solve]');if(!b)return;
 go(+b.dataset.solve);
};
$('sheetRows').oninput=e=>{
 if(!e.target.matches('textarea'))return;
 const i=+e.target.dataset.answer,entry=drafts[i];
 entry.past.push({parts:entry.parts.slice(),pos:entry.pos,manual:entry.manual,raw:entry.raw,caret:0});
 if(entry.past.length>100)entry.past.shift();entry.future=[];
 entry.manual=true;entry.raw=e.target.value;$('state'+i).textContent=status(i);save();
};
function setURL(view,i){
 const url=new URL(location.href);url.search='';url.hash='';
 if(live)url.pathname=view?'/sheet':'/QueryBlocks.html';
 else if(view)url.searchParams.set('sheet','1');
 if(view&&filter)url.searchParams.set('set',filter);
 if(!view)url.searchParams.set('q',tasks[i].id);
 if(live&&url.href!==location.href)history.pushState({},'',url);
}
function openSheet(group='',change=true){
 stop();filter=group;main.hidden=true;sheet.hidden=false;$('sheetBtn').innerHTML=icon('layers',16)+' Builder';
 $('openSet').hidden=true;printExercises();if(change)setURL(true);window.scrollTo(0,0);
}
function builder(i,change=true){
 main.hidden=false;sheet.hidden=true;$('sheetBtn').innerHTML=icon('table',16)+' Practice sheet';
 $('openSet').hidden=false;load(i);if(change)setURL(false,i);
}
function route(){
 const url=new URL(location.href),id=url.searchParams.get('q'),i=tasks.findIndex(t=>t.id===id);
 builder(i>=0?i:index,false);
 if(url.pathname==='/sheet'||url.searchParams.has('sheet'))openSheet(url.searchParams.get('set')||'',false);
 if(id&&i<0&&bankConnected)openSheet('',false);
}
window.addEventListener('popstate',route);
$('sheetBtn').onclick=()=>sheet.hidden?openSheet(filter):builder(index);
$('openSet').onclick=()=>openSheet(sections()[0]);
$('print').onclick=()=>print();
$('backWork').onclick=()=>builder(index);
function reconcile(items){
 const previous=tasks.slice(),entries=drafts.slice(),done=new Set(solved),current=q.id;
 const map=new Map(previous.map((t,i)=>[t.id,i]));
 tasks.splice(0,tasks.length,...items);drafts.length=0;solved.clear();
 for(const [i,t] of items.entries()){
  const j=map.get(t.id);
  drafts.push(entries[j]||fresh());
  if(done.has(j)&&previous[j].revision===t.revision)solved.add(i);
 }
 const i=tasks.findIndex(t=>t.id===current);
 index=i<0?0:i;d=drafts[index];
 if(q.id!==tasks[index].id||q.revision!==tasks[index].revision)load(index);
 else{q=tasks[index];progress();$('next').textContent=index+1===tasks.length?'Review':'Next Question'}
 if(!sheet.hidden){
  const focused=document.activeElement,at=focused?.dataset.answer,range=at!==undefined?[focused.selectionStart,focused.selectionEnd]:null;
  printExercises();const field=$('ans'+at);
  if(range&&field){field.focus({preventScroll:true});field.setSelectionRange(...range)}
 }
 if($('modal').open&&$('list')){$('modal').close();choose()}
 save();
}
function bankStatus(ok,text){
 $('bankState').classList.toggle('connected',ok);$('bankState').textContent=text;
 $('openSet').textContent='Latest set · '+sections()[0];
}
async function sync(manual=false){
 if(loadingBank)return;
 loadingBank=true;$('sync').disabled=true;
 try{
  const response=await fetch('/bank.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Unavailable');
  const {tasks:items}=await response.json();
  if(!items?.length)throw Error('Empty');
  const changed=JSON.stringify(tasks.map(t=>[t.id,t.revision]))!==JSON.stringify(items.map(t=>[t.id,t.revision]));
  if(changed){
   const wanted=new URL(location.href).searchParams.get('q'),missing=wanted&&!tasks.some(t=>t.id===wanted);
   reconcile(items);
   if(missing&&items.some(t=>t.id===wanted))route();
   try{localStorage.setItem('qb.bank.cache.1',JSON.stringify(items))}catch{}
   notify('Practice sheet updated');
  }else if(manual)notify('All questions are up to date');
  bankConnected=true;bankStatus(true,'Live question bank · '+tasks.length);
 }catch{bankStatus(false,'Showing saved questions · Sync unavailable')}
 finally{loadingBank=false;$('sync').disabled=false}
}
index=Math.max(0,tasks.findIndex(t=>t.id===restored.current));
if(!restored.current&&tasks[restored.index])index=restored.index;
route();
if(live){
 bankStatus(false,'Checking for questions…');$('sync').onclick=()=>sync(true);sync();
 setInterval(()=>{if(!document.hidden)sync()},30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
}else{
 $('sync').hidden=true;
 bankStatus(false,'Offline copy · '+tasks.length+' questions');
}
