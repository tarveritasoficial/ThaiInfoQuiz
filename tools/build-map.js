// Builds data/map.json (what the game downloads) from data/thailand-provinces.geojson
// (the source of truth). Run after editing the source: node tools/build-map.js
// Every boundary point is kept. Points are projected to a 900x1040 canvas, stored as
// integers in steps of 1/SCALE canvas units, and written as relative SVG path deltas.
const fs=require('fs'),path=require('path');
const SCALE=Number(process.env.SCALE||20),W=900,H=1040,PAD=24;
const file=n=>path.join(__dirname,'..','data',n);
const {features}=JSON.parse(fs.readFileSync(file('thailand-provinces.geojson'),'utf8'));
const ringsOf=g=>g.type==='Polygon'?g.coordinates:g.coordinates.flat();
let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
for(const f of features)for(const ring of ringsOf(f.geometry))for(const [x,y] of ring){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
const scale=Math.min((W-PAD*2)/(maxX-minX),(H-PAD*2)/(maxY-minY));
const ox=(W-(maxX-minX)*scale)/2,oy=(H-(maxY-minY)*scale)/2;
const project=([x,y])=>[Math.round((ox+(x-minX)*scale)*SCALE),Math.round((oy+(maxY-y)*scale)*SCALE)];
// Space only where needed: a minus sign already separates two numbers.
const join=nums=>nums.map((n,i)=>(i&&n>=0?' ':'')+n).join('');
function pathData(geometry){
  return ringsOf(geometry).map(ring=>{
    const points=ring.map(project);let [px,py]=points[0];const deltas=[];
    for(const [x,y] of points.slice(1)){if(x!==px||y!==py)deltas.push(x-px,y-py);px=x;py=y;}
    return 'M'+join(points[0])+'l'+join(deltas)+'z';
  }).join('');
}
const provinces=features.map(f=>({code:f.properties.code,name:f.properties.name_en,d:pathData(f.geometry)}))
  .sort((a,b)=>a.name.localeCompare(b.name));
const out=JSON.stringify({scale:SCALE,width:W,height:H,provinces})+'\n';
if(require.main===module){fs.writeFileSync(file('map.json'),out);console.log('data/map.json',out.length,'bytes');}
module.exports=out;
