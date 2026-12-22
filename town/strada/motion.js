import { resetChassis, stepChassis, suspension, setRatio } from './chassis.js'
import { lineup } from './motor.js'
import { engineBank, MotorSynth } from './engine.js'

export function chassis(id = 0) {
  const s = {
    carId: id, car: lineup[id], time: 0, d: 10000, l: 0, rain: 0, wetness: 0,
    assist: 'sport', roadGrip: 1, wheelGrips: [1, 1, 1, 1], tyreDamage: [0, 0, 0, 0],
    event() {},
    get kmh() { return Math.abs(this.vel) * 3.6 },
    setRatio(snap) { return setRatio(this, snap) }
  }
  resetChassis(s)
  return s
}

export function advance(s, input, t) {
  s.time += t
  // Keep Strada's internal longitudinal travel counter moving so rumble, tyre phase & audio road noise update accurately
  const distStep = Math.hypot(s.vel || 0, s.sideVel || 0) * t
  s.d += distStep
  // Reset local spline offset only; preserve yaw delta cleanly for world heading integration
  const prevYaw = s.yaw || 0
  s.l = 0
  s.yaw = 0
  stepChassis(s, input, t)
  // Keep tyres undamaged on impact (no flat tyres ever per user request)
  if (s.tyreDamage) for (let i = 0; i < 4; i++) s.tyreDamage[i] = 0
  suspension(s, t)
  return s.yaw - prevYaw * 0 // pure per-substep heading delta from Strada's chassis solver
}

// Populate full Strada worklet telemetry packet (RPM, load, speed, slip, gear, shift cut, lift-off, wet/curb/scrape)
export function packet(s) {
  const p = new Float32Array(111)
  const thr = s.gear < 0 ? (s.brake || 0) : (s.throttle || 0)
  p.set([
    s.rpm || 920,
    thr,
    s.driveLoad || 0,
    Math.abs(s.vel || 0) / 65,
    s.slip || 0,
    s.wetness || 0,
    s.scrape || 0,
    s.curb || 0,
    0,
    0.4,
    1,
    s.bodyWear || 0,
    s.abs || 0,
    +(s.gear < 0),
    0,
    0,
    0.5,
    0,
    0.31,
    1,
    s.rain || 0
  ])
  p[29] = s.carId || 0
  p[44] = 1
  p[82] = Math.max(-1, s.gear || 1)
  p[83] = s.shift ? 1 : 0
  p[84] = s.shift ? 0.65 : 0
  p[85] = thr
  p[102] = Math.max(0, (s.driveLoad || 0) - thr)
  return p
}

// Unified single-source audio worklet loader (reads ./strada/voice.txt — zero duplicated 28 KB inline string!)
export async function audio(button) {
  let ac, node, vol
  button.textContent = 'Sound off'
  button.onclick = async () => {
    button.disabled = true
    try {
      if (!node) {
        ac = new (window.AudioContext || window.webkitAudioContext)()
        await ac.resume()
        const bank = engineBank(ac.sampleRate)
        vol = ac.createGain()
        vol.gain.value = 0.55
        vol.connect(ac.destination)
        const fallback = () => {
          node?.disconnect()
          const motor = new MotorSynth(ac.sampleRate, bank)
          node = ac.createScriptProcessor(2048, 0, 2)
          node.onaudioprocess = e => motor.process(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1))
          node.push = p => motor.set(p)
          node.connect(vol)
        }
        let url = null
        try {
          const res = await fetch('./strada/voice.txt')
          if (!res.ok) throw new Error('voice.txt missing')
          const src = await res.text()
          url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
          await ac.audioWorklet.addModule(url)
          node = new AudioWorkletNode(ac, 'k10-drive', {
            numberOfInputs: 0, outputChannelCount: [2], processorOptions: { bank }
          })
          node.push = p => node.port.postMessage(p)
          node.onprocessorerror = fallback
          node.connect(vol)
        } catch (err) {
          console.warn('AudioWorklet fallback:', err)
          fallback()
        } finally {
          if (url) URL.revokeObjectURL(url)
        }
      } else if (ac.state === 'running') {
        await ac.suspend()
      } else {
        await ac.resume()
      }
      button.textContent = ac.state === 'running' ? 'Sound on' : 'Sound off'
    } catch (e) {
      console.error(e)
      button.textContent = 'Retry audio'
    } finally {
      button.disabled = false
    }
  }
  return s => { if (node && ac.state === 'running') node.push(packet(s)) }
}
