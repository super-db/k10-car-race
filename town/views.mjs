import * as T from 'three'
export function views(canvas,bar,camera,car,keys,editing){
 const modes=['Chase','Near','Bonnet','High','Front']
 let mode=0,az=0,el=0,zoom=1,drag=null,snap=true
 const b=document.createElement('button');bar.insertBefore(b,bar.children[1])
 function reset(){az=el=0;zoom=1;snap=true;b.textContent='◉ '+modes[mode]}
 function cycle(){mode=(mode+1)%modes.length;reset()}
 b.onclick=cycle;reset()
 canvas.style.touchAction='none'
 canvas.addEventListener('pointerdown',e=>{
   if(editing()||drag||e.button!==0)return
   canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}
 })
 canvas.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag?.id)return
   az-=(e.clientX-drag.x)*Math.PI*2/Math.min(850,innerWidth)
   el=Math.max(-.24,Math.min(1.05,el+(e.clientY-drag.y)*.006))
   drag.x=e.clientX;drag.y=e.clientY;b.textContent='◉ Orbit'
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 canvas.addEventListener('wheel',e=>{if(!editing())zoom=Math.max(.55,Math.min(1.9,zoom*Math.exp(e.deltaY*.001)))})
 canvas.addEventListener('dblclick',reset)
 const v=new T.Vector3()
 return {cycle,reset,update(yaw,speed,dt,shake){
  const look=keys.KeyB?Math.PI:keys.KeyQ?Math.PI/2:keys.KeyE?-Math.PI/2:0
  const hood=mode===2&&!az&&!el&&!look
  const a=yaw+az+look+(mode===4?Math.PI:0)
  const r=([7.7,5.4,6,11,6][mode]+Math.min(1.8,speed*.012))*zoom
  const h=Math.min(1.46,[.32,.21,.32,.83,.29][mode]+el)
  const p=car.position
  if(hood){
   camera.position.set(p.x-Math.sin(yaw)*.88,p.y+1.39,p.z-Math.cos(yaw)*.88)
   camera.lookAt(p.x-Math.sin(yaw)*20,p.y+.6,p.z-Math.cos(yaw)*20)
  }else{
   v.set(p.x+Math.sin(a)*r*Math.cos(h),p.y+Math.max(.66,.95+r*Math.sin(h))+shake*.18,p.z+Math.cos(a)*r*Math.cos(h))
   camera.position.lerp(v,snap||drag?1:1-Math.exp(-18*dt))
   camera.lookAt(p.x-Math.sin(a)*2.25,p.y+1.04,p.z-Math.cos(a)*2.25)
  }
  snap=false
 }}
}
