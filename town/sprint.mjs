export function sprint(T,scene,bar,start,car){
 const gates=[[2.3,-46,'Divider'],[-2,0,'Tower · keep right'],[-2,21,'Daily Market'],[-2,50,'Police'],[.6,149,'Market'],[5.6,274,'Shops'],[-1,357,'Bend'],[-21.6,424,'South'],[-61,503,'K10 approach'],[-95,555,'Finish']]
 const button=document.createElement('button')
 button.textContent='⚑ Sprint'
 button.style.color='#ffdd87'
 bar.append(button)
 const mark=new T.Group()
 const mat=new T.MeshBasicMaterial({color:0x55ffcc,transparent:true,opacity:.74})
 for(const side of [-1,1]){
   const p=new T.Mesh(new T.BoxGeometry(.13,3.4,.13),mat)
   p.position.set(side*3,1.8,0);mark.add(p)
 }
 const line=new T.Mesh(new T.BoxGeometry(6,.04,.5),mat)
 line.position.y=.2;mark.add(line);scene.add(mark)
 let i=-1,t=0
 function cancel(){mark.visible=false;i=-1;button.textContent='⚑ Sprint'}
 cancel()
 function target(){
   const [x,z]=gates[i];mark.position.set(x,0,z)
   mark.rotation.y=i>=8?-.59:i===7?-.38:0;mark.visible=true
 }
 button.onclick=()=>{
   if(i>=0){cancel();return}
   start();i=0;t=0;target()
 }
 function update(){
   if(i<0)return
   const now=performance.now(),[x,z,name]=gates[i]
   if(!t&&car.position.z>-106)t=now
   const d=Math.hypot(x-car.position.x,z-car.position.z)
   const elapsed=t?(now-t)/1000:0
   button.textContent=elapsed.toFixed(1)+'s · '+name+' '+Math.round(d)+'m ×'
   if(d<(i===0?2.55:4.8)&&t){
     if(++i<gates.length)target()
     else{
       cancel()
       let best=elapsed
       try{best=Math.min(elapsed,Number(localStorage.k10Best)||Infinity);localStorage.k10Best=best}catch{}
       button.textContent='⚑ '+elapsed.toFixed(2)+'s · Best '+best.toFixed(2)+'s'
     }
   }
 }
 return {update,cancel}
}
