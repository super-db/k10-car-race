export function streets(T,scene,car,sun,sky,weather){
 let mode=0,shake=0,last=-1,idx=0,dIdx=0
 weather.onclick=()=>{mode=(mode+1)%3;weather.textContent=['☀ Clear','☁ Cloud','☂ Rain'][mode]}
 const drops=new Float32Array(2400)
 for(let i=0;i<drops.length;i++)drops[i]=(Math.random()-.5)*36
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(drops,3))
 const rain=new T.Points(geo,new T.PointsMaterial({size:.058,color:0xd5efff,opacity:.75,transparent:true}))
 scene.add(rain)
 const dust=Array.from({length:36},()=>{const m=new T.Mesh(new T.BoxGeometry(.13,.13,.13),new T.MeshLambertMaterial({color:0xab9984}));m.visible=false;scene.add(m);return m})
 const scars=Array.from({length:14},()=>{const m=new T.Mesh(new T.PlaneGeometry(1.2,.62),new T.MeshBasicMaterial({color:0x402f26,transparent:true,opacity:.58,side:T.DoubleSide}));m.visible=false;scene.add(m);return m})
 // Break-off vehicle debris shards (yellow canopy, red sheet metal, black frame bars, glass/sparks)
 const debrisPalette=[0xfacc15,0xdc2626,0x1f2937,0xe2e8f0,0x0284c7,0xf97316]
 const debris=Array.from({length:64},(_,i)=>{
  const isBar=i%3===0
  const g=isBar?new T.BoxGeometry(.48,.055,.065):new T.BoxGeometry(.26,.045,.19)
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:debrisPalette[i%debrisPalette.length],roughness:.55,metalness:isBar?.6:.25}))
  m.visible=false;m.castShadow=true;scene.add(m);return m
 })
 return {
 hit(p,n,v,vehicle){
  const time=performance.now();if(time-last<85)return;last=time;shake=Math.min(1,v*.065)
  const x=p.x-n.x*.94,z=p.z-n.z*.94
  if(!vehicle&&v>5){const b=scars[idx++%scars.length];b.visible=true;b.position.set(x,.77,z);b.rotation.y=Math.atan2(n.x,n.z);b.rotation.z=Math.random()*.35;b.scale.setScalar(.4+shake)}
  for(let j=0;j<12;j++){
   const b=dust[(idx*11+j)%dust.length];b.position.set(x,.48,z);b.visible=true
   b.userData.vel=new T.Vector3(n.x*3+Math.random()*4-2,Math.random()*6,n.z*3+Math.random()*4-2)
  }
  // Spawn tumbling break-off shards when colliding with a toto/rickshaw (or hard wall hit)
  const count=vehicle?Math.min(14,Math.max(4,Math.round(v*1.1))):Math.min(5,Math.round(v*.45))
  const isBlue=vehicle?.kind==='treo'
  for(let j=0;j<count;j++){
   const d=debris[dIdx++%debris.length]
   d.visible=true
   d.position.set(x+(Math.random()-.5)*.9,0.55+Math.random()*1.1,z+(Math.random()-.5)*.9)
   d.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6)
   const col=vehicle?(j%4===0?0x1f2937:(j%4===1?0xe2e8f0:(isBlue?0x0284c7:(j%2===0?0xfacc15:0xdc2626)))):0x94a3b8
   d.material.color.setHex(col)
   d.userData.vel=new T.Vector3((Math.random()-.5)*6.5-n.x*Math.min(5,v*.55),2.8+Math.random()*5.2,(Math.random()-.5)*6.5-n.z*Math.min(5,v*.55))
   d.userData.rot=new T.Vector3((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14)
   d.userData.life=7.5
  }
 },
 clearDebris(){
  for(const d of debris)d.visible=false
  for(const s of scars)s.visible=false
 },
 update(t,dt,s){
  s.rain=+(mode===2);s.wetness+=(s.rain-s.wetness)*Math.min(1,dt*.85)
  sun.intensity=[2.35,1.1,.52][mode];scene.fog.density=[.00105,.002,.0045][mode]
  sky.uniforms.time.value=t;sky.uniforms.cover.value=[.23,.72,.94][mode]
  rain.visible=mode===2
  if(mode===2){rain.position.copy(car.position);for(let i=1;i<drops.length;i+=3){drops[i]-=dt*22;if(drops[i]<-17)drops[i]+=36}geo.attributes.position.needsUpdate=true}
  shake*=Math.exp(-dt*6)
  for(const b of dust)if(b.visible){b.userData.vel.y-=dt*13;b.position.addScaledVector(b.userData.vel,dt);b.rotation.x+=dt*9;if(b.position.y<.15)b.visible=false}
  for(const d of debris)if(d.visible){
   d.userData.life-=dt
   if(d.userData.life<=0){d.visible=false;continue}
   const v=d.userData.vel
   if(d.position.y>0.16||v.y>0){
    v.y-=dt*14.5
    d.position.addScaledVector(v,dt)
    d.rotation.x+=d.userData.rot.x*dt
    d.rotation.y+=d.userData.rot.y*dt
    d.rotation.z+=d.userData.rot.z*dt
    if(d.position.y<0.16){
     d.position.y=0.16
     v.y=Math.abs(v.y)>1.1?-v.y*0.35:0
     v.x*=0.58;v.z*=0.58
     d.userData.rot.multiplyScalar(0.55)
    }
   }
  }
  return shake*(Math.random()-.5)
 }
 }
}
