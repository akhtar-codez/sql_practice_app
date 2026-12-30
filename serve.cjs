const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const paths = new Map([['/', 'index.html'], ['/index.html','index.html'], ['/sheet','index.html'], ['/QueryBlocks.html','index.html'], ['/api/bank','bank.json'], ['/bank.json','bank.json']]);
const port = Number(process.env.PORT || 3000);
createServer((req, res) => {
  const path = paths.get(new URL(req.url, 'http://localhost').pathname);
  if (!path) return res.writeHead(404).end('Not found');
  res.writeHead(200, {'Content-Type':path.endsWith('.json')?'application/json':'text/html; charset=utf-8','Cache-Control':'no-cache'});
  res.end(readFileSync('dist/' + path));
}).listen(port,'127.0.0.1',()=>console.log('QueryBlocks on http://127.0.0.1:'+port));
