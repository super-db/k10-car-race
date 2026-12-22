import {bays} from './bays.mjs';
// Local coordinates, metres. +Z south, +X east. Provisional set dressing.
export const inMarket=(x,z)=>(z>-145&&z<132&&x>-30&&x<40)||(z>=120&&z<615&&bays.some(([X,Z])=>Math.abs(z-Z)<21&&Math.abs(x-X)<24));
export function layout(){
 const parts=[],solid=[],signs=[],lights=[];
 const box=(x,y,z,w,h,d,c,block=false,shape='box')=>{
   parts.push({x,y,z,w,h,d,c,shape});
   if(block)solid.push({x,z,a:w/2,b:d/2});
 };
 const charcoal=0x272f36,steel=0x5a6261,cream=0xf2e6cf,yellow=0xe6aa27;
 const paint=[0xccb090,0xe0d5bc,0xadc3c1,0xc58675,0xb7b5a3,0xd2b687];
 const trim=[0x973833,0x246273,0x35456a,0xc77823,0x276455,0x72334c];
 const names=[
   ['Brahmaputra Stores','ব্ৰহ্মপুত্ৰ ষ্টোৰ্ছ'],['TEA & SNACKS','চাহ আৰু জলপান'],['ASSAM TEXTILES','অসম বস্ত্ৰালয়'],
   ['MOBILE CARE','মোবাইল কেয়াৰ'],['MEDICAL HALL','মেডিকেল হল'],['FRESH MART','ফ্ৰেছ মাৰ্ট'],
   ['BOOK HOUSE','বুক হাউচ'],['BAKERY','বেকাৰী'],['BIHPURIA FOOTWEAR','বিহপুৰীয়া ফুটৱেৰ'],
   ['HARDWARE','হাৰ্ডৱেৰ'],['TAILORS','টেইলাৰ্ছ'],['BICYCLE WORKS','চাইকেল ৱৰ্কছ']
 ];
 let n=0;
 function row(front,dir,from,count,step=5.2,drift=0){
  for(let i=0;i<count;i++){
   let k=n++,z=from+step*(i+.5),x=front+drift*i,depth=front===7.6?2.35:front===8.5?3.15:5.2,fac=paint[(k*5+i)%6],accent=trim[(k*7+Math.floor(k/4))%6];
   let floors=1+(k*7%5>0?1:0)+(k%4===0?1:0),H=3.65+(floors-1)*2.95;
   const f=(o,y,dz,w,h,d,c,b=false)=>box(x+dir*o,y,z+dz,w,h,d,c,b);
   f(-depth/2,H/2,0,depth,H,step-.04,fac,true);
   f(-depth/2+.25,H+.08,0,depth+.65,.16,step,steel);
   f(.64,.17,0,1.6,.30,step,0x958d81);
   f(.05,1.48,0,.14,2.45,step-.55,k%5===0?steel:0x283940);
   for(let side of [-1,1])f(.15,1.58,side*(step/2-.15),.4,3.1,.26,cream);
   if(k%5===0){
    for(let h=.5;h<2.65;h+=.18)f(.14,h,0,.04,.025,step-.62,0x919794);
   }else{
    for(let t=0;t<3;t++){
     f(.28,.58+t*.5,0,.5,.07,step-.85,0x896b51);
     for(let q=0;q<6;q++)f(.34,.8+t*.5,(q-2.5)*.55,.27,.35,.45,[...trim,cream,yellow][(k+q+t*3)%8]);
    }
   }
   f(.21,3.13,0,.3,.8,step-.18,accent);
   const [en, as] = names[k%names.length];
   signs.push({x:x+dir*.375,y:3.13,z,dir,text:en,sub:as,width:step-.3,c:accent});
   for(let a=0;a<8;a++) f(.85,2.7,(a-3.5)*step/8,1.72,.095,step/8,a%2&&k%3===0?cream:accent);
   f(1.65,2.59,0,.08,.19,step,accent);
   for(let l=1;l<floors;l++){
    let y=3.55+2.95*(l-1);
    for(let side of [-1,1]){
      f(.06,y+1.4,side*1.12,.15,1.87,1.62,cream);
      f(.15,y+1.4,side*1.12,.07,1.68,1.42,0x37505a);
      f(.21,y+1.4,side*1.12,.06,1.68,.07,cream);
    }
    f(.38,y+.05,0,1.24,.16,step,cream);
    for(let j=0;j<9;j++) f(.94,y+.55,(j-4)*step/9,.045,1,.045,steel);
    f(.94,y+1,0,.07,.08,step,charcoal);
   }
   if(k%3===1){
    for(let a of [-.63,.63])box(x+dir*2.1,.52,z+a,.16,.76,.76,charcoal,false,'wheel');
    f(2.1,.86,0,.48,.39,1.17,accent);f(2.1,1.13,-.18,.44,.16,.84,charcoal);
    f(2.1,1.11,.56,.09,.83,.09,steel);f(2.1,1.47,.56,.79,.08,.09,charcoal);
   }
  }
 }
 // Keep side streets and the police entrance open.
 row(-11,1,-139,8);row(9,-1,-139,5);
 row(-10,1,-76,11);row(10,-1,-76,11);
 row(-11,1,-18,2);row(21,-1,3,9,5.2,.12);
 row(23,-1,50,13,5.2,.43);
 row(7.6,-1,35,6,5,0);row(8.5,-1,65,11,5,.26);
 row(-11,1,79,9,5.1,.06);
 // Limit paving to actual frontages and distinguish parking from road.
 for(const [x,z,w,d] of [[-7,-91,6,105],[7,-92,5,104],[-7.4,-20,6,38],[7,-27,5,14],[-8,12,5,38],[17.9,23,5,42],[4,51,5,31],[-8,95,5,53],[5,94,5,56],[21,78,5,62]])
   box(x,.028,z,w,.052,d,0x998771)
 for(let i=0;i<11;i++)box(-4+i*.75,.174,-81,.38,.014,2.5,0xded7c4)
 // Daily Market corner, awning and boundary
 box(-15,1,25,13,2,.22,0xb66583,true)
 box(-15,3.7,13.5,11,7,7,0xe7bc65,true)
 box(-15,7.25,13.5,12,.2,8,cream)
 for(let i=0;i<4;i++){
   box(-19+i*2.6,5.4,17.06,1.3,1.6,.14,0x38444b)
   box(-19+i*2.6,1.6,17.06,2.2,2.95,.15,0x534446)
   box(-19+i*2.6,3.25,17.65,2.55,.22,1.55,0x73567d)
 }
 // Fenced planted tip of clock island
 for(let i=0;i<9;i++){
   const z=-2-i*.79,w=1.45-i*.14
   box(4.5,.31,z,w*2,.36,.81,i%2?0xa23831:cream)
   box(4.5,.55,z,w*1.8,.26,.75,0x566c39)
   for(const side of [-1,1]){
     box(4.5+side*w,.91,z,.055,1,.055,steel)
     box(4.5+side*w,1.38,z,.08,.08,.84,steel)
   }
 }
 // Railings stop before the tower. Road direction south on east side.
 for(let i=0;i<22;i++){
   let z=-77+i*2.4,x=(z+22)*.0048;
   box(x,.355,z,.48,.40,2.4,i%2?charcoal:yellow,true);
   box(x,.91,z-1.12,.36,1.18,.34,i%2?yellow:charcoal);
   box(x,1.54,z-1.12,.41,.12,.41,cream);
   for(let h of [.65,1.33])box(x,h,z,.07,.07,2.4,charcoal);
   for(let j=0;j<7;j++)box(x,.98,z-.85+j*.3,.04,.7,.04,steel);
 }
 // Traffic Point mast and directional signal heads
 for(let [x,z,s] of [[4.2,-104,-1],[-6.2,-79,1]]){
   box(x,3,z,.19,6,.19,yellow,true);
   box(x+s*1.85,5.9,z,3.9,.16,.15,steel);
   for(let [X,Y] of [[x,3.95],[x+s*3.5,5.45]]){
    box(X,Y,z,.56,1.48,.28,charcoal);
    lights.push({x:X,y:Y,z:z+s*.16,s});
   }
 }
 // Police compound, gate and pedestrian frontage
 for(let [z,len] of [[34,21],[66,23]]){
   box(-8.3,1,z,.34,2,len,0xb1a39f,true);
   box(-8.3,2.05,z,.5,.14,len,steel);
   for(let a=-9;a<=9;a+=3)box(-8.3,1,z+a,.48,2.32,.42,0xd5c9bf);
 }
 for(let z of [44,55])box(-8.3,1.53,z,.8,3,.8,cream,true);
 signs.push({x:-7.84,y:1.53,z:39,dir:1,text:'BIHPURIA POLICE STATION',width:6,c:0x173354});
 for(let z of [27,32,37,42,57,62,67,72]){
  box(-6.65,.48,z,.35,.72,.35,0xd3532e);box(-6.65,.62,z,.37,.11,.37,cream);
 }
 for(let z of [-125,-101,-71,-45,-20,10,31,59,90,116]){
   box(-8.1,3.75,z,.19,7.5,.19,steel);
   box(-8.1,7,z,2,.1,.11,steel);
 }
 for(const [X,Z,angle,side] of bays){
   const ids=[parts.length,solid.length,signs.length],C=Math.cos(angle),S=Math.sin(angle);
   row(side*8.2,-side,-3.125,1,6.25);
   box(side*6,.04,0,5.8,.08,6.55,0xaba091);
   box(side*5.5,.09,0,.32,.04,6.25,0x635f56);
   for(const [j,arr] of [parts,solid,signs].entries())for(let i=ids[j];i<arr.length;i++){
      const q=arr[i],x=q.x,z=q.z;q.x=X+C*x+S*z;q.z=Z-S*x+C*z;q.angle=angle;
   }
 }
 return {parts,solid,signs,lights};
}
export function installMarket(T,scene){
 const {parts,signs,solid,lights}=layout(),group=new T.Group();group.name='Bihpuria Street Market';scene.add(group);
 // Subtle weathered plaster procedural texture so instanced market buildings feel tactile
 const pCan=document.createElement('canvas');pCan.width=128;pCan.height=128;
 const pCtx=pCan.getContext('2d');pCtx.fillStyle='#dcd8d0';pCtx.fillRect(0,0,128,128);
 for(let i=0;i<900;i++){
   const v=185+Math.floor(Math.random()*58);
   pCtx.fillStyle=`rgb(${v},${v-2},${v-5})`;
   pCtx.fillRect(Math.random()*128,Math.random()*128,4,4);
 }
 const plasterTex=new T.CanvasTexture(pCan);plasterTex.wrapS=plasterTex.wrapT=T.RepeatWrapping;plasterTex.colorSpace=T.SRGBColorSpace;
 const m=new T.Matrix4();
 for(const shape of ['box','wheel']){
   const items=parts.filter(p=>p.shape===shape);
   const geo=shape==='box'?new T.BoxGeometry():new T.TorusGeometry(.39,.11,6,16).rotateY(Math.PI/2);
   const mat=shape==='box'
     ? new T.MeshStandardMaterial({map:plasterTex,bumpMap:plasterTex,bumpScale:0.06,roughness:.86})
     : new T.MeshStandardMaterial({roughness:.62,metalness:.25});
   const mesh=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(({x,y,z,w,h,d,c,angle=0},i)=>{mesh.setMatrixAt(i,m.makeRotationY(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z));mesh.setColorAt(i,new T.Color(c));});
   mesh.receiveShadow=true;mesh.castShadow=shape==='box';group.add(mesh);
 }
 const boards=new Map();
 for(const {x,y,z,dir,text,sub,width,c,angle=0} of signs){
   const key=text+(sub||'')+c;
   if(!boards.has(key)){
    const a=document.createElement('canvas');a.width=512;a.height=112;
    const ctx=a.getContext('2d');ctx.fillStyle='#'+c.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,112);
    ctx.strokeStyle='rgba(255,255,255,0.78)';ctx.lineWidth=6;ctx.strokeRect(4,4,504,104);
    ctx.fillStyle='#ffffff';ctx.textAlign='center';
    if(sub){
      ctx.font='bold 40px sans-serif';ctx.fillText(text,256,50,476);
      ctx.fillStyle='#fef08a';ctx.font='600 28px sans-serif';ctx.fillText(sub,256,88,476);
    }else{
      ctx.font='bold 44px sans-serif';ctx.fillText(text,256,68,476);
    }
    const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;
    boards.set(key,new T.MeshBasicMaterial({map:t}));
   }
   const b=new T.Mesh(new T.PlaneGeometry(width,.82),boards.get(key));b.position.set(x,y,z);b.rotation.y=dir*Math.PI/2+angle;group.add(b);
 }
 const lampsA=[0xff3320,0xffbc13,0x25ff93].map(()=>new T.MeshBasicMaterial());
 const lampsB=[0xff3320,0xffbc13,0x25ff93].map(()=>new T.MeshBasicMaterial());
 for(const {x,y,z,s} of lights) (s<0?lampsA:lampsB).forEach((mat,i)=>{
   const l=new T.Mesh(new T.SphereGeometry(.18,12,8),mat);l.position.set(x,y+.44-i*.44,z);group.add(l);
 });
 for(const x of [-8.9,-8.1,-7.3]){
   const pts=[];for(let z=-125;z<=116;z+=1)pts.push(new T.Vector3(x,6.97-.42*Math.abs(Math.sin((z+125)*Math.PI/27)),z));
   group.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x292525})));
 }
 return {group,tick(t){
   const ph=t%28;
   const aIdx=ph<12?2:ph<14?1:0;
   const bIdx=(ph>=14&&ph<26)?2:(ph>=26?1:0);
   lampsA.forEach((l,i)=>l.color.setHex(i===aIdx?[0xff3320,0xffbc13,0x25ff93][i]:0x242422));
   lampsB.forEach((l,i)=>l.color.setHex(i===bIdx?[0xff3320,0xffbc13,0x25ff93][i]:0x242422));
 },
 solid};
}
