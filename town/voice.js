import {MotorSynth} from './strada/engine.js'
class Voice extends AudioWorkletProcessor{
 constructor(o){super();this.motor=new MotorSynth(sampleRate,o.processorOptions.bank);this.port.onmessage=e=>this.motor.set(e.data)}
 process(i,[out]){this.motor.process(out[0],out[1]);return true}
}
registerProcessor('k10-drive',Voice)
