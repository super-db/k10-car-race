// Two discs approximate the car body. Resolve contacts along the surface normal.
export function wall(pos,r,b){
 const x=b.x??b.cx,z=b.z??b.cz,a=b.a??b.hx,h=b.b??b.hz
 if(Math.abs(x-pos.x)>a+h+r||Math.abs(z-pos.z)>a+h+r)return
 const c=Math.cos(b.angle||0),s=Math.sin(b.angle||0)
 const u=(pos.x-x)*c-(pos.z-z)*s,v=(pos.x-x)*s+(pos.z-z)*c
 let dx=u-Math.max(-a,Math.min(a,u)),dz=v-Math.max(-h,Math.min(h,v)),len=Math.hypot(dx,dz)
 if(len>=r)return
 if(len){dx/=len;dz/=len}
 else if(a-Math.abs(u)<h-Math.abs(v)){dx=Math.sign(u)||1;len=Math.abs(u)-a}
 else{dz=Math.sign(v)||1;len=Math.abs(v)-h}
 return {x:c*dx+s*dz,z:c*dz-s*dx,depth:r-len}
}
// Four hull stations prevent thin railings/poles from slipping between bumper discs.
export function solve(s,pos,yaw,boxes,vehicles,hit){
 const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx
 for(const arm of [1.55,0.55,-0.55,-1.55]){
  const p={x:pos.x+arm*fx,z:pos.z+arm*fz}
  function impulse(n,v){
   if(!n)return
   const tangent=n.x*rx+n.z*rz,forward=n.x*fx+n.z*fz
   const closing=-(s.vel*forward+(s.sideVel+arm*s.rot)*tangent-(v?(v.vx||0)*n.x+(v.vz||0)*n.z:0))
   // Realistic mass-ratio separation (Verona ~1430 kg vs Indian E-Rickshaw ~420 kg)
   const share=v?0.28:1
   pos.x+=n.x*n.depth*share;pos.z+=n.z*n.depth*share
   p.x+=n.x*n.depth*share;p.z+=n.z*n.depth*share
   if(v){
    v.mesh.position.x-=n.x*n.depth*0.72;v.mesh.position.z-=n.z*n.depth*0.72
    v.free=true
   }
   if(closing<=0)return
   const rickMass=420
   const restitution=v?1.28:1.12
   const j=restitution*closing/(1+(arm*tangent)**2/1.95+(v?s.car.weight/rickMass:0))
   s.vel+=j*forward;s.sideVel+=j*tangent;s.rot=Math.max(-2.2,Math.min(2.2,s.rot+arm*tangent*j/2.1))
   if(v){
    const kick=Math.min(12.5,j*(s.car.weight/rickMass))
    v.vx=(v.vx||0)-n.x*kick;v.vz=(v.vz||0)-n.z*kick
    v.spin=Math.max(-1.8,Math.min(1.8,kick*0.14*(tangent<0?-1:1)))
    v.dent=Math.min(.28,(v.dent||0)+Math.max(0,closing-2.5)*.012)
   }
   if(closing>1.9){
    // Keep tyres undamaged (zero flat tyres on impact); soften minor scrape damage
    if(s.tyreDamage)for(let k=0;k<4;k++)s.tyreDamage[k]=0
    if(closing>4.5){
     s.damage=Math.min(1,s.damage+Math.min(v?.03:.22,Math.max(0,j-1.5)*.010))
     s.engineDamage=0;s.bodyWear=s.damage
    }
    s.pitchRate+=Math.min(.8,j*.045)
    hit(p,n,closing,!!v)
   }
  }
  for(const list of boxes)for(const b of list)impulse(wall(p,.99,b))
  for(const v of vehicles){
   if(!v.ready)continue
   const dx=p.x-v.mesh.position.x,dz=p.z-v.mesh.position.z,len=Math.hypot(dx,dz)
   if(len<2.11)impulse({x:len?dx/len:1,z:len?dz/len:0,depth:2.11-len},v)
  }
 }
}
export function coast(v,dt,boxes){
 const p=v.mesh.position
 v.vx=(v.vx||0)*Math.exp(-1.55*dt);v.vz=(v.vz||0)*Math.exp(-1.55*dt)
 v.spin=(v.spin||0)*Math.exp(-2*dt)
 p.x+=dt*v.vx;p.z+=dt*v.vz;v.mesh.rotation.y+=v.spin*dt
 v.mesh.rotation.z=v.spin*.09;v.mesh.scale.z=1-(v.dent||0)*.6;v.mesh.scale.y=1-(v.dent||0)*.35
 if(Math.abs(v.vx)+Math.abs(v.vz)<.01)return
 for(const list of boxes)for(const b of list){
  const n=wall(p,1.13,b);if(n){p.x+=n.depth*n.x;p.z+=n.depth*n.z;v.vx*=.22;v.vz*=.22}
 }
}
