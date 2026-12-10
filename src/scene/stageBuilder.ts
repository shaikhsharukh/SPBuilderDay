import * as THREE from 'three/webgpu';

export interface StageHandle {
  group: THREE.Group;
  update: (time: number, hypeLevel: number) => void;
  dispose: () => void;
}

function createNeonSignTexture(
  title: string,
  subtitle: string,
  borderColor: string,
  glowColor: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#09061a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, canvas.width / 2, 76);

    ctx.fillStyle = borderColor;
    ctx.font = 'bold 28px monospace';
    ctx.fillText(subtitle, canvas.width / 2, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSingaporeStage(scene: THREE.Scene): StageHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  scene.background = new THREE.Color('#070517');
  scene.fog = new THREE.FogExp2('#090722', 0.024);

  const hemi = new THREE.HemisphereLight('#7dd3fc', '#3b0764', 1.25);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff7ed', 2.6);
  keyLight.position.set(2, 10, 8);
  group.add(keyLight);

  const cyanRim = new THREE.DirectionalLight('#22d3ee', 2.1);
  cyanRim.position.set(-9, 5, -5);
  group.add(cyanRim);

  const magentaRim = new THREE.DirectionalLight('#f43f5e', 2.0);
  magentaRim.position.set(9, 5, -5);
  group.add(magentaRim);

  const actionPointLight = new THREE.PointLight('#fbbf24', 3.0, 20);
  actionPointLight.position.set(0, 3.8, 2.8);
  group.add(actionPointLight);

  // Main Arena Floor Deck
  const floorGeo = new THREE.BoxGeometry(19.5, 0.8, 8.2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#0b132b',
    roughness: 0.18,
    metalness: 0.72,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, -0.4, 0);
  group.add(floor);
  disposables.push(floorGeo, floorMat);

  // Glowing Stage Front/Back Rails + Corner Pillars
  const trimGeo = new THREE.BoxGeometry(19.6, 0.14, 0.18);
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#06b6d4',
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });
  const frontTrim = new THREE.Mesh(trimGeo, trimMat);
  frontTrim.position.set(0, 0.02, 4.08);
  const backTrim = new THREE.Mesh(trimGeo, trimMat);
  backTrim.position.set(0, 0.02, -4.08);
  group.add(frontTrim, backTrim);
  disposables.push(trimGeo, trimMat);

  const pillarGeo = new THREE.CylinderGeometry(0.14, 0.18, 4.6, 10);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#1e1b4b',
    emissive: '#f43f5e',
    emissiveIntensity: 0.9,
  });
  disposables.push(pillarGeo, pillarMat);
  for (const px of [-8.8, 8.8]) {
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(px, 2.3, -4.0);
    group.add(pillar);
  }

  // Perspective Grid + Rotating Center Holographic Emblem
  const gridHelper = new THREE.GridHelper(18, 20, '#ec4899', '#1e293b');
  gridHelper.position.set(0, 0.01, 0);
  gridHelper.scale.z = 0.45;
  group.add(gridHelper);

  const ringGeo = new THREE.RingGeometry(1.55, 1.82, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.015, 0);
  group.add(ring);

  const holoRingGeo = new THREE.TorusGeometry(2.15, 0.04, 8, 6);
  const holoRingMat = new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    transparent: true,
    opacity: 0.55,
  });
  const holoRing = new THREE.Mesh(holoRingGeo, holoRingMat);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(0, 0.025, 0);
  group.add(holoRing);
  disposables.push(ringGeo, ringMat, holoRingGeo, holoRingMat);

  // Sweeping Sky Spotlight Beams
  const beamGeo = new THREE.ConeGeometry(1.8, 13, 16, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.075,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamLeft = new THREE.Mesh(beamGeo, beamMat);
  beamLeft.position.set(-5.8, 5.5, -10.5);
  beamLeft.rotation.z = -0.35;
  const beamRight = new THREE.Mesh(beamGeo, beamMat);
  beamRight.position.set(5.8, 5.5, -10.5);
  beamRight.rotation.z = 0.35;
  group.add(beamLeft, beamRight);
  disposables.push(beamGeo, beamMat);

  // Outer Marina Waterfront
  const waterGeo = new THREE.PlaneGeometry(90, 55);
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#050817',
    roughness: 0.12,
    metalness: 0.88,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.82, -11);
  group.add(water);
  disposables.push(waterGeo, waterMat);

  // Marina Bay Sands-Inspired 3-Tower + Skybridge Silhouette
  const mbsGroup = new THREE.Group();
  mbsGroup.position.set(2.5, -0.8, -16.5);
  const towerGeo = new THREE.BoxGeometry(1.5, 8.8, 1.3);
  const towerMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    emissive: '#1e1b4b',
    emissiveIntensity: 0.75,
    roughness: 0.4,
    metalness: 0.5,
  });
  const stripGeo = new THREE.BoxGeometry(1.56, 0.1, 1.34);
  const stripMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 2.1,
  });
  disposables.push(towerGeo, towerMat, stripGeo, stripMat);

  for (let i = -1; i <= 1; i += 1) {
    const tower = new THREE.Mesh(towerGeo, towerMat);
    tower.position.set(i * 2.2, 4.4, 0);
    mbsGroup.add(tower);
    for (let h = 1.6; h <= 7.8; h += 1.4) {
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(i * 2.2, h, 0);
      mbsGroup.add(strip);
    }
  }

  const skyGeo = new THREE.BoxGeometry(7.8, 0.65, 1.85);
  const skyMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
  });
  const skybridge = new THREE.Mesh(skyGeo, skyMat);
  skybridge.position.set(0.15, 9.0, 0);
  mbsGroup.add(skybridge);
  group.add(mbsGroup);
  disposables.push(skyGeo, skyMat);

  // Neon Supertree Pillars
  const supertreeMats: THREE.MeshStandardMaterial[] = [];
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.44, 6.2, 10);
  const canopyGeo = new THREE.ConeGeometry(2.1, 0.95, 12, 1, true);
  disposables.push(trunkGeo, canopyGeo);

  const supertreeConfigs = [
    { x: -9.5, z: -11.5, color: '#ec4899', scale: 1.08 },
    { x: -6.8, z: -13.0, color: '#a855f7', scale: 0.88 },
    { x: 9.8, z: -11.8, color: '#06b6d4', scale: 1.12 },
    { x: 12.2, z: -13.5, color: '#10b981', scale: 0.88 },
  ];

  for (const cfg of supertreeConfigs) {
    const stGroup = new THREE.Group();
    stGroup.position.set(cfg.x, -0.8, cfg.z);
    stGroup.scale.setScalar(cfg.scale);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#1e1b4b',
      emissive: cfg.color,
      emissiveIntensity: 0.6,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.color,
      emissiveIntensity: 2.2,
      wireframe: true,
    });
    supertreeMats.push(canopyMat);
    disposables.push(trunkMat, canopyMat);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 3.1;
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.y = 5.9;
    canopy.rotation.x = Math.PI;
    stGroup.add(trunk, canopy);
    group.add(stGroup);
  }

  // Stylized Merlion Glowing Crest Monument (Left)
  const merlionGroup = new THREE.Group();
  merlionGroup.position.set(-4.8, -0.8, -11.2);
  const merBaseGeo = new THREE.CylinderGeometry(0.95, 1.25, 1.4, 8);
  const merBodyGeo = new THREE.CylinderGeometry(0.45, 0.8, 2.8, 12);
  const merHeadGeo = new THREE.SphereGeometry(0.62, 14, 14);
  const merMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#38bdf8',
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const merBase = new THREE.Mesh(merBaseGeo, floorMat);
  merBase.position.y = 0.7;
  const merBody = new THREE.Mesh(merBodyGeo, merMat);
  merBody.position.y = 2.6;
  const merHead = new THREE.Mesh(merHeadGeo, merMat);
  merHead.position.y = 4.25;
  merlionGroup.add(merBase, merBody, merHead);
  group.add(merlionGroup);
  disposables.push(merBaseGeo, merBodyGeo, merHeadGeo, merMat);

  // Hawker Neon Billboards
  const signLeftTex = createNeonSignTexture('KOPI KOMBAT', 'SG 1V1 ARCADE', '#f59e0b', '#fb923c');
  const signRightTex = createNeonSignTexture('SHIOK ARENA', 'ROAST OR KENA KO', '#22d3ee', '#06b6d4');
  const signGeo = new THREE.PlaneGeometry(3.8, 1.45);
  const signLeftMat = new THREE.MeshBasicMaterial({ map: signLeftTex });
  const signRightMat = new THREE.MeshBasicMaterial({ map: signRightTex });
  const signLeft = new THREE.Mesh(signGeo, signLeftMat);
  signLeft.position.set(-5.4, 3.25, -5.4);
  signLeft.rotation.y = 0.26;
  const signRight = new THREE.Mesh(signGeo, signRightMat);
  signRight.position.set(5.4, 3.25, -5.4);
  signRight.rotation.y = -0.26;
  group.add(signLeft, signRight);
  disposables.push(signLeftTex, signRightTex, signGeo, signLeftMat, signRightMat);

  // Swaying Red & Gold Hawker Lanterns
  const lanterns: THREE.Mesh[] = [];
  const lanternGeo = new THREE.SphereGeometry(0.28, 14, 12);
  const lanternRedMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 2.3,
  });
  const lanternGoldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#f59e0b',
    emissiveIntensity: 2.1,
  });
  disposables.push(lanternGeo, lanternRedMat, lanternGoldMat);

  for (let i = -5; i <= 5; i += 1) {
    const l = new THREE.Mesh(lanternGeo, i % 2 === 0 ? lanternRedMat : lanternGoldMat);
    l.scale.set(1, 1.25, 1);
    l.position.set(i * 1.35, 4.8 + Math.abs(i) * 0.06, -4.1);
    lanterns.push(l);
    group.add(l);
  }

  // Background Ambient City Towers
  const cityGeo = new THREE.BoxGeometry(1.1, 1, 1.1);
  const cityMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    emissive: '#312e81',
    emissiveIntensity: 0.5,
  });
  disposables.push(cityGeo, cityMat);
  for (let i = -14; i <= 14; i += 2.3) {
    if (Math.abs(i - 2.5) < 4.5) continue;
    const h = 3.2 + (Math.abs(i * 7) % 5) * 1.15;
    const bldg = new THREE.Mesh(cityGeo, cityMat);
    bldg.scale.set(1.2, h, 1.2);
    bldg.position.set(i, h * 0.5 - 0.8, -19 - (Math.abs(i) % 3));
    group.add(bldg);
  }

  scene.add(group);

  return {
    group,
    update(time: number, hypeLevel: number) {
      actionPointLight.intensity = 2.6 + Math.sin(time * 4) * 0.35 + hypeLevel * 2.0;
      holoRing.rotation.z = time * 0.55;
      beamLeft.rotation.z = -0.35 + Math.sin(time * 0.9) * 0.16;
      beamRight.rotation.z = 0.35 - Math.sin(time * 0.9) * 0.16;
      for (let i = 0; i < lanterns.length; i += 1) {
        const lantern = lanterns[i];
        lantern.rotation.z = Math.sin(time * 1.8 + i * 0.7) * 0.14;
        lantern.position.y = 4.8 + Math.abs(i - 5) * 0.05 + Math.sin(time * 2.1 + i) * 0.05;
      }
      for (let i = 0; i < supertreeMats.length; i += 1) {
        supertreeMats[i].emissiveIntensity = 1.7 + Math.sin(time * 2.5 + i) * 0.35 + hypeLevel * 1.2;
      }
    },
    dispose() {
      scene.remove(group);
      for (const d of disposables) d.dispose();
    },
  };
}
