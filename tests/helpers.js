// Minimal static server + browser helpers. Run tests with: node tests/e2e.js
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const types={'.html':'text/html','.json':'application/json','.geojson':'application/geo+json'};
function serve(){return new Promise(done=>{const s=http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith(path.sep))p+='index.html';fs.readFile(p,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',types[path.extname(p)]||'application/octet-stream');r.end(d);});});s.listen(0,()=>done({url:'http://localhost:'+s.address().port+'/ThaiInfoQuiz/',close:()=>s.close()}));
  // Serve under the same sub-path as GitHub Pages so relative URLs are exercised.
  const [handler]=s.listeners('request');s.removeAllListeners('request');s.on('request',(q,r)=>{q.url=q.url.replace(/^\/ThaiInfoQuiz/,'');handler(q,r);});});}
module.exports={serve,chromium,devices,root};
