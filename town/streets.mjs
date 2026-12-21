export function streets(T,scene,car,sun,sky,weather){
 let mode=0,shake=0,last=-1,idx=0
 weather.onclick=()=>{mode=(mode+1)%3;weather.textContent=['☀ Clear','☁ Cloud','☂ Rain'][mode]}
 const drops=new Float32Array(2400)
 for(let i=0;i<drops.length;i++)drops[i]=(Math.random()-.5)*36
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(drops,3))
 const rain=new T.Points(geo,new T.PointsMaterial({size:.058,color:0xd5efff,opacity:.75,transparent:true}))
 scene.add(rain)
 const dust=Array.from({length:36},()=>{const m=new T.Mesh(new T.BoxGeometry(.13,.13,.13),new T.MeshLambertMaterial({color:0xab9984}));m.visible=false;scene.add(m);return m})
 const scars=Array.from({length:14},()=>{const m=new T.Mesh(new T.PlaneGeometry(1.2,.62),new T.MeshBasicMaterial({color:0x402f26,transparent:true,opacity:.58,side:T.DoubleSide}));m.visible=false;scene.add(m);return m})
 return {
 hit(p,n,v,vehicle){
  const time=performance.now();if(time-last<120)return;last=time;shake=Math.min(1,v*.05)
  const x=p.x-n.x*.94,z=p.z-n.z*.94
  if(!vehicle&&v>5){const b=scars[idx++%scars.length];b.visible=true;b.position.set(x,.77,z);b.rotation.y=Math.atan2(n.x,n.z);b.rotation.z=Math.random()*.35;b.scale.setScalar(.4+shake)}
  for(let j=0;j<12;j++){
   const b=dust[(idx*11+j)%dust.length];b.position.set(x,.48,z);b.visible=true
   b.userData.vel=new T.Vector3(n.x*3+Math.random()*4-2,Math.random()*6,n.z*3+Math.random()*4-2)
  }
 },
 update(t,dt,s){
  s.rain=+(mode===2);s.wetness+=(s.rain-s.wetness)*Math.min(1,dt*.85)
  sun.intensity=[2.35,1.1,.52][mode];scene.fog.density=[.00105,.002,.0045][mode]
  sky.uniforms.time.value=t;sky.uniforms.cover.value=[.23,.72,.94][mode]
  rain.visible=mode===2
  if(mode===2){rain.position.copy(car.position);for(let i=1;i<drops.length;i+=3){drops[i]-=dt*22;if(drops[i]<-17)drops[i]+=36}geo.attributes.position.needsUpdate=true}
  shake*=Math.exp(-dt*6)
  for(const b of dust)if(b.visible){b.userData.vel.y-=dt*13;b.position.addScaledVector(b.userData.vel,dt);b.rotation.x+=dt*9;if(b.position.y<.15)b.visible=false}
  return shake*(Math.random()-.5)
 }
 }
}
