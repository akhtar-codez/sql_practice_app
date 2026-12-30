'use strict';
const $=id=>document.getElementById(id);
const paths={
 layers:'M12 3 2 8l10 5 10-5z M2 12l10 5 10-5 M2 16l10 5 10-5',
 blocks:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2M12 17h.01',
 left:'m15 6-6 6 6 6',right:'M5 12h14m-6-6 6 6-6 6',down:'m6 9 6 6 6-6',
 undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',redo:'m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
 back:'M9 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9l-8-8zM12 9l6 6m0-6-6 6',
 reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
 copy:'M9 9h12v12H9z M15 5V3H3v12h2',
 play:'M6 4L20 12 6 20Z',terminal:'M4 5l7 7-7 7m9-1h8',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',plus:'M5 12h14M12 5v14',x:'m6 6 12 12M6 18 18 6',
 db:'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0M3 6v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
 table:'M3 3h18v18H3zM3 9h18M3 15h18M9 9v12',
 check:'M4 12l5 5L20 6'
};
const icon=(id,w=17)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" aria-hidden="true" fill="'+(id==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i,el.closest('h2')?19:16));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const rowcount=n=>n+' row'+(n===1?'':'s');
const pad=n=>String(n).padStart(2,'0');
const level=i=>tasks[i].difficulty;
if(location.protocol.startsWith('http'))try{const savedBank=JSON.parse(localStorage.getItem('qb.bank.cache.1'));if(savedBank?.length)tasks.splice(0,tasks.length,...savedBank)}catch{}
const storageKey='queryblocks.practice.1';
let restored={};
try{restored=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
const solved=new Set(restored.solved||[]);
if(restored.ids){
 solved.clear();tasks.forEach((t,i)=>{const j=restored.ids.indexOf(t.id);if(j>=0&&restored.solved.includes(j)&&t.revision===restored.versions[j])solved.add(i)});
}
const drafts=tasks.map((_,i)=>({parts:[],pos:0,manual:false,raw:'',custom:[],past:[],future:[],...restored.drafts?.[restored.ids?restored.ids.indexOf(tasks[i].id):i]}));
let index=0,q,d,groups=[],drag=null,worker=null,timer,noticeTimer;
const canvas=$('canvas'),editor=$('manual');
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify({ids:tasks.map(t=>t.id),versions:tasks.map(t=>t.revision),current:tasks[index].id,solved:[...solved],index,drafts:drafts.map(({past,future,...s})=>s)}))}catch{}
}
function notify(msg){
 clearTimeout(noticeTimer);$('notice').textContent=msg;$('notice').hidden=false;
 noticeTimer=setTimeout(()=>$('notice').hidden=true,2100);
}
function table(cols,rows,meta){
 return '<div class="scroller"><table><thead><tr>'+cols.map((c,i)=>'<th>'+esc(c)+(meta?(!i?' <span class="key">PK</span>':meta.keys[c]?' <span class="key fk">FK</span>':''):'')+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+(v===null?'<em class="dim">NULL</em>':esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function progress(){
 $('score').innerHTML=solved.size+' / '+tasks.length+'<span class="long"> solved</span>';
 $('bar').style.width=100*solved.size/tasks.length+'%';
 $('picker').innerHTML=(solved.has(index)?icon('check',15):'')+'Question '+pad(index+1)+' / '+tasks.length+icon('down',15);
}
function load(i){
 stop();index=i;d=drafts[i];q=tasks[i];progress();
 $('question').textContent=q.title;$('prompt').textContent=q.prompt;
 $('level').textContent=level(i);$('level').className=level(i).toLowerCase();
 $('prev').disabled=!i;$('next').innerHTML=i===tasks.length-1?'Review '+icon('blocks',15):'Next<span class="nextlong">Question</span>'+icon('right');
 $('rows').textContent=rowcount(q.expect[0].length);
 $('expected').innerHTML=table(q.columns,q.expect[0]);
 const db=$('schema');
 db.className='card';
 db.innerHTML='<div class="title"><h2>'+icon('db',19)+'Database schema</h2><button class="icon" id="fold" hidden aria-label="Toggle schema">'+icon('down')+'</button></div>'+q.names.map(name=>{
  const m=schema[name];
  return '<details open><summary><span class="dbname row">'+icon('table',15)+name+'</span><small>'+rowcount(m.rows.length)+'</small>'+icon('down',14)+'</summary>'+table(m.cols,m.rows,m)+Object.entries(m.keys).map(([col,ref])=>'<div class="relation">'+col+' → '+ref+'</div>').join('')+'</details>';
 }).join('')+'<div class="legend"><span><b class="key">PK</b> Primary key</span><span><b class="key fk">FK</b> Foreign key</span></div>';
 db.querySelector('.title').onclick=()=>{if(innerWidth<=720)db.classList.toggle('folded')};
 $('search').value='';$('searchbox').hidden=true;palette();$('groups').scrollTop=0;
 editor.value=d.raw;clearResult();render();save();
}
$('prev').onclick=()=>go(index-1);
$('next').onclick=()=>index+1<tasks.length?go(index+1):choose();
function go(i){$('modal').close();builder(i);window.scrollTo(0,0)}
function modal(title,content){
 $('mtitle').textContent=title;$('body').innerHTML=content;$('modal').showModal();
}
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target!==$('modal'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('modal').close()};
function choose(){
 modal('Practice questions','<div id="list">'+tasks.map((t,i)=>'<button data-q="'+i+'" class="'+(i===index?'current':'')+'">'+pad(i+1)+'　'+esc(t.title)+'<small>'+level(i)+'</small>'+(solved.has(i)?icon('check'):'')+'</button>').join('')+'</div>');
 $('list').querySelectorAll('button').forEach(b=>b.onclick=()=>go(+b.dataset.q));
}
$('picker').onclick=choose;
$('help').onclick=$('guide').onclick=()=>modal('How to play',
 '<p><b>Build.</b> Click or drag blocks from the library. Click the left or right side of a placed block to move the purple cursor. Drag to reorder. On touchscreens, hold briefly before dragging.</p>'+
 '<p><b>Edit.</b> Use the arrow keys and Backspace in the workspace. Undo also restores a reset. Type SQL lets you edit freely. Returning to Blocks normalizes spacing.</p>'+
 '<p><b>Check.</b> Press Submit Query or Ctrl + Enter. SQLite runs a single read-only query against the sample and two extra datasets. Match the column positions, values and duplicates. Labels may differ. Row order matters only when requested.</p>'+
 '<p><b>Practice.</b> Click the question number to jump between puzzles. Drafts and solved questions stay in this browser when local storage is available.</p>');
const num=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const customTypes=['Alias','Number','Text'];
$('custom').onclick=()=>{
 modal('Add a reusable block','<form id="form"><label>Block type<select id="kind">'+customTypes.map(t=>'<option>'+t+'</option>').join('')+'</select></label><label>Value<input id="value" maxlength="200" placeholder="e, d or total_revenue" autocomplete="off"></label><div id="presets" class="tokens"><button class="token alias" type="button">e</button><button class="token alias" type="button">d</button><button class="token alias" type="button">p</button><button class="token alias" type="button">total_revenue</button></div><p id="validation" role="alert"></p><button class="primary" type="submit">Add to library</button></form>');
 $('presets').onclick=e=>{if(e.target.matches('button')){$('value').value=e.target.textContent;$('value').focus()}};
 $('value').focus();$('kind').onchange=()=>{$('presets').hidden=$('kind').selectedIndex!==0;$('value').placeholder=['e, d or total_revenue','85','Text without surrounding quotes'][$('kind').selectedIndex];$('validation').textContent=''};
 $('form').onsubmit=e=>{
  e.preventDefault();let val=$('value').value,kind=$('kind').selectedIndex;
  if(kind!==2)val=val.trim();
  if(!kind&&!/^[A-Za-z_][A-Za-z0-9_]*$/.test(val))return $('validation').textContent='Start with a letter or underscore. Use only letters, digits and underscores.';
  if(kind===1&&!num.test(val))return $('validation').textContent='Enter a valid number.';
  if(kind===2)val=quote(val);
  if(!d.custom.includes(val))d.custom.push(val);
  $('modal').close();$('search').value='';palette();$('groups').scrollTop=0;save();notify('Reusable block added');
 };
};
const quote=v=>typeof v==='number'?String(v):"'"+v.replaceAll("'","''")+"'";
function palette(){
 const names=[...new Set([...q.names,...q.names.flatMap(n=>schema[n].cols)])];
 groups=[
 ['My blocks','alias','#bc67ce',d.custom],
 ['Tables & columns','name','#6298e7',names],
 ['Clauses','clause','#9171f1',['SELECT','FROM','WHERE','GROUP BY','HAVING','ORDER BY','LIMIT','DISTINCT','OFFSET']],
 ['Syntax','syntax','#929ab1',['AS',',','.','(',')','*','ASC','DESC',';','+','-','/']],
 ['Operators','operator','#48adbf',['=','!=','>','<','>=','<=','AND','OR','NOT','IN','BETWEEN','LIKE','IS NULL','IS NOT NULL','EXISTS']],
 ['Values','value','#43bd96',[...new Set([...q.values.map(quote),'0','1','2','NULL',...q.names.flatMap(n=>schema[n].rows.flat().filter(v=>typeof v==='string').map(quote))])]],
 ['Joins','join','#e17bad',['JOIN','INNER','LEFT','RIGHT','FULL','OUTER','ON','CROSS','USING']],
 ['Functions','function','#eab35e',['COUNT','SUM','AVG','MIN','MAX','COALESCE','ROUND']],
 ['More SQL','clause','#9271f1',['UNION','ALL','WITH','CASE','WHEN','THEN','ELSE','END','OVER','PARTITION BY','RANK','DENSE_RANK','ROW_NUMBER','EXCEPT','INTERSECT']]
 ];
 paintLibrary();
}
function styleOf(word){
 if(/^--|^\/\*/.test(word))return 'comment';
 if(num.test(word)||word.startsWith("'"))return 'value';
 const w=word.toUpperCase();
 if(['BY','GROUP','ORDER','IS','PARTITION'].includes(w))return 'clause';
 return groups.find(g=>g[3].some(v=>v.toUpperCase()===w))?.[1]||'alias';
}
function paintLibrary(){
 const search=$('search').value.toLowerCase().trim();
 $('groups').innerHTML=groups.map(([title,kind,color,words],gi)=>{
  const buttons=words.map((word,j)=>search&&!word.toLowerCase().includes(search)&&!title.toLowerCase().includes(search)?'':'<button class="token '+styleOf(word)+'" data-g="'+gi+'" data-j="'+j+'" draggable="true">'+esc(word)+'</button>').join('');
  return buttons?'<details open><summary><span><i style="--dot:'+color+'"></i>'+title+'</span>'+icon('down',15)+'</summary><div class="tokens">'+buttons+'</div></details>':'';
 }).join('')||'<p class="dim">No matching blocks.</p>';
}
$('find').onclick=()=>{const box=$('searchbox');box.hidden=!box.hidden;$('search').value='';paintLibrary();if(!box.hidden)$('search').focus()};
$('search').oninput=paintLibrary;
const blockText=b=>groups[b.dataset.g][3][b.dataset.j];
$('groups').onclick=e=>{const b=e.target.closest('.token');if(b&&!suppress())insert(blockText(b))};
function lex(sql){
 return sql.match(/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|[xX]?'(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$)|\x60(?:\x60\x60|[^\x60])*(?:\x60|$)|\[[^\]]*\]|(?:group by|order by|is not null|is null|partition by)\b|0x[\da-f]+|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?|[:@$]?[\p{L}_][\p{L}\p{N}_$]*|\?\d*|->>|->|<<|>>|<>|!=|<=|>=|==|\|\||\S/giu)||[];
}
function gap(a,b){
 if(!a||!b)return '';
 if(a.startsWith('--'))return '\n';
 if(['.',',',')',';'].includes(b)||['.','('].includes(a))return '';
 if(b==='('&&['function','alias'].includes(styleOf(a))&&!num.test(a))return '';
 return ' ';
}
function format(tokens){
 let out='',depth=0;
 tokens.forEach((t,i)=>{
  const prev=tokens[i-1]||'',k=t.toUpperCase();
  if(k===')')depth=Math.max(0,depth-1);
  const newline=i&&(/^(FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|UNION|EXCEPT|INTERSECT|LEFT|RIGHT|FULL|INNER|CROSS)$/.test(k)||(k==='JOIN'&&!/^(LEFT|RIGHT|FULL|INNER|OUTER|CROSS)$/i.test(prev))||prev===';'||(k==='SELECT'&&prev==='(')||prev.startsWith('--'));
  out+=(newline?'\n'+'  '.repeat(Math.min(6,depth)):gap(prev,t))+t;
  if(t==='(')depth++;
 });
 return out;
}
function preview(){
 const text=d.manual?d.raw:format(d.parts);
 let offset=0,lines=[''];
 const add=(s,cls)=>s.split('\n').forEach((piece,i)=>{if(i)lines.push('');lines[lines.length-1]+=cls?'<span class="'+cls+'">'+esc(piece)+'</span>':esc(piece)});
 for(const t of lex(text)){
  let at=text.indexOf(t,offset);
  add(text.slice(offset,at));add(t,styleOf(t));offset=at+t.length;
 }
 add(text.slice(offset));if(!text)lines[0]='<span class="comment">-- Your SQL will appear here</span>';
 $('preview').innerHTML=lines.map(line=>'<div class="line"><span>'+line+'</span></div>').join('');
 $('copy').disabled=!text;
}
const query=()=>d.manual?d.raw:format(d.parts);
function cursor(pos){
 d.pos=Math.max(0,Math.min(d.parts.length,pos));if(!d.manual)mark(d.pos);$('remove').disabled=d.manual?!editor.selectionEnd:!d.pos;
}
function mark(pos){
 canvas.querySelectorAll('.after,.before').forEach(b=>b.classList.remove('after','before'));
 if(!d.manual&&d.parts.length)canvas.children[pos===0?0:pos-1]?.classList.add(pos===0?'before':'after');
}
function render(){
 canvas.hidden=d.manual;editor.hidden=!d.manual;
 for(const [name,state] of [['blocks',!d.manual],['type',d.manual]]){
  $(name).classList.toggle('active',state);$(name).setAttribute('aria-pressed',String(state));
 }
 if(!d.manual)canvas.innerHTML=d.parts.length?d.parts.map((t,i)=>'<button draggable="false" class="token '+styleOf(t)+'" data-index="'+i+'">'+esc(t)+'</button>').join(''):$('empty').innerHTML;
 if(d.manual&&editor.value!==d.raw)editor.value=d.raw;
 cursor(d.pos);preview();
 $('tip').textContent=d.manual?'Edit freely or insert blocks at the cursor.':'Click either side of a block to move the cursor.';
 const n=d.manual?lex(d.raw).length:d.parts.length;
 $('blockcount').textContent=n+' block'+(n===1?'':'s');
 $('undo').disabled=!d.past.length;$('redo').disabled=!d.future.length;
 $('reset').disabled=!query();$('submit').disabled=!!worker;
}
const snapshot=()=>({parts:d.parts.slice(),pos:d.pos,raw:d.raw,manual:d.manual,caret:editor.selectionEnd});
function record(){
 d.past.push(snapshot());if(d.past.length>100)d.past.shift();d.future=[];
}
function update(){stop();clearResult();render();save()}
function restore(from,to){
 if(!from.length)return;
 to.push(snapshot());const {caret,...state}=from.pop();Object.assign(d,state);update();
 if(d.manual){editor.focus();editor.setSelectionRange(caret,caret)}
}
$('undo').onclick=()=>restore(d.past,d.future);
$('redo').onclick=()=>restore(d.future,d.past);
$('reset').onclick=()=>{record();d.parts=[];d.pos=0;d.raw='';update()};
function insert(t,at=d.pos,from=-1){
 if(d.manual){
  const left=editor.value.slice(0,editor.selectionStart),right=editor.value.slice(editor.selectionEnd);
  const prefix=left&&!/\s$/.test(left)?gap(lex(left).at(-1),t):'';
  const suffix=right&&!/^\s/.test(right)?gap(t,lex(right)[0]):'';
  record();editor.setRangeText(prefix+t+suffix,editor.selectionStart,editor.selectionEnd,'end');d.raw=editor.value;update();return;
 }
 if(from!==-1&&(at===from||at===from+1))return;
 record();if(from!==-1){d.parts.splice(from,1);if(from<at)at--}
 d.parts.splice(at,0,t);d.pos=at+1;update();
 $('preview').scrollTop=$('preview').scrollHeight;
}
function remove(after=false){
 if(d.manual){
  let start=editor.selectionStart,end=editor.selectionEnd;
  if(start===end){if(!start)return;start=d.raw.lastIndexOf(lex(d.raw.slice(0,start)).at(-1)||' ',start-1);start=Math.max(0,start)}
  record();editor.setRangeText('',start,end,'start');d.raw=editor.value;
 }else{
  const at=d.pos-(after?0:1);if(at<0||at>=d.parts.length)return;
  record();d.parts.splice(at,1);d.pos=at;
 }
 update();
}
$('remove').onclick=()=>remove();
$('type').onclick=()=>{
 if(d.manual)return;d.raw=format(d.parts);d.manual=true;render();editor.focus();
 const pos=format(d.parts.slice(0,d.pos)).length;editor.setSelectionRange(pos,pos);save();
};
$('blocks').onclick=()=>{
 if(!d.manual)return;
 const parts=lex(d.raw);
 if(format(parts)!==d.raw)record();
 d.pos=lex(d.raw.slice(0,editor.selectionStart)).length;d.parts=parts;d.manual=false;
 if(format(parts)!==d.raw)update();else{render();save()}
};
editor.oninput=()=>{record();d.raw=editor.value;update()};
editor.onselectionchange=()=>{if(d.manual)$('remove').disabled=!editor.selectionEnd};
document.addEventListener('keydown',e=>{
 if($('modal').open||e.target===$('search')||e.target.closest('#sheet'))return;
 if(e.ctrlKey||e.metaKey){
  const key=e.key.toLowerCase();
  if(['z','y','enter'].includes(key)){
   e.preventDefault();$(key==='enter'?'submit':key==='y'||e.shiftKey?'redo':'undo').click();
  }return;
 }
 if(d.manual||!canvas.contains(e.target))return;
 const k=e.key;
 if(k==='Delete'||k==='Backspace'){e.preventDefault();remove(k==='Delete');canvas.focus()}
 if(['ArrowRight','ArrowLeft','Home','End'].includes(k)){
  e.preventDefault();cursor(k==='Home'?0:k==='End'?d.parts.length:d.pos+(k==='ArrowRight'?1:-1));
 }
});
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(query());notify('SQL copied')}catch{
 const t=document.createElement('textarea');document.body.append(t);t.value=query();t.select();
 const ok=document.execCommand('copy');t.remove();notify(ok?'SQL copied':'Select and copy your query in Type SQL.')
 }
};
function position(x,y){
 const list=[...canvas.querySelectorAll('.token')];
 let dist=Infinity,at=0;
 for(const [i,b] of list.entries()){
  const r=b.getBoundingClientRect(),dy=Math.max(r.top-y,0,y-r.bottom);
  for(const [p,left] of [[i,r.left],[i+1,r.right]]){
   const delta=Math.hypot(dy*5,x-left);
   if(delta<dist){dist=delta;at=p}
  }
 }
 if(list.length&&y>list.at(-1).getBoundingClientRect().bottom+6)return list.length;
 return at;
}
let ignoreUntil=0;
const suppress=()=>Date.now()<ignoreUntil;
canvas.onclick=e=>{
 if(suppress())return;
 const b=e.target.closest('.token');
 cursor(e.detail===0&&b?Number(b.dataset.index)+1:position(e.clientX,e.clientY));canvas.focus({preventScroll:true});
};
function pick(b){
 const from=b.dataset.index===undefined?-1:Number(b.dataset.index);
 drag={from,t:from<0?blockText(b):d.parts[from]};
 b.classList.add('dragging');
}
function endDrag(){
 drag=null;canvas.classList.remove('over');mark(d.pos);
 document.querySelectorAll('.dragging').forEach(el=>el.classList.remove('dragging'));
}
function dropAt(x,y){
 const {from,t}=drag;const at=position(x,y);endDrag();insert(t,at,from);ignoreUntil=Date.now()+180;
}
document.addEventListener('dragstart',e=>{
 const b=e.target.closest('.token');if(!b)return;
 if(!d.manual){e.preventDefault();return}
 pick(b);e.dataTransfer.setData('text/plain',drag.t);e.dataTransfer.effectAllowed=drag.from<0?'copy':'move';
});
document.addEventListener('dragend',endDrag);
canvas.ondragover=e=>{
 if(!drag)return;e.preventDefault();canvas.classList.add('over');e.dataTransfer.dropEffect=drag.from<0?'copy':'move';mark(position(e.clientX,e.clientY));
};
canvas.ondragleave=e=>{if(!canvas.contains(e.relatedTarget)){canvas.classList.remove('over');mark(d.pos)}};
canvas.ondrop=e=>{e.preventDefault();if(drag)dropAt(e.clientX,e.clientY)};
let touchTimer,ghost,pointer;
function makeGhost(b){
 pick(b);ghost=b.cloneNode(true);ghost.classList.remove('dragging');
 ghost.style.cssText='position:fixed;pointer-events:none;z-index:6;transform:translate(-50%,-125%);opacity:.9;box-shadow:0 4px 14px #35266522';
 document.body.append(ghost);
}
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('.token');
 if(!b||d.manual||e.pointerType==='touch'||e.button!==0||!e.isPrimary)return;
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,b};
 b.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 if(!pointer||pointer.id!==e.pointerId)return;
 if(!ghost&&Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY)>4)makeGhost(pointer.b);
 if(ghost)moveTouch(e);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
 if(!pointer||pointer.id!==e.pointerId)return;
 pointer=null;
 if(!ghost)return;
 ghost.remove();ghost=null;
 if(e.type==='pointerup'&&drag&&canvas.contains(document.elementFromPoint(e.clientX,e.clientY)))dropAt(e.clientX,e.clientY);
 else endDrag();
 ignoreUntil=Date.now()+60;
});
document.addEventListener('touchstart',e=>{
 const b=e.target.closest('.token');if(!b||d.manual||e.touches.length!==1)return;
 clearTimeout(touchTimer);
 touchTimer=setTimeout(()=>{
  makeGhost(b);moveTouch(e.touches[0]);
 },300);
},{passive:true});
function moveTouch({clientX:x,clientY:y}){
 ghost.style.left=x+'px';ghost.style.top=y+'px';
 const over=canvas.contains(document.elementFromPoint(x,y));
 canvas.classList.toggle('over',over);mark(over?position(x,y):d.pos);
 if(!over&&(y<80||y>innerHeight-80))window.scrollBy(0,y<80?-17:17);
}
document.addEventListener('touchmove',e=>{clearTimeout(touchTimer);if(ghost){e.preventDefault();moveTouch(e.touches[0])}},{passive:false});
for(const evt of ['touchcancel','touchend'])document.addEventListener(evt,e=>{
 clearTimeout(touchTimer);if(!ghost)return;ghost.remove();ghost=null;
 const {clientX:x,clientY:y}=e.changedTouches[0];
 if(evt==='touchend'&&drag&&canvas.contains(document.elementFromPoint(x,y)))dropAt(x,y);else endDrag();
 ignoreUntil=Date.now()+350;
});
function clearResult(){
 $('results').classList.remove('ready');
 $('resultcount').textContent='';$('feedback').textContent='Submit your query to see the result here.';
}
function feedbackError(msg){
 let explanation='';
 if(/no such column/i.test(msg))explanation='A column or alias is not visible in this part of the query.';
 else if(/no such table/i.test(msg))explanation='That table is not in this question’s database.';
 else if(/ambiguous column/i.test(msg))explanation='More than one table has that column name.';
 else if(/syntax error/i.test(msg))explanation='SQLite could not parse this part of the statement. The problem may begin just before it.';
 else if(/incomplete input/i.test(msg))explanation='The statement ended while SQLite was still expecting more input.';
 else if(/misuse of aggregate/i.test(msg))explanation='This aggregate is in a position where SQLite cannot use it.';
 else if(/no such function/i.test(msg))explanation='This function is unavailable in the practice engine.';
 return '<strong class="failure">'+esc(msg)+'</strong>'+explanation;
}
function stop(){
 clearTimeout(timer);if(worker){worker.terminate();worker=null}
 $('submit').disabled=false;
}
function show({result,error,mismatch,ok}){
 $('results').classList.add('ready');
 stop();
 if(ok){solved.add(index);progress();save()}
 $('resultcount').textContent=result?rowcount(result.rows.length):'';
 $('feedback').innerHTML=(ok?'<strong class="success">'+icon('check')+' Correct!</strong>Your output matches all three datasets.':error?feedbackError(error):'<strong class="failure">Output differs</strong>'+esc(mismatch))+(result?table(result.columns,result.rows):'');
 if($('results').getBoundingClientRect().bottom>innerHeight)$('results').scrollIntoView({block:'nearest',behavior:'smooth'});
}
const url=URL.createObjectURL(new Blob([$('runtime').textContent],{type:'text/javascript'}));
$('submit').onclick=()=>{
 const sql=query().trim();if(!sql)return show({error:'Build a query before submitting.'});
 stop();$('feedback').textContent='Running locally…';$('resultcount').textContent='';$('submit').disabled=true;
 try{
  const w=worker=new Worker(url);
  w.onmessage=e=>{if(w===worker)show(e.data)};
  w.onerror=()=>{if(w===worker)show({error:'SQLite could not start here. Open the downloaded HTML file in Chrome, Firefox or Edge.'})};
  w.postMessage({seeds:[0,1,2].map(i=>q.names.map(n=>schema[n].seeds[i]).join('')),query:sql,expect:q.expect,width:q.columns.length,sorted:q.sorted});
  timer=setTimeout(()=>show({error:'Execution stopped at the 4-second practice limit.'}),4000);
 }catch{show({error:'This preview blocks local workers. Open the downloaded file in a browser to run SQL.'})}
};

