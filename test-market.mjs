import {layout} from './town/market.mjs';
import fs from 'node:fs';
const d=JSON.parse(fs.readFileSync(new URL('./town/bihpuria_map_data.json',import.meta.url)));
const {solid,signs,parts}=layout();
let errors=new Set(),count=0;
for(const [i,r] of d.roads.entries()){
 for(let k=1;k<r.pts.length;k++){
  const [a,b]=r.pts[k-1],[c,e]=r.pts[k];
  if(Math.min(a,c)>41||Math.max(a,c)<-40||Math.min(b,e)>140||Math.max(b,e)<-150)continue;
  const N=Math.ceil(Math.hypot(c-a,e-b)*4);
  for(let j=0;j<=N;j++){
   const X=a+(c-a)*j/N,Z=b+(e-b)*j/N;
   count++;
   for(const o of solid)if(Math.abs(o.x-X)<o.a+1.65&&Math.abs(o.z-Z)<o.b+1.65&&o.a!==.24) errors.add(i+' '+o.x+' '+o.z);
  }
 }
}
for(let z=-75;z<-26;z+=.25)for(let x of [-2.6,2.35])for(let o of solid)if(Math.abs(o.x-x)<o.a+1.65&&Math.abs(o.z-z)<o.b+1.65)errors.add('divider');
console.log({count,shops:signs.length-1,parts:parts.length,errors:[...errors]});
if(errors.size)process.exitCode=1;
