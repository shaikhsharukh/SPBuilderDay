import * as THREE from 'three/webgpu';
import { FIGHTERS, getMoveById } from '@/game/fighters';
import type { FighterId, FighterSimState } from '@/game/types';

export interface FighterRigHandle {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  blockShield: THREE.Mesh;
  auraRing: THREE.Mesh;
  scarf: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  updateFromSim: (sim: FighterSimState, time: number) => void;
  setConfig: (fighterId: FighterId, useMirror: boolean) => void;
  dispose: () => void;
}

export function createFighterRig(
  initialFighterId: FighterId,
  useMirror: boolean,
): FighterRigHandle {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const flashMaterials: THREE.MeshStandardMaterial[] = [];

  let fighterId = initialFighterId;
  let mirror = useMirror;

  const getPal = () => {
    const profile = FIGHTERS[fighterId];
    return mirror ? profile.mirrorPalette : profile.primaryPalette;
  };

  const makeMat = (
    colorHex: string,
    emissiveHex = '#000000',
    emissiveInt = 0,
    roughness = 0.28,
    metalness = 0.38,
  ) => {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: emissiveInt,
      roughness,
      metalness,
    });
    flashMaterials.push(mat);
    disposables.push(mat);
    return mat;
  };

  let pal = getPal();
  const primaryMat = makeMat(pal.primary, pal.primary, 0.22, 0.3, 0.45);
  const secondaryMat = makeMat(pal.secondary, '#000000', 0, 0.4, 0.55);
  const accentMat = makeMat(pal.accent, pal.accent, 1.4, 0.2, 0.7);
  const skinMat = makeMat(pal.skin, '#000000', 0, 0.55, 0.08);
  const hairMat = makeMat(pal.hair, '#000000', 0, 0.35, 0.25);
  const auraMat = makeMat(pal.aura, pal.aura, 2.2, 0.15, 0.7);

  // Dual Glowing Ground Aura Rings
  const auraGeo = new THREE.RingGeometry(0.62, 0.78, 40);
  const innerRingGeo = new THREE.TorusGeometry(0.48, 0.03, 10, 32);
  const auraMeshMat = new THREE.MeshBasicMaterial({
    color: pal.aura,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMeshMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;

  const innerRing = new THREE.Mesh(innerRingGeo, auraMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.05;
  root.add(auraRing, innerRing);
  disposables.push(auraGeo, innerRingGeo, auraMeshMat);

  // Sculpted Martial Waist / Belt
  const pelvisGeo = new THREE.CylinderGeometry(0.28, 0.24, 0.24, 16);
  const beltGeo = new THREE.TorusGeometry(0.27, 0.045, 10, 24);
  const pelvis = new THREE.Mesh(pelvisGeo, secondaryMat);
  pelvis.position.y = 0.92;
  const belt = new THREE.Mesh(beltGeo, accentMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.98;
  bodyPivot.add(pelvis, belt);
  disposables.push(pelvisGeo, beltGeo);

  // Torso Group (Tapered Heroic V-Shape Chest + Armored Pauldrons)
  const torso = new THREE.Group();
  torso.position.set(0, 1.02, 0);
  bodyPivot.add(torso);

  const chestGeo = new THREE.CylinderGeometry(0.36, 0.24, 0.62, 18);
  const chest = new THREE.Mesh(chestGeo, primaryMat);
  chest.scale.set(1.12, 1, 0.78);
  chest.position.y = 0.32;
  torso.add(chest);
  disposables.push(chestGeo);

  // Glowing Reactor Core on Chest
  const coreGeo = new THREE.TorusGeometry(0.11, 0.03, 10, 24);
  const core = new THREE.Mesh(coreGeo, accentMat);
  core.position.set(0, 0.4, 0.27);
  torso.add(core);
  disposables.push(coreGeo);

  // Sculpted Shoulder Pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.18, 14, 12);
  const leftPauldron = new THREE.Mesh(pauldronGeo, accentMat);
  leftPauldron.scale.set(1.25, 0.8, 1.0);
  leftPauldron.position.set(-0.42, 0.57, 0);
  const rightPauldron = new THREE.Mesh(pauldronGeo, accentMat);
  rightPauldron.scale.set(1.25, 0.8, 1.0);
  rightPauldron.position.set(0.42, 0.57, 0);
  torso.add(leftPauldron, rightPauldron);
  disposables.push(pauldronGeo);

  // Multi-Segment Flowing Scarf / Cyber Ribbon
  const scarf = new THREE.Group();
  scarf.position.set(-0.1, 0.56, -0.22);
  const scarfSegGeo = new THREE.CapsuleGeometry(0.06, 0.28, 6, 10);
  const scarf1 = new THREE.Mesh(scarfSegGeo, accentMat);
  scarf1.position.set(0, -0.18, -0.08);
  scarf1.rotation.x = 0.45;
  const scarf2 = new THREE.Mesh(scarfSegGeo, auraMat);
  scarf2.position.set(0.05, -0.4, -0.22);
  scarf2.rotation.x = 0.75;
  scarf.add(scarf1, scarf2);
  torso.add(scarf);
  disposables.push(scarfSegGeo);

  // Sculpted Head + Curved Visor + Fighter Hair/Crest
  const head = new THREE.Group();
  head.position.set(0, 0.74, 0);
  torso.add(head);

  const neckGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 0.02;
  head.add(neck);

  const skullGeo = new THREE.SphereGeometry(0.22, 18, 16);
  const skull = new THREE.Mesh(skullGeo, skinMat);
  skull.scale.set(0.95, 1.08, 1.0);
  skull.position.y = 0.22;
  head.add(skull);

  // Curved Cyber Sunglasses / Visor Band
  const visorGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.085, 18, 1, false, -0.95, 1.9);
  const visor = new THREE.Mesh(visorGeo, accentMat);
  visor.position.set(0, 0.24, 0.02);
  head.add(visor);

  // Hair Crown + Spikes / Hairpin Crest
  const hairCapGeo = new THREE.SphereGeometry(0.235, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.24, -0.02);
  hairCap.rotation.x = -0.22;
  head.add(hairCap);

  const crestGeo = new THREE.ConeGeometry(0.11, 0.34, 10);
  const crest = new THREE.Mesh(crestGeo, hairMat);
  crest.position.set(0, 0.48, -0.02);
  crest.rotation.x = -0.2;
  head.add(crest);

  const crownOrbGeo = new THREE.SphereGeometry(0.09, 12, 12);
  const crownOrb = new THREE.Mesh(crownOrbGeo, accentMat);
  crownOrb.position.set(0, 0.45, -0.08);
  head.add(crownOrb);

  disposables.push(neckGeo, skullGeo, visorGeo, hairCapGeo, crestGeo, crownOrbGeo);

  // Articulated Sculpted Arms & Glowing Arcade Gauntlets
  const upperArmGeo = new THREE.CapsuleGeometry(0.085, 0.24, 8, 12);
  const forearmGeo = new THREE.CapsuleGeometry(0.095, 0.22, 8, 12);
  const fistGeo = new THREE.SphereGeometry(0.15, 14, 12);
  const cuffGeo = new THREE.TorusGeometry(0.115, 0.028, 8, 16);
  disposables.push(upperArmGeo, forearmGeo, fistGeo, cuffGeo);

  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.44, 0.55, 0);

    const upper = new THREE.Mesh(upperArmGeo, skinMat);
    upper.position.y = -0.16;

    const forearm = new THREE.Mesh(forearmGeo, primaryMat);
    forearm.position.set(0, -0.36, 0.08);
    forearm.rotation.x = -0.45;

    const cuff = new THREE.Mesh(cuffGeo, accentMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.42, 0.12);

    const glove = new THREE.Mesh(fistGeo, auraMat);
    glove.scale.set(1.05, 1.05, 1.25);
    glove.position.set(0, -0.5, 0.16);

    armGroup.add(upper, forearm, cuff, glove);
    torso.add(armGroup);
    return armGroup;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Articulated Sculpted Legs & Heavy Arcade Boots
  const thighGeo = new THREE.CapsuleGeometry(0.11, 0.3, 8, 12);
  const shinGeo = new THREE.CapsuleGeometry(0.095, 0.3, 8, 12);
  const bootGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.2, 14);
  const toeGeo = new THREE.SphereGeometry(0.13, 12, 10);
  disposables.push(thighGeo, shinGeo, bootGeo, toeGeo);

  const makeLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.18, 0.86, 0);

    const thigh = new THREE.Mesh(thighGeo, secondaryMat);
    thigh.position.y = -0.22;

    const shin = new THREE.Mesh(shinGeo, primaryMat);
    shin.position.set(0, -0.56, 0);

    const boot = new THREE.Mesh(bootGeo, primaryMat);
    boot.position.set(0, -0.76, 0.02);

    const toe = new THREE.Mesh(toeGeo, accentMat);
    toe.scale.set(0.9, 0.65, 1.35);
    toe.position.set(0, -0.81, 0.1);

    legGroup.add(thigh, shin, boot, toe);
    bodyPivot.add(legGroup);
    return legGroup;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Glowing Hexagonal Energy Block Shield
  const shieldGeo = new THREE.IcosahedronGeometry(0.92, 1);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    wireframe: true,
    transparent: true,
    opacity: 0.88,
  });
  const blockShield = new THREE.Mesh(shieldGeo, shieldMat);
  blockShield.position.set(0, 1.18, 0.62);
  blockShield.scale.set(0.9, 1.15, 0.35);
  blockShield.visible = false;
  bodyPivot.add(blockShield);
  disposables.push(shieldGeo, shieldMat);

  function applyScaleAndColors(): void {
    pal = getPal();
    primaryMat.color.set(pal.primary);
    primaryMat.emissive.set(pal.primary);
    secondaryMat.color.set(pal.secondary);
    accentMat.color.set(pal.accent);
    accentMat.emissive.set(pal.accent);
    skinMat.color.set(pal.skin);
    hairMat.color.set(pal.hair);
    auraMat.color.set(pal.aura);
    auraMat.emissive.set(pal.aura);
    auraMeshMat.color.set(pal.aura);

    if (fighterId === 'makcik-thunder') {
      bodyPivot.scale.set(1.22, 1.07, 1.18);
      crest.visible = false;
      crownOrb.visible = true;
      scarf.visible = true;
      leftPauldron.scale.set(1.45, 0.95, 1.2);
      rightPauldron.scale.set(1.45, 0.95, 1.2);
    } else if (fighterId === 'ah-beng') {
      bodyPivot.scale.set(0.95, 1.0, 0.95);
      crest.visible = true;
      crownOrb.visible = false;
      scarf.visible = false;
      leftPauldron.scale.set(1.05, 0.75, 1.0);
      rightPauldron.scale.set(1.05, 0.75, 1.0);
    } else {
      bodyPivot.scale.set(1.03, 1.02, 1.03);
      crest.visible = false;
      crownOrb.visible = false;
      scarf.visible = true;
      leftPauldron.scale.set(1.2, 0.82, 1.05);
      rightPauldron.scale.set(1.2, 0.82, 1.05);
    }
  }

  applyScaleAndColors();

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    blockShield,
    auraRing,
    scarf,
    flashMaterials,
    setConfig(newId: FighterId, newMirror: boolean) {
      if (fighterId !== newId || mirror !== newMirror) {
        fighterId = newId;
        mirror = newMirror;
        applyScaleAndColors();
      }
    },
    updateFromSim(sim: FighterSimState, time: number) {
      this.setConfig(sim.fighterId, sim.useMirrorPalette);

      root.position.set(sim.x, sim.y, 0);
      bodyPivot.rotation.y = sim.facing === 1 ? Math.PI / 2 : -Math.PI / 2;

      bodyPivot.position.set(0, 0, 0);
      bodyPivot.rotation.x = 0;
      bodyPivot.rotation.z = 0;
      torso.rotation.set(0, 0, 0);
      torso.position.set(0, 1.02, 0);
      head.rotation.set(0, 0, 0);
      leftArm.rotation.set(-0.35, 0, -0.2);
      rightArm.rotation.set(-0.85, 0, 0.2);
      leftLeg.rotation.set(0, 0, 0);
      rightLeg.rotation.set(0, 0, 0);
      blockShield.visible = false;

      scarf.rotation.x = 0.25 + Math.sin(time * 8 + sim.slot) * 0.2;
      scarf.rotation.z = Math.cos(time * 5 + sim.slot) * 0.1;
      innerRing.rotation.z = time * 2.5;
      auraRing.scale.setScalar(1 + Math.sin(time * 5) * 0.07 + (sim.superMeter >= 100 ? 0.22 : 0));

      const hitFlash = sim.state === 'hitstun' && sim.stateFrame % 4 < 2;
      for (const m of flashMaterials) {
        if (hitFlash) {
          m.emissiveIntensity = 3.0;
        } else if (m === accentMat || m === auraMat) {
          m.emissiveIntensity = sim.superMeter >= 100 ? 2.8 : 1.6;
        } else if (m === primaryMat) {
          m.emissiveIntensity = 0.22;
        } else {
          m.emissiveIntensity = 0;
        }
      }

      switch (sim.state) {
        case 'idle': {
          const bob = Math.sin(time * 5.2 + sim.slot) * 0.045;
          torso.position.y = 1.02 + bob;
          torso.rotation.y = 0.22;
          leftArm.rotation.set(-1.15, 0.25, -0.28);
          rightArm.rotation.set(-1.35, -0.25, 0.28);
          leftLeg.rotation.x = -0.24;
          rightLeg.rotation.x = 0.28;
          break;
        }
        case 'walk': {
          const s = Math.sin(time * 13.5);
          leftLeg.rotation.x = s * 0.65;
          rightLeg.rotation.x = -s * 0.65;
          leftArm.rotation.x = -1.0 - s * 0.45;
          rightArm.rotation.x = -1.0 + s * 0.45;
          torso.position.y = 1.02 + Math.abs(s) * 0.055;
          torso.rotation.x = 0.1;
          break;
        }
        case 'jump': {
          leftLeg.rotation.x = -0.75;
          rightLeg.rotation.x = -0.95;
          leftArm.rotation.set(-2.2, 0, -0.4);
          rightArm.rotation.set(-2.0, 0, 0.4);
          break;
        }
        case 'crouch': {
          bodyPivot.position.y = -0.34;
          torso.rotation.x = 0.35;
          leftLeg.rotation.x = -0.85;
          rightLeg.rotation.x = -0.85;
          leftArm.rotation.set(-1.3, 0.3, -0.2);
          rightArm.rotation.set(-1.3, -0.3, 0.2);
          break;
        }
        case 'block': {
          blockShield.visible = true;
          blockShield.rotation.y = time * 3;
          torso.rotation.x = -0.1;
          leftArm.rotation.set(-1.55, 0.65, -0.1);
          rightArm.rotation.set(-1.55, -0.65, 0.1);
          leftLeg.rotation.x = -0.3;
          rightLeg.rotation.x = 0.35;
          break;
        }
        case 'startup':
        case 'active':
        case 'recovery': {
          const move = getMoveById(sim.fighterId, sim.activeMoveId);
          const p = sim.state === 'active' ? 1.0 : sim.state === 'startup' ? 0.35 : 0.45;
          if (!move || move.slot === 'light') {
            torso.rotation.y = -0.45 * p;
            rightArm.rotation.set(-1.58 * p, 0, 0.1);
            leftArm.rotation.set(-0.9, 0.2, -0.3);
          } else if (move.slot === 'heavy') {
            torso.rotation.x = -0.28 * p;
            rightLeg.rotation.x = -1.58 * p;
            leftLeg.rotation.x = 0.25;
            leftArm.rotation.set(-1.1, 0, -0.7);
          } else if (move.slot === 'special1') {
            if (move.isProjectile) {
              torso.rotation.x = 0.25 * p;
              leftArm.rotation.set(-1.55 * p, 0.15, 0);
              rightArm.rotation.set(-1.55 * p, -0.15, 0);
            } else {
              torso.rotation.x = 0.45 * p;
              rightArm.rotation.set(-1.8 * p, 0, 0);
              leftArm.rotation.set(-1.8 * p, 0, 0);
            }
          } else if (move.slot === 'special2') {
            if (move.isDash) {
              bodyPivot.rotation.y += sim.stateFrame * 0.68;
              rightLeg.rotation.x = -1.45;
              leftArm.rotation.z = -1.35;
              rightArm.rotation.z = 1.35;
            } else {
              torso.rotation.x = -0.2;
              rightArm.rotation.set(-2.95 * p, 0, 0.1);
              leftLeg.rotation.x = -0.8;
            }
          } else if (move.slot === 'super') {
            bodyPivot.rotation.y += sim.stateFrame * 0.85;
            torso.rotation.x = 0.35;
            leftArm.rotation.set(-2.2, 0, -0.8);
            rightArm.rotation.set(-2.2, 0, 0.8);
          }
          break;
        }
        case 'hitstun': {
          torso.rotation.x = -0.58;
          head.rotation.x = -0.45;
          leftArm.rotation.set(-0.5, 0, -0.8);
          rightArm.rotation.set(-0.5, 0, 0.8);
          break;
        }
        case 'taunt': {
          const wave = Math.sin(time * 16) * 0.28;
          torso.rotation.y = 0.4;
          rightArm.rotation.set(-2.35 + wave, 0, 0.35);
          leftArm.rotation.set(-0.8, 0.4, -0.2);
          break;
        }
        case 'ko': {
          bodyPivot.position.y = 0.22;
          bodyPivot.rotation.x = -Math.PI / 2;
          leftArm.rotation.z = -0.9;
          rightArm.rotation.z = 0.9;
          break;
        }
        case 'victory': {
          torso.position.y = 1.02 + Math.abs(Math.sin(time * 4)) * 0.08;
          rightArm.rotation.set(-2.85, 0, 0.2);
          leftArm.rotation.set(-0.6, 0.3, -0.4);
          break;
        }
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
