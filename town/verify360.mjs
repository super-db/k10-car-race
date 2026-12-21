import vm from 'node:vm'
import fs from 'node:fs'
import {engineBank} from './strada/engine.js'
import {packet,chassis,advance} from './strada/motion.js'
import {wall} from './impacts.mjs'
import {layout} from './market.mjs'
import {bazaar} from './district.mjs'
import {views} from './views.mjs'
import * as T from 'three'
import assert from 'node:assert/strict'
for(const sampleRate of [44100,48000]){
 let C
 vm.runInNewContext(fs.readFileSync('strada/voice.txt','utf8'),{sampleRate,AudioWorkletProcessor:class{port={}},registerProcessor:(n,c)=>C=c})
 const m=new C({processorOptions:{bank:engineBank(sampleRate)}}),s=chassis(),L=new Float32Array(128),R=L.slice()
 let sum=0
 for(let i=0;i<400;i++){
 advance(s,{throttle:1},1/120);m.port.onmessage({data:packet(s)});m.process([],[[L,R]])
 for(const x of L)sum+=x*x
 }
 console.log('Audio RMS',sampleRate,Math.sqrt(sum/51200));assert(sum>0&&isFinite(sum))
}
const {solid}=layout(),d=JSON.parse(fs.readFileSync('bihpuria_map_data.json')),pts=d.roads[68].pts
bazaar(new T.Scene(),pts,solid)
let bad=0
for(let i=1;i<pts.length;i++)for(let j=0;j<=200;j++){
 let [x,z]=pts[i].map((v,k)=>v+(pts[i-1][k]-v)*j/200)
 if(solid.some(b=>wall({x,z},1.25,b)))bad++
}
console.log('market conflicts',bad)
const ev={},dom={style:{},addEventListener:(k,v)=>ev[k]=v,setPointerCapture(){}}
globalThis.document={createElement:()=>({})};globalThis.innerWidth=800
const cam=new T.PerspectiveCamera(),view=views(dom,{children:[],insertBefore(){}},cam,new T.Group(),{},()=>false)
for(let i=0;i<5;i++){view.update(0,0,.02,0);console.log(cam.position.toArray());view.cycle()}
ev.pointerdown({pointerId:2,button:0,clientX:0,clientY:0})
ev.pointermove({pointerId:2,clientX:400,clientY:0});view.update(0,0,.02,0);assert(cam.position.z<0)
ev.pointermove({pointerId:2,clientX:800,clientY:0});view.update(0,0,.02,0);assert(cam.position.z>0)
assert.equal(bad,0)
const terminal=d.roads[38].pts.at(-1)
assert.deepEqual(terminal,pts[0]);assert(d.roads[0].pts.some(p=>p[0]===pts.at(-1)[0]&&p[1]===pts.at(-1)[1]))
console.log('Both market endpoints connected')
