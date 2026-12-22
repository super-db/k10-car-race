import * as T from 'three'
const cube=new T.BoxGeometry(),mats=new Map()
function box(g,x,y,z,w,h,d,c){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}))
 const o=new T.Mesh(cube,mats.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o);return o
}
export function school(g){
 const plaster=0xe5dfd1,blue=0xb6c9d9
 box(g,0,4,-1.2,21,8,7.5,blue)
 box(g,0,8.1,.3,22,.26,11.5,plaster)
 box(g,0,3.97,.2,21.6,.27,10.9,plaster)
 box(g,0,.045,9.7,22,.12,10.5,0xbca68b)
 const tex=new T.TextureLoader().load('./textures/saikia.webp');tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 function panel(x,y,z,w,h,u,v,a,b){
  const geom=new T.PlaneGeometry(w,h),uv=geom.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,(u+a*uv.getX(i))/2048,1-(v+b*(1-uv.getY(i)))/930)
  const o=new T.Mesh(geom,new T.MeshBasicMaterial({map:tex,toneMapped:false}));o.position.set(x,y,z);g.add(o)
 }
 panel(0,6.33,2.59,20.9,3.38,54,6,1910,222)
 panel(0,4.56,5.7,21.5,1.17,0,171,2048,150)
 for(const [x,u,w] of [[-8,22,366],[-3.35,456,350],[3.35,1130,365],[8,1575,365]]){
   box(g,x,1.97,3.27,4.56,3.85,1.4,plaster)
   panel(x,1.82,4,4.29,3.13,u,508,w,338)
   box(g,x,.17,4.74,4.63,.28,1.58,0x968d7f)
   box(g,x,.12,5.74,4.63,.12,.54,0xab9d88)
 }
 box(g,0,1.86,2.62,2.15,3.6,.08,0x15191e)
 for(const x of [-10.4,-5.7,-1.12,1.12,5.7,10.4]){
  box(g,x,1.96,4.12,.24,3.9,.4,plaster);box(g,x,7.88,4.25,.22,.27,3.4,plaster)
 }
 for(let i=0;i<=16;i++)box(g,-10.5+1.31*i,5.43,5.52,.05,.81,.05,0xbcc1bf)
 for(let y of [5.24,5.54,5.84])box(g,0,y,5.52,21.1,.048,.05,0xd6dbde)
 for(let i=0;i<3;i++)box(g,0,7.5+i*.22,8,.034,.032,28,0x1d1b1c).rotation.y=1.45
}
export function bazaar(scene,points,solid){
 const batches=new Map(),dummy=new T.Object3D()
 function part(x,y,z,w,h,d,c,a){
  dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.scale.set(w,h,d);dummy.updateMatrix()
  if(!batches.has(c))batches.set(c,[])
  batches.get(c).push(dummy.matrix.clone())
 }
 let n=0
 for(let j=1;j<points.length;j++){
  const [X,Z]=points[j-1],[u,v]=points[j],L=Math.hypot(u-X,v-Z),a=Math.atan2(X-u,Z-v),C=Math.cos(a),S=Math.sin(a)
  part((X+u)/2,.032,(Z+v)/2,12,.078,L+.55,0xb39a80,a)
  for(let t=3;t<L-2;t+=5.1)for(let side of [-1,1]){
   const x=X-S*t,z=Z-C*t
   if(x>-24||Math.hypot(x+176.7,z-80.4)<13||Math.hypot(x+104,z+1.2)<6||Math.hypot(x+160,z-7)<6)continue
   const p=(r,y,w,h,d,c,dz=0)=>part(x+C*r*side+S*dz,y,z-S*r*side+C*dz,w,h,d,c,a)
   const H=++n%4?3.55:6.55
   p(7.6,H/2,5,H,4.9,[0xcdad87,0xb8c5af,0xe6c481,0xa7a79e][n%4])
   solid.push({x:x+C*7.6*side,z:z-S*7.6*side,a:2.5,b:2.45,angle:a})
   p(5,1.4,.24,2.65,4.5,0x36342f);p(4.6,.58,.85,.92,4.4,0x825339)
   p(4.63,2.85,1.65,.14,5,[0x735880,0x34606c,0x984733][n%3])
   p(7.6,H,5.5,.14,5,0x786e65)
   if(H>4)p(5,4.86,.3,1.5,2.8,0x38505e)
   for(let k=-2;k<=2;k++)p(4.6,1.19,.66,.31,.69,[0xe38532,0x79a543,0xcd443b][(n+k+3)%3],k*.8)
  }
 }
 for(const [color,list] of batches){const b=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color}),list.length);list.forEach((m,i)=>b.setMatrixAt(i,m));b.castShadow=b.receiveShadow=true;scene.add(b)}
}
