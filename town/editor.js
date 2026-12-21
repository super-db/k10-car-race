// K10 Bihpuria 3D — Live Functional Visual Map Editor & Road Audit Mode (/town/?editor=true or F8)
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const DB_NAME = 'k10_bihpuria_editor_v1';
const STORE = 'overrides';

function openDB() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
export async function saveOverridesToIDB(data) {
  try {
    const db = await openDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(data, 'latest');
      tx.oncomplete = res; tx.onerror = () => rej(tx.error);
    });
  } catch (e) { console.warn('IDB save failed:', e); }
}
export async function loadOverridesFromIDB() {
  try {
    const db = await openDB();
    return await new Promise(res => {
      const tx = db.transaction(STORE, 'readonly');
      const r = tx.objectStore(STORE).get('latest');
      r.onsuccess = () => res(r.result || null);
      r.onerror = () => res(null);
    });
  } catch { return null; }
}
export async function clearOverridesIDB() {
  try {
    const db = await openDB();
    await new Promise(res => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete('latest');
      tx.oncomplete = res;
    });
  } catch {}
}

export function createMapEditor(ctx) {
  // ctx: { scene, renderer, perspCam, mapData, landmarkGroups, roadMeshes, rebuildRoads, rebuildColliders, enterDriveAt, getStats }
  const { scene, renderer, perspCam, mapData } = ctx;
  let active = false;
  let useOrtho = true;
  let tool = 'select'; // 'select' | 'draw_road' | 'move_lm' | 'rot_lm' | 'drive_pick'
  let gridStep = 10; // 0 | 1 | 5 | 10
  let showAudit = true;

  // Orthographic top-down camera
  const aspect = window.innerWidth / window.innerHeight;
  const frustum = 220;
  const orthoCam = new THREE.OrthographicCamera(-frustum * aspect, frustum * aspect, frustum, -frustum, 1, 4000);
  orthoCam.position.set(0, 500, 0);
  orthoCam.up.set(0, 0, -1); // North-up (-Z is North)
  orthoCam.lookAt(0, 0, 0);

  let editorCam = orthoCam;
  const mapControls = new MapControls(orthoCam, renderer.domElement);
  mapControls.enableDamping = true;
  mapControls.dampingFactor = 0.08;
  mapControls.enabled = false;

  const perspControls = new MapControls(perspCam, renderer.domElement);
  perspControls.enableDamping = true;
  perspControls.enabled = false;

  const tControls = new TransformControls(orthoCam, renderer.domElement);
  tControls.addEventListener('dragging-changed', e => {
    mapControls.enabled = active && useOrtho && !e.value;
    perspControls.enabled = active && !useOrtho && !e.value;
  });
  tControls.addEventListener('objectChange', () => {
    if (selectedLm && selectedLm.group) {
      selectedLm.data.x = +selectedLm.group.position.x.toFixed(2);
      selectedLm.data.z = +selectedLm.group.position.z.toFixed(2);
      selectedLm.data.rot = +(selectedLm.group.rotation.y - Math.PI).toFixed(4);
      ctx.rebuildColliders();
      updatePropsPanel();
    }
  });
  tControls.addEventListener('mouseUp', () => { if (selectedLm) pushHistory(); });
  scene.add(tControls.getHelper ? tControls.getHelper() : tControls);

  window.addEventListener('resize', () => {
    const a = window.innerWidth / window.innerHeight;
    orthoCam.left = -frustum * a; orthoCam.right = frustum * a;
    orthoCam.updateProjectionMatrix();
  });

  // Editor-only visual groups
  const overlayGroup = new THREE.Group();
  overlayGroup.visible = false;
  scene.add(overlayGroup);

  const handleGroup = new THREE.Group();
  handleGroup.visible = false;
  scene.add(handleGroup);

  const gridHelper10 = new THREE.GridHelper(1200, 120, 0x38bdf8, 0x334155);
  const gridHelper5 = new THREE.GridHelper(600, 120, 0x38bdf8, 0x334155);
  const gridHelper1 = new THREE.GridHelper(160, 160, 0x38bdf8, 0x475569);
  for (const g of [gridHelper10, gridHelper5, gridHelper1]) { g.position.y = 0.25; g.visible = false; scene.add(g); }

  function updateGrid() {
    gridHelper10.visible = active && gridStep === 10;
    gridHelper5.visible = active && gridStep === 5;
    gridHelper1.visible = active && gridStep === 1;
  }

  // Undo / Redo history (snapshots of mutable roads + landmarks)
  const history = [];
  let histIdx = -1;
  function snapshot() {
    return JSON.stringify({
      roads: mapData.roads.map(r => ({ id: r.id, name: r.name, hw: r.hw, w: r.w, shoulder: r.shoulder, lanes: r.lanes, surface: r.surface, verified_width: r.verified_width, pts: r.pts.map(p => [...p]) })),
      landmarks: mapData.landmarks.map(l => ({ ...l })),
    });
  }
  function pushHistory() {
    const s = snapshot();
    if (history[histIdx] === s) return;
    history.splice(histIdx + 1);
    history.push(s);
    if (history.length > 40) history.shift();
    histIdx = history.length - 1;
    saveOverridesToIDB(JSON.parse(s));
    setStatus(`Saved locally • History ${histIdx + 1}/${history.length}`);
  }
  function applySnapshot(s) {
    const obj = JSON.parse(s);
    mapData.roads.length = 0; obj.roads.forEach(r => mapData.roads.push(r));
    mapData.landmarks.length = 0; obj.landmarks.forEach(l => mapData.landmarks.push(l));
    for (const lm of mapData.landmarks) {
      const grp = ctx.landmarkGroups.get(lm.id);
      if (grp) { grp.position.set(lm.x, grp.userData.baseY || 0, lm.z); grp.rotation.y = (lm.rot || 0) + Math.PI; }
    }
    ctx.rebuildRoads();
    ctx.rebuildColliders();
    rebuildAuditOverlays();
    rebuildHandles();
    updatePropsPanel();
  }

  // Selection & Dragging
  let selectedRoad = null;
  let selectedLm = null;
  let draggingHandle = null;
  let drawPts = [];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.18);

  // Build Road Audit Overlays (Green connected, Red disconnected, Yellow unverified width, Blue junction, Purple landmark, Orange obstruction)
  function rebuildAuditOverlays() {
    while (overlayGroup.children.length) overlayGroup.remove(overlayGroup.children[0]);
    if (!showAudit) return;

    // Count endpoints to detect valid intersections vs disconnected endpoints
    const epMap = new Map();
    const keyOf = p => `${Math.round(p[0] / 3.5)},${Math.round(p[1] / 3.5)}`;
    for (const r of mapData.roads) {
      for (const idx of [0, r.pts.length - 1]) {
        const k = keyOf(r.pts[idx]);
        epMap.set(k, (epMap.get(k) || 0) + 1);
      }
      for (let i = 1; i < r.pts.length - 1; i++) {
        const k = keyOf(r.pts[i]);
        epMap.set(k, (epMap.get(k) || 0) + 1);
      }
    }

    let disconnected = 0, unverified = 0, junctions = 0;
    const matJunc = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const matDisc = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const matLm = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

    for (const r of mapData.roads) {
      const e0 = epMap.get(keyOf(r.pts[0])) || 1;
      const e1 = epMap.get(keyOf(r.pts[r.pts.length - 1])) || 1;
      const isConn = e0 > 1 || e1 > 1;
      if (!r.verified_width) unverified++;
      const lineCol = !isConn ? 0xef4444 : (!r.verified_width ? 0xfacc15 : 0x22c55e);
      const pts3 = r.pts.map(p => new THREE.Vector3(p[0], 0.48, p[1]));
      overlayGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts3), new THREE.LineBasicMaterial({ color: lineCol })));

      for (const ep of [r.pts[0], r.pts[r.pts.length - 1]]) {
        const cnt = epMap.get(keyOf(ep)) || 1;
        if (cnt <= 1) {
          disconnected++;
          const m = new THREE.Mesh(new THREE.CircleGeometry(1.8, 12), matDisc);
          m.rotation.x = -Math.PI / 2; m.position.set(ep[0], 0.55, ep[1]);
          overlayGroup.add(m);
        }
      }
    }
    for (const [k, cnt] of epMap.entries()) {
      if (cnt >= 3) {
        junctions++;
        const [gx, gz] = k.split(',').map(n => +n * 3.5);
        const m = new THREE.Mesh(new THREE.CircleGeometry(2.3, 14), matJunc);
        m.rotation.x = -Math.PI / 2; m.position.set(gx, 0.58, gz);
        overlayGroup.add(m);
      }
    }
    for (const lm of mapData.landmarks) {
      const m = new THREE.Mesh(new THREE.RingGeometry(4.0, 5.2, 20), matLm);
      m.rotation.x = -Math.PI / 2; m.position.set(lm.x, 0.62, lm.z);
      overlayGroup.add(m);
    }

    // Check orange building obstructions near roads
    let obs = 0;
    const matObs = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (const b of ctx.boxColliders || []) {
      const hit = ctx.nearestRoad(b.cx, b.cz, false);
      if (hit && hit.dist < Math.min(b.hx, b.hz) + hit.seg.halfW - 0.5) {
        obs++;
        const ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(b.hx, b.hz), Math.max(b.hx, b.hz) + 1.2, 4), matObs);
        ring.rotation.x = -Math.PI / 2; ring.position.set(b.cx, 0.65, b.cz);
        overlayGroup.add(ring);
      }
    }
    const statEl = document.getElementById('edAuditStats');
    if (statEl) statEl.textContent = `Junctions: ${junctions} • Open Ends: ${disconnected} • Unverified Widths: ${unverified} • Obstructions: ${obs}`;
  }

  function rebuildHandles() {
    while (handleGroup.children.length) handleGroup.remove(handleGroup.children[0]);
    if (!selectedRoad) return;
    const hGeo = new THREE.SphereGeometry(1.5, 12, 10);
    const hMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    selectedRoad.pts.forEach((p, idx) => {
      const h = new THREE.Mesh(hGeo, hMat);
      h.position.set(p[0], 1.1, p[1]);
      h.userData = { ptIdx: idx };
      handleGroup.add(h);
    });
  }

  // --- Premium Dark Frosted-Glass Editor UI ---
  const style = document.createElement('style');
  style.textContent = `
    #edRoot { display:none; position:fixed; inset:0; pointer-events:none; z-index:40; font-family:system-ui,-apple-system,sans-serif; color:#f1f5f9; }
    #edRoot.on { display:block; }
    .edGlass { pointer-events:auto; background:rgba(11,18,32,0.84); backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); border:1px solid rgba(148,163,184,0.28); border-radius:14px; box-shadow:0 12px 32px rgba(0,0,0,0.42); }
    #edTopBar { position:fixed; top:12px; left:50%; transform:translateX(-50%); display:flex; gap:6px; padding:7px 10px; align-items:center; flex-wrap:wrap; max-width:96vw; }
    .edBtn { background:rgba(30,41,59,0.85); color:#e2e8f0; border:1px solid rgba(148,163,184,0.28); border-radius:9px; padding:6px 10px; font-size:0.74rem; font-weight:700; cursor:pointer; }
    .edBtn:hover { border-color:#38bdf8; color:#38bdf8; }
    .edBtn.act { background:#0284c7; border-color:#38bdf8; color:#fff; }
    .edBtn.warn { background:#b91c1c; border-color:#f87171; color:#fff; }
    .edBtn.good { background:#047857; border-color:#34d399; color:#fff; }
    #edSide { position:fixed; top:68px; right:12px; width:272px; padding:12px; max-height:calc(100vh - 130px); overflow-y:auto; }
    #edSide h3 { font-size:0.86rem; color:#38bdf8; margin-bottom:8px; }
    .edField { margin-bottom:8px; }
    .edField label { display:block; font-size:0.70rem; color:#94a3b8; margin-bottom:3px; }
    .edField input, .edField select { width:100%; background:#0f172a; color:#f8fafc; border:1px solid rgba(148,163,184,0.32); border-radius:7px; padding:5px 7px; font-size:0.78rem; }
    #edLegend { position:fixed; top:68px; left:12px; padding:10px 12px; font-size:0.70rem; line-height:1.6; }
    #edBottom { position:fixed; bottom:12px; left:12px; right:12px; display:flex; justify-content:space-between; align-items:center; padding:7px 14px; font-size:0.74rem; }
    #edNorth { position:fixed; top:68px; left:192px; padding:6px 10px; font-size:0.78rem; font-weight:900; color:#facc15; }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'edRoot';
  root.innerHTML = `
    <div id="edTopBar" class="edGlass">
      <span style="font-weight:900;color:#38bdf8;font-size:0.8rem;margin-right:4px;">🛠 Map Editor</span>
      <button class="edBtn act" data-tool="select">Select / Drag</button>
      <button class="edBtn" data-tool="draw_road">Draw Road</button>
      <button class="edBtn" data-tool="move_lm">Move Landmark</button>
      <button class="edBtn" data-tool="rot_lm">Rotate Landmark</button>
      <button class="edBtn good" data-tool="drive_pick">Drive Here</button>
      <button class="edBtn" id="edCamBtn">View: Ortho 2D</button>
      <button class="edBtn" id="edGridBtn">Grid: 10m</button>
      <button class="edBtn act" id="edAuditBtn">Audit: ON</button>
      <button class="edBtn act" id="edMarketBtn">Market: ON</button>
      <button class="edBtn" id="edUndoBtn">Undo</button>
      <button class="edBtn" id="edRedoBtn">Redo</button>
      <button class="edBtn" id="edExportBtn">Export All Corrections</button>
      <button class="edBtn" id="edImportBtn">Import JSON</button>
      <button class="edBtn warn" id="edResetBtn">Restore Original</button>
      <button class="edBtn good" id="edDriveBtn">Test Drive (F8)</button>
      <input type="file" id="edFileIn" accept=".json" style="display:none"/>
    </div>
    <div id="edLegend" class="edGlass">
      <div style="font-weight:800;color:#cbd5e1;margin-bottom:2px;">Road Audit Legend</div>
      <div><span style="color:#22c55e;">●</span> Connected road</div>
      <div><span style="color:#facc15;">●</span> Unverified width</div>
      <div><span style="color:#ef4444;">●</span> Open endpoint</div>
      <div><span style="color:#3b82f6;">●</span> Valid intersection</div>
      <div><span style="color:#a855f7;">●</span> Landmark</div>
      <div><span style="color:#f97316;">●</span> Building obstruction</div>
    </div>
    <div id="edNorth" class="edGlass">↑ N • Scale Grid</div>
    <div id="edSide" class="edGlass">
      <h3>Properties</h3>
      <div id="edPropsBody" style="font-size:0.75rem;color:#94a3b8;">Click a road or landmark on the map to inspect &amp; edit.</div>
    </div>
    <div id="edBottom" class="edGlass">
      <div id="edStatus">Ready • F8 toggles Driving Mode</div>
      <div id="edAuditStats">Scanning road graph…</div>
      <div id="edPerf">FPS: -- • Draw calls: --</div>
    </div>
  `;
  document.body.appendChild(root);

  function setStatus(msg) { const el = document.getElementById('edStatus'); if (el) el.textContent = msg; }

  // Toolbar bindings
  root.querySelectorAll('[data-tool]').forEach(btn => {
    btn.onclick = () => {
      tool = btn.dataset.tool;
      root.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('act', b === btn));
      if (tool === 'move_lm') tControls.setMode('translate');
      if (tool === 'rot_lm') tControls.setMode('rotate');
      if (tool !== 'move_lm' && tool !== 'rot_lm') tControls.detach();
      else if (selectedLm && selectedLm.group) tControls.attach(selectedLm.group);
      drawPts = [];
      setStatus(`Tool: ${btn.textContent}`);
    };
  });

  document.getElementById('edCamBtn').onclick = e => {
    useOrtho = !useOrtho;
    editorCam = useOrtho ? orthoCam : perspCam;
    tControls.camera = editorCam;
    if (!useOrtho) { perspCam.position.set(orthoCam.position.x, 120, orthoCam.position.z + 130); perspCam.lookAt(orthoCam.position.x, 0, orthoCam.position.z); perspControls.target.set(orthoCam.position.x, 0, orthoCam.position.z); }
    mapControls.enabled = active && useOrtho;
    perspControls.enabled = active && !useOrtho;
    e.target.textContent = `View: ${useOrtho ? 'Ortho 2D' : 'Perspective 3D'}`;
  };
  document.getElementById('edGridBtn').onclick = e => {
    const order = [10, 5, 1, 0];
    gridStep = order[(order.indexOf(gridStep) + 1) % order.length];
    e.target.textContent = `Grid: ${gridStep ? gridStep + 'm' : 'OFF'}`;
    updateGrid();
  };
  document.getElementById('edAuditBtn').onclick = e => {
    showAudit = !showAudit;
    e.target.textContent = `Audit: ${showAudit ? 'ON' : 'OFF'}`;
    e.target.classList.toggle('act', showAudit);
    rebuildAuditOverlays();
  };
  document.getElementById('edMarketBtn').onclick = e => {
    const mg = scene.getObjectByName('Bihpuria Street Market');
    if (!mg) return;
    mg.visible = !mg.visible;
    e.target.textContent = `Market: ${mg.visible ? 'ON' : 'OFF'}`;
    e.target.classList.toggle('act', mg.visible);
  };
  document.getElementById('edUndoBtn').onclick = () => { if (histIdx > 0) { histIdx--; applySnapshot(history[histIdx]); setStatus(`Undo (${histIdx+1}/${history.length})`); } };
  document.getElementById('edRedoBtn').onclick = () => { if (histIdx < history.length - 1) { histIdx++; applySnapshot(history[histIdx]); setStatus(`Redo (${histIdx+1}/${history.length})`); } };
  document.getElementById('edDriveBtn').onclick = () => toggle(false);
  document.getElementById('edExportBtn').onclick = () => {
    const blob = new Blob([snapshot()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bihpuria_map_corrections.json';
    a.click();
    setStatus('Exported bihpuria_map_corrections.json');
  };
  document.getElementById('edImportBtn').onclick = () => document.getElementById('edFileIn').click();
  document.getElementById('edFileIn').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const text = await file.text();
    applySnapshot(text); pushHistory();
    setStatus('Imported corrections JSON');
  };
  document.getElementById('edResetBtn').onclick = async () => {
    await clearOverridesIDB();
    if (history.length) { applySnapshot(history[0]); histIdx = 0; }
    setStatus('Restored original map (reload for fresh JSON)');
  };

  function updatePropsPanel() {
    const body = document.getElementById('edPropsBody');
    if (selectedRoad) {
      const r = selectedRoad;
      const len = r.pts.reduce((s, p, i) => i ? s + Math.hypot(p[0]-r.pts[i-1][0], p[1]-r.pts[i-1][1]) : 0, 0);
      body.innerHTML = `
        <div class="edField"><label>Road ID</label><input value="${r.id}" readonly/></div>
        <div class="edField"><label>Name</label><input id="epName" value="${r.name || ''}"/></div>
        <div class="edField"><label>Surface</label><select id="epSurf">
          ${['brick_paver','two_lane_asphalt','dusty_asphalt','concrete','gravel','mud'].map(s => `<option value="${s}" ${r.surface===s?'selected':''}>${s}</option>`).join('')}
        </select></div>
        <div class="edField"><label>Width (m) • Length: ${len.toFixed(1)}m</label><input id="epW" type="number" step="0.2" min="2" max="18" value="${r.w}"/></div>
        <div class="edField"><label>Shoulder per side (m)</label><input id="epSh" type="number" step="0.1" min="0" max="2" value="${r.shoulder ?? 0}"/></div>
        <div class="edField"><label><input id="epVer" type="checkbox" ${r.verified_width?'checked':''}/> Width locally verified</label></div>
        <div style="display:flex;gap:6px;">
          <button class="edBtn good" id="epAddPt">+ Point</button>
          <button class="edBtn warn" id="epDelPt">- Last Pt</button>
        </div>`;
      body.querySelector('#epName').onchange = e => { r.name = e.target.value; pushHistory(); };
      body.querySelector('#epSurf').onchange = e => { r.surface = e.target.value; ctx.rebuildRoads(); rebuildAuditOverlays(); pushHistory(); };
      body.querySelector('#epW').onchange = e => { r.w = +e.target.value; ctx.rebuildRoads(); ctx.rebuildColliders(); rebuildAuditOverlays(); pushHistory(); };
      body.querySelector('#epSh').onchange = e => { r.shoulder = +e.target.value; ctx.rebuildRoads(); pushHistory(); };
      body.querySelector('#epVer').onchange = e => { r.verified_width = e.target.checked; rebuildAuditOverlays(); pushHistory(); };
      body.querySelector('#epAddPt').onclick = () => {
        const last = r.pts[r.pts.length - 1], prev = r.pts[r.pts.length - 2] || [last[0]-5, last[1]];
        r.pts.push([+(last[0] + (last[0]-prev[0])*0.4).toFixed(2), +(last[1] + (last[1]-prev[1])*0.4).toFixed(2)]);
        ctx.rebuildRoads(); rebuildHandles(); rebuildAuditOverlays(); pushHistory();
      };
      body.querySelector('#epDelPt').onclick = () => {
        if (r.pts.length <= 2) return;
        r.pts.pop(); ctx.rebuildRoads(); rebuildHandles(); rebuildAuditOverlays(); pushHistory();
      };
    } else if (selectedLm) {
      const l = selectedLm.data;
      body.innerHTML = `
        <div class="edField"><label>Landmark ID</label><input value="${l.id}" readonly/></div>
        <div class="edField"><label>Label</label><input id="elLab" value="${l.label}"/></div>
        <div class="edField"><label>X (East, m)</label><input id="elX" type="number" step="0.5" value="${l.x}"/></div>
        <div class="edField"><label>Z (South, m)</label><input id="elZ" type="number" step="0.5" value="${l.z}"/></div>
        <div class="edField"><label>Yaw (rad)</label><input id="elR" type="number" step="0.05" value="${l.rot || 0}"/></div>`;
      const sync = () => {
        l.label = body.querySelector('#elLab').value;
        l.x = +body.querySelector('#elX').value;
        l.z = +body.querySelector('#elZ').value;
        l.rot = +body.querySelector('#elR').value;
        if (selectedLm.group) { selectedLm.group.position.set(l.x, selectedLm.group.userData.baseY || 0, l.z); selectedLm.group.rotation.y = l.rot + Math.PI; }
        ctx.rebuildColliders(); rebuildAuditOverlays(); pushHistory();
      };
      ['#elLab','#elX','#elZ','#elR'].forEach(s => body.querySelector(s).onchange = sync);
    } else {
      body.textContent = 'Click a road or landmark on the map to inspect & edit.';
    }
  }

  // Pointer interactions (select roads, drag control points, draw new road, pick Drive Here!)
  function toPointer(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, editorCam);
  }

  renderer.domElement.addEventListener('pointerdown', ev => {
    if (!active || ev.button !== 0) return;
    toPointer(ev);

    if (tool === 'drive_pick') {
      const pt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, pt)) {
        const hit = ctx.nearestRoad(pt.x, pt.z, false);
        const target = hit ? { x: hit.X, z: hit.Z, yaw: Math.atan2(-hit.seg.dx, -hit.seg.dz) } : { x: pt.x, z: pt.z, yaw: 0 };
        toggle(false);
        ctx.enterDriveAt(target.x, target.z, target.yaw);
      }
      return;
    }

    if (tool === 'draw_road') {
      const pt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, pt)) {
        drawPts.push([+pt.x.toFixed(2), +pt.z.toFixed(2)]);
        if (drawPts.length >= 2) {
          if (drawPts.length === 2) {
            const nr = { id: `custom_${Date.now()}`, name: 'New Drawn Road', hw: 'residential', w: 3.6, shoulder: 0.3, lanes: 1, surface: 'concrete', verified_width: true, pts: [...drawPts] };
            mapData.roads.push(nr); selectedRoad = nr;
          } else {
            selectedRoad.pts.push(drawPts[drawPts.length - 1]);
          }
          ctx.rebuildRoads(); rebuildHandles(); rebuildAuditOverlays(); pushHistory(); updatePropsPanel();
        }
        setStatus(`Drawing road: ${drawPts.length} points (switch to Select to finish)`);
      }
      return;
    }

    // Drag control point handle if hit
    if (selectedRoad && handleGroup.children.length) {
      const hHits = raycaster.intersectObjects(handleGroup.children, false);
      if (hHits.length) {
        draggingHandle = hHits[0].object;
        mapControls.enabled = false; perspControls.enabled = false;
        return;
      }
    }

    // Check landmarks
    if (tool === 'move_lm' || tool === 'rot_lm' || tool === 'select') {
      const grpList = [...ctx.landmarkGroups.values()];
      const lmHits = raycaster.intersectObjects(grpList, true);
      if (lmHits.length) {
        let obj = lmHits[0].object;
        while (obj && !obj.userData.lmId) obj = obj.parent;
        if (obj) {
          const data = mapData.landmarks.find(l => l.id === obj.userData.lmId);
          selectedRoad = null; selectedLm = { data, group: obj };
          rebuildHandles();
          if (tool === 'move_lm' || tool === 'rot_lm') tControls.attach(obj);
          updatePropsPanel();
          return;
        }
      }
    }

    // Check roads
    const rHits = raycaster.intersectObjects(ctx.roadMeshes, false);
    if (rHits.length && rHits[0].object.userData.road) {
      selectedLm = null; tControls.detach();
      selectedRoad = rHits[0].object.userData.road;
      rebuildHandles();
      updatePropsPanel();
      setStatus(`Selected: ${selectedRoad.name} (${selectedRoad.w}m, ${selectedRoad.surface})`);
    }
  });

  renderer.domElement.addEventListener('pointermove', ev => {
    if (!active || !draggingHandle || !selectedRoad) return;
    toPointer(ev);
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, pt)) {
      const idx = draggingHandle.userData.ptIdx;
      selectedRoad.pts[idx] = [+pt.x.toFixed(2), +pt.z.toFixed(2)];
      draggingHandle.position.set(pt.x, 1.1, pt.z);
      ctx.rebuildRoads();
    }
  });

  renderer.domElement.addEventListener('pointerup', () => {
    if (draggingHandle) {
      draggingHandle = null;
      mapControls.enabled = active && useOrtho;
      perspControls.enabled = active && !useOrtho;
      ctx.rebuildColliders(); rebuildAuditOverlays(); pushHistory();
    }
  });

  function toggle(forceState) {
    active = typeof forceState === 'boolean' ? forceState : !active;
    root.classList.toggle('on', active);
    overlayGroup.visible = active;
    handleGroup.visible = active;
    mapControls.enabled = active && useOrtho;
    perspControls.enabled = active && !useOrtho;
    if (!active) tControls.detach();
    updateGrid();
    if (active) {
      if (history.length === 0) pushHistory();
      rebuildAuditOverlays();
      rebuildHandles();
      updatePropsPanel();
      setStatus('Editor Active • Drag map to pan, scroll to zoom, F8 to Test Drive');
    }
    if (ctx.onToggle) ctx.onToggle(active);
  }

  return {
    toggle,
    isActive: () => active,
    getCamera: () => editorCam,
    update: () => {
      if (!active) return;
      if (useOrtho) mapControls.update(); else perspControls.update();
      const st = ctx.getStats();
      const pe = document.getElementById('edPerf');
      if (pe && st) pe.textContent = `FPS: ${st.fps} • Draw calls: ${st.calls}`;
    },
    applySaved: obj => {
      if (!obj || !obj.roads) return;
      applySnapshot(JSON.stringify(obj));
    }
  };
}
