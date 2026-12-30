const fs=require('fs'), {DatabaseSync}=require('node:sqlite'), {tables,questions}=require('./data.cjs');
const read=p=>fs.readFileSync(p,'utf8');
const quote=v=>v===null?"NULL":typeof v==="number"?String(v):"'"+v.replaceAll("'","''")+"'";
const schema={};
for(const [name,[fields,keys,data]] of Object.entries(tables)){
 const cols=fields.split(' ');
 const decl=cols.map((c,i)=>c+" "+(data[0].some(row=>typeof row[i]==='string')?'TEXT':'INTEGER')+(!i?' PRIMARY KEY':'')+(keys[c]?' REFERENCES '+keys[c].replace(/(\w+)\.(\w+)/,'$1($2)'):''));
 const seeds=data.map(rows=>"CREATE TABLE "+name+"("+decl.join(',')+"); INSERT INTO "+name+" VALUES "+rows.map(r=>"("+r.map(quote).join(',')+")").join(',')+";");
 schema[name]={cols,keys,rows:data[0],seeds};
}
const tasks=questions.map(([title,prompt,source,values,sorted,answer,options={}],n)=>{
 const names=source.split(' ');let columns;
 const expect=[0,1,2].map(i=>{
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=OFF;'+names.map(n=>schema[n].seeds[i]).join(''));
 if(db.prepare('pragma foreign_key_check').all().length)throw Error('Foreign keys');
 const stmt=db.prepare(answer);stmt.setReturnArrays(true);const rows=stmt.all(); columns=stmt.columns().map(c=>c.name);db.close();return rows});
 return {id:options.id||'q'+(n+1), revision:options.revision||1,
 section:options.section||(n<16?'SQL essentials':'JOIN practice'),
 difficulty:options.difficulty||(n<5||(n>=16&&n<=17)?'Moderate':n<11||(n>=18&&n<=19)?'Advanced':'Interview'),title,prompt,names,values,sorted,columns,expect};
});
fs.writeFileSync('cases.json',JSON.stringify({schema,tasks}));
if(new Set(tasks.map(t=>t.id)).size!==tasks.length)throw Error('Duplicate question ID');
let html=read('page.html');
const libs=['sql.js','@fontsource-variable/inter','@fontsource-variable/jetbrains-mono'];
for(let font of ['inter','jetbrains-mono']) html=html.replace('@@'+font,fs.readFileSync('node_modules/@fontsource-variable/'+font+'/files/'+font+'-latin-wght-normal.woff2').toString('base64'));
html=html.replace('@@licenses',()=>libs.map(lib=>read('node_modules/'+lib+'/LICENSE')).join('\n').replaceAll('--','- -'))
.replace('@@data',()=>JSON.stringify({schema,tasks}).replaceAll('<','\\u003c')).replace('@@worker',()=>read('node_modules/sql.js/dist/sql-wasm-inline.js')+'\n'+read('worker.js')).replace('@@main',()=>read('app.js')).replace('@@sheet',()=>read('sheet.js'));
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',html);
fs.writeFileSync('dist/bank.json',JSON.stringify({tasks}));
