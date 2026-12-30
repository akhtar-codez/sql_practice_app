function execute(SQL,seed,query){
 const db=new SQL.Database();
 try{
  db.exec(seed+' PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
  let output;
  if(query.length>16000||query.includes('\0'))throw Error('The query is too long or contains an invalid character.');
  const clean=query.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/,'');
  if(!/^(select|with|values)\b/i.test(clean))throw Error('Only a single read-only query can run here.');
  if(/\b(?:randomblob|zeroblob|load_extension|writefile|readfile|printf|format)\s*\(/i.test(query))throw Error('That function is disabled in the practice database.');
  for(const stmt of db.iterateStatements(query)){
    if(output)throw Error('Submit just one statement at a time.');
    const columns=stmt.getColumnNames(),rows=[];
    if(!columns.length)throw Error('The query must return a result table.');
    let chars=0;
    while(stmt.step()){
     if(rows.length>=500)throw Error('Over 500 rows returned. This practice database limits results to 500 rows.');
     const row=stmt.get();
     chars+=JSON.stringify(row).length;
     if(chars>100000)throw Error('The result exceeds the practice size limit.');
     rows.push(row);
    }
    output={columns,rows};
  }
  if(!output)throw Error('Enter a query before submitting.');
  return output;
 }finally{db.close()}
}
function compare(result,expected,width,sorted){
 const rows=result.rows;
 if(result.columns.length!==width)return 'Your result has '+result.columns.length+(result.columns.length===1?' column':' columns')+'. The target has '+width+'.';
 if(rows.length!==expected.length)return 'Your result has '+rows.length+(rows.length===1?' row':' rows')+'. The target has '+expected.length+'.';
 const same=(a,b)=>a.every((v,i)=>v===b[i]||(typeof v==='number'&&typeof b[i]==='number'&&Math.abs(v-b[i])<1e-8));
 const pool=expected.slice();
 for(const row of rows){
  const index=pool.findIndex(other=>same(row,other));
  if(index<0)return 'The row count matches, but some values, duplicates or column positions differ.';
  pool.splice(index,1);
 }
 if(sorted&&rows.some((row,i)=>!same(row,expected[i])))return 'The rows match, but their order differs from the requested order.';
 return '';
}
self.onmessage=async({data})=>{
 let result;
 try{
  const {seeds,query,expect,width,sorted}=data;
  const SQL=await initSqlJs();
  for(let i=0;i<seeds.length;i++){
   const current=execute(SQL,seeds[i],query);
   if(!i)result=current;
   const mismatch=compare(current,expect[i],width,sorted);
   if(mismatch)return self.postMessage({result,mismatch:i?'The sample matches. On another dataset, '+mismatch[0].toLowerCase()+mismatch.slice(1):mismatch});
  }
  self.postMessage({result,ok:true});
 }catch(err){self.postMessage({result,error:err.message})}
};
