import * as T from 'three'

// Ray-vs-AABB slab intersection on XZ + optional Y height for collision-aware chase/orbit camera
function rayBoxDist(ox, oz, dx, dz, b, pad) {
  const minX = b.x - b.a - pad, maxX = b.x + b.a + pad
  const minZ = b.z - b.b - pad, maxZ = b.z + b.b + pad
  let tmin = 0, tmax = 1
  if (Math.abs(dx) < 1e-6) {
    if (ox < minX || ox > maxX) return 1
  } else {
    let t1 = (minX - ox) / dx, t2 = (maxX - ox) / dx
    if (t1 > t2) [t1, t2] = [t2, t1]
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2)
    if (tmin > tmax) return 1
  }
  if (Math.abs(dz) < 1e-6) {
    if (oz < minZ || oz > maxZ) return 1
  } else {
    let t1 = (minZ - oz) / dz, t2 = (maxZ - oz) / dz
    if (t1 > t2) [t1, t2] = [t2, t1]
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2)
    if (tmin > tmax) return 1
  }
  return tmin > 0 && tmin < 1 ? tmin : 1
}

export function views(canvas, bar, camera, car, keys, editing, getBlockers = null) {
  const modes = ['Chase', 'Near', 'Bonnet', 'High', 'Front']
  let mode = 0, az = 0, el = 0, zoom = 1, drag = null, snap = true, curDist = 1.0
  const b = document.createElement('button'); bar.insertBefore(b, bar.children[1])
  function reset() { az = el = 0; zoom = 1; snap = true; curDist = 1.0; b.textContent = '◉ ' + modes[mode] }
  function cycle() { mode = (mode + 1) % modes.length; reset() }
  b.onclick = cycle; reset()
  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', e => {
    if (editing() || drag || e.button !== 0) return
    canvas.setPointerCapture?.(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  })
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return
    az -= (e.clientX - drag.x) * Math.PI * 2 / Math.min(850, globalThis.innerWidth || 800)
    el = Math.max(-.24, Math.min(1.05, el + (e.clientY - drag.y) * .006))
    drag.x = e.clientX; drag.y = e.clientY; b.textContent = '◉ Orbit'
  })
  canvas.addEventListener('lostpointercapture', () => drag = null)
  canvas.addEventListener('pointercancel', () => drag = null)
  canvas.addEventListener('pointerup', e => { if (e.pointerId === drag?.id) drag = null })
  canvas.addEventListener('wheel', e => { if (!editing()) zoom = Math.max(.55, Math.min(1.9, zoom * Math.exp(e.deltaY * .001))) })
  canvas.addEventListener('dblclick', reset)

  const v = new T.Vector3()
  const camTmp = new T.Vector3()
  function clampToObstacles(fx, fz, tx, tz) {
    const groups = typeof getBlockers === 'function' ? getBlockers() : null
    if (!groups) return 1
    const dx = tx - fx, dz = tz - fz
    const len = Math.hypot(dx, dz)
    if (len < 0.05) return 1
    let best = 1
    const pad = 0.65 // near-plane safety margin
    for (const arr of groups) {
      if (!arr) continue
      for (let i = 0; i < arr.length; i++) {
        const box = arr[i]
        // Quick spatial cull (ignore far buildings)
        const bx = box.x ?? box.cx ?? 0, bz = box.z ?? box.cz ?? 0
        if (Math.abs(bx - fx) > len + 30 || Math.abs(bz - fz) > len + 30) continue
        const norm = box.a != null ? box : { x: box.cx, z: box.cz, a: box.hx, b: box.hz }
        const t = rayBoxDist(fx, fz, dx, dz, norm, pad)
        if (t < best) best = t
      }
    }
    return best
  }

  return {
    cycle, reset,
    update(yaw, speed, dt, shake) {
      const look = keys.KeyB ? Math.PI : keys.KeyQ ? Math.PI / 2 : keys.KeyE ? -Math.PI / 2 : 0
      const hood = mode === 2 && !az && !el && !look
      const a = yaw + az + look + (mode === 4 ? Math.PI : 0)
      const r = ([7.7, 5.4, 6, 11, 6][mode] + Math.min(1.8, speed * .012)) * zoom
      const h = Math.min(1.46, [.32, .21, .32, .83, .29][mode] + el)
      const p = car.position
      if (hood) {
        camera.position.set(p.x - Math.sin(yaw) * .88, p.y + 1.39, p.z - Math.cos(yaw) * .88)
        camera.lookAt(p.x - Math.sin(yaw) * 20, p.y + .6, p.z - Math.cos(yaw) * 20)
        curDist = 1
      } else {
        const dx = Math.sin(a) * r * Math.cos(h)
        const dz = Math.cos(a) * r * Math.cos(h)
        const safeT = clampToObstacles(p.x, p.z, p.x + dx, p.z + dz)
        // Pull in immediately when obstructed, smooth return once clear
        if (safeT < curDist || snap) curDist = safeT
        else curDist += (safeT - curDist) * Math.min(1, 5.5 * dt)

        const effR = r * curDist
        const minLift = effR < 2.1 ? (2.1 - effR) * 0.95 : 0
        v.set(
          p.x + Math.sin(a) * effR * Math.cos(h),
          p.y + Math.max(.72, .95 + effR * Math.sin(h) + minLift) + shake * .18,
          p.z + Math.cos(a) * effR * Math.cos(h)
        )
        camera.position.lerp(v, snap || drag ? 1 : 1 - Math.exp(-18 * dt))
        // Recheck interpolated pose so a fast wall approach never clips inside
        const postT = clampToObstacles(p.x, p.z, camera.position.x, camera.position.z)
        if (postT < 1) {
          camTmp.set(p.x + (camera.position.x - p.x) * postT, camera.position.y, p.z + (camera.position.z - p.z) * postT)
          camera.position.copy(camTmp)
        }
        camera.lookAt(p.x - Math.sin(a) * 2.25, p.y + 1.04, p.z - Math.cos(a) * 2.25)
      }
      snap = false
    }
  }
}
