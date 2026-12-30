const {schema,tasks}=require('./cases.json'),{questions}=require('./data.cjs'),assert=require('node:assert'),fs=require('fs');
const initSqlJs=require('./node_modules/sql.js/dist/sql-wasm-inline.js');
const self={postMessage:x=>self.result=x};
eval(fs.readFileSync('worker.js','utf8'));
async function check(i,query){
 const q=tasks[i];
 await self.onmessage({data:{seeds:[0,1,2].map(k=>q.names.map(n=>schema[n].seeds[k]).join('')),query,expect:q.expect,width:q.columns.length,sorted:q.sorted}});
 return self.result;
}
(async()=>{
 for(let i=0;i<tasks.length;i++){
 let res=await check(i,questions[i][5]+';');
 assert.ok(res.ok,JSON.stringify(res));
 }
 console.log('All reference solutions passed all datasets');
 const extras=[
 [0,'select name as student, marks AS score from students where 85<=marks order by 2 desc','ok'],
 [0,'select name, marks from students order by marks desc limit 3','mismatch'],
 [0,'select name,marks from students where marks>=85 order by marks','mismatch'],
 [0,'SELECT FROM x','error'],
 [0,'SELECT 1; SELECT 2','error'],
 [0,'UPDATE students SET marks=1','error'],
 [0,'WITH x AS (SELECT 1) DELETE FROM students RETURNING *','error'],
 [0,'select * from students','mismatch'],
 [1,'select city from students where marks > 80 group by city order by 1','ok'],
 [6,'select dept_name, count(emp_name) from employees right join departments using(dept_id) group by dept_name','ok'],
 [12,'select distinct salary from employees order by salary desc limit 1 offset 1','ok'],
 [13,'with t as (select *,rank() over(partition by dept_id order by salary desc) r from employees) select dept_name,emp_name,salary from t join departments using(dept_id) where r = 1','ok']];
 for(const [i,sql,key] of extras){const res=await check(i,sql);assert.ok(res[key],JSON.stringify(res))}
 console.log('12 extra checks passed');
})()
