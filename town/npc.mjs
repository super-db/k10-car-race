// Low-poly 20 NPC Characters Pack loader & Bihpuria Market sidewalk crowd system
export function installNpcs(THREE, scene, loader, carGroup) {
  const npcs = [];
  const baseY = 0.14;

  // Safe sidewalk & chowk patrol lanes (clear of SH 43 carriageway & shop shutters)
  const patrols = [
    // East sidewalk (in front of Book House, Bakery, Hardware, Footwear)
    { x:  8.8, z1: -72, z2: -24, speed: 1.05, phase: 0.2 },
    { x:  9.1, z1: -56, z2: -14, speed: 0.92, phase: 1.4 },
    { x:  8.5, z1: -36, z2:  -8, speed: 1.12, phase: 2.1 },
    { x:  9.2, z1: -66, z2: -32, speed: 0.85, phase: 0.8 },
    { x: 11.4, z1:   4, z2:  42, speed: 1.00, phase: 1.9 },
    { x: 11.8, z1:  16, z2:  52, speed: 0.90, phase: 3.1 },
    // West sidewalk (in front of Amway, Market stalls)
    { x: -8.6, z1: -70, z2: -26, speed: 1.02, phase: 0.6 },
    { x: -9.0, z1: -54, z2: -16, speed: 0.88, phase: 2.5 },
    { x: -8.4, z1: -38, z2:  -6, speed: 1.10, phase: 1.1 },
    { x: -9.2, z1: -62, z2: -28, speed: 0.95, phase: 3.8 },
    { x: -8.8, z1:   6, z2:  44, speed: 1.04, phase: 0.4 },
    { x: -8.5, z1:  18, z2:  56, speed: 0.86, phase: 2.9 },
    // Standing / chatting around Clock Tower Chowk & Police Station
    { x:  8.2, z: -20, yaw: -1.8, idle: true },
    { x:  8.6, z: -18, yaw: -2.4, idle: true },
    { x: -7.9, z: -22, yaw:  1.4, idle: true },
    { x: -8.3, z: -20, yaw:  2.0, idle: true },
    { x:  6.4, z:  16, yaw: -0.6, idle: true },
    { x: -6.8, z:  14, yaw:  0.8, idle: true },
    { x:  9.5, z: -42, yaw: -1.5, idle: true },
    { x: -9.1, z: -40, yaw:  1.5, idle: true },
  ];

  loader.loadAsync('./models/npcs_pack.glb?v=npc1').then(gltf => {
    const root = gltf.scene;
    const rawChars = [];
    root.traverse(o => {
      if (o.name && /^NPC\s*\d+/i.test(o.name)) rawChars.push(o);
    });
    if (!rawChars.length) {
      root.traverse(o => { if (o.isMesh) rawChars.push(o); });
    }
    if (!rawChars.length) return;

    const templates = rawChars.slice(0, 20).map((src, idx) => {
      const clone = src.clone(true);
      clone.position.set(0, 0, 0);
      // Sketchfab FBX exports Z-up characters lying flat when extracted from RootNode; stand upright (-90° around X)
      clone.rotation.set(-Math.PI / 2, 0, 0);
      clone.scale.set(1, 1, 1);
      clone.traverse(m => {
        if (m.isMesh) {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      const targetH = 1.60 + (idx % 5) * 0.04; // 1.60m – 1.76m natural variation
      if (sz.y > 0.01) clone.scale.multiplyScalar(targetH / sz.y);
      clone.updateMatrixWorld(true);
      const b2 = new THREE.Box3().setFromObject(clone);
      const c2 = new THREE.Vector3();
      b2.getCenter(c2);
      clone.position.x -= c2.x;
      clone.position.z -= c2.z;
      if (isFinite(b2.min.y)) clone.position.y -= b2.min.y;
      const wrap = new THREE.Group();
      wrap.name = `npc_tpl_${idx + 1}`;
      wrap.add(clone);
      return wrap;
    });

    console.info(`[NPC] Loaded ${templates.length} normalized low-poly characters`);

    patrols.forEach((cfg, i) => {
      const mesh = templates[i % templates.length].clone(true);
      if (cfg.idle) {
        mesh.position.set(cfg.x, baseY, cfg.z);
        mesh.rotation.y = cfg.yaw || 0;
        scene.add(mesh);
        npcs.push({ mesh, idle: true, baseX: cfg.x, baseZ: cfg.z, phase: i * 1.1, dodgeX: 0, dodgeZ: 0 });
      } else {
        const dir = i % 2 === 0 ? 1 : -1;
        const z = cfg.z1 + (cfg.z2 - cfg.z1) * ((i * 0.37) % 1);
        mesh.position.set(cfg.x, baseY, z);
        mesh.rotation.y = dir > 0 ? 0 : Math.PI;
        scene.add(mesh);
        npcs.push({
          mesh, idle: false, x: cfg.x, z, z1: cfg.z1, z2: cfg.z2,
          dir, speed: cfg.speed, phase: cfg.phase, dodgeX: 0, dodgeZ: 0
        });
      }
    });
  }).catch(err => console.warn('[NPC] failed to load pack:', err));

  return {
    count: () => npcs.length,
    update(t, dt) {
      const cx = carGroup.position.x, cz = carGroup.position.z;
      for (const n of npcs) {
        // Gentle side-step away if player car drives too close to the sidewalk
        const dx = n.mesh.position.x - cx, dz = n.mesh.position.z - cz;
        const d = Math.hypot(dx, dz);
        if (d < 3.4 && d > 0.01) {
          const push = (3.4 - d) * dt * 4.5;
          n.dodgeX += (dx / d) * push;
          n.dodgeZ += (dz / d) * push;
        } else {
          n.dodgeX *= Math.exp(-2.5 * dt);
          n.dodgeZ *= Math.exp(-2.5 * dt);
        }

        if (n.idle) {
          n.mesh.position.set(n.baseX + n.dodgeX, baseY, n.baseZ + n.dodgeZ);
          n.mesh.rotation.z = Math.sin(t * 1.6 + n.phase) * 0.018;
          continue;
        }
        n.z += n.dir * n.speed * dt;
        if (n.z > n.z2) { n.z = n.z2; n.dir = -1; }
        if (n.z < n.z1) { n.z = n.z1; n.dir = 1; }
        const bob = Math.abs(Math.sin(t * 5.2 * n.speed + n.phase)) * 0.045;
        const sway = Math.sin(t * 5.2 * n.speed + n.phase) * 0.032;
        n.mesh.position.set(n.x + n.dodgeX, baseY + bob, n.z + n.dodgeZ);
        n.mesh.rotation.y = n.dir > 0 ? 0 : Math.PI;
        n.mesh.rotation.z = sway;
      }
    }
  };
}
