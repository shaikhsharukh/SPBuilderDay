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
  scarf: THREE.Mesh;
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

  const makeMat = (colorHex: string, emissiveHex = '#000000', emissiveInt = 0) => {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: emissiveInt,
      roughness: 0.35,
      metalness: 0.25,
    });
    flashMaterials.push(mat);
    disposables.push(mat);
    return mat;
  };

  let pal = getPal();
  const primaryMat = makeMat(pal.primary, pal.primary, 0.2);
  const secondaryMat = makeMat(pal.secondary);
  const accentMat = makeMat(pal.accent, pal.accent, 0.9);
  const skinMat = makeMat(pal.skin);
  const hairMat = makeMat(pal.hair);
  const auraMat = makeMat(pal.aura, pal.aura, 1.8);

  // Ground Aura Ring
  const auraGeo = new THREE.RingGeometry(0.55, 0.72, 32);
  const auraMeshMat = new THREE.MeshBasicMaterial({
    color: pal.aura,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  });
  const auraRing = new THREE.Mesh(auraGeo, auraMeshMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  root.add(auraRing);
  disposables.push(auraGeo, auraMeshMat);

  // Pelvis / Belt
  const pelvisGeo = new THREE.BoxGeometry(0.58, 0.26, 0.38);
  const pelvis = new THREE.Mesh(pelvisGeo, secondaryMat);
  pelvis.position.y = 0.88;
  bodyPivot.add(pelvis);
  disposables.push(pelvisGeo);

  // Torso Group
  const torso = new THREE.Group();
  torso.position.set(0, 1.0, 0);
  bodyPivot.add(torso);

  const chestGeo = new THREE.BoxGeometry(0.68, 0.64, 0.42);
  const chest = new THREE.Mesh(chestGeo, primaryMat);
  chest.position.y = 0.34;
  torso.add(chest);
  disposables.push(chestGeo);

  // Glowing chest emblem
  const emblemGeo = new THREE.BoxGeometry(0.32, 0.16, 0.45);
  const emblem = new THREE.Mesh(emblemGeo, accentMat);
  emblem.position.set(0, 0.4, 0);
  torso.add(emblem);
  disposables.push(emblemGeo);

  // Trailing Kopitiam Scarf / Jacket Collar
  const scarfGeo = new THREE.BoxGeometry(0.24, 0.62, 0.1);
  const scarf = new THREE.Mesh(scarfGeo, accentMat);
  scarf.position.set(-0.18, 0.35, -0.25);
  torso.add(scarf);
  disposables.push(scarfGeo);

  // Head Group
  const head = new THREE.Group();
  head.position.set(0, 0.78, 0);
  torso.add(head);

  const skullGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
  const skull = new THREE.Mesh(skullGeo, skinMat);
  skull.position.y = 0.21;
  head.add(skull);
  disposables.push(skullGeo);

  // Visor / Sunglasses / Eyes
  const visorGeo = new THREE.BoxGeometry(0.45, 0.12, 0.22);
  const visor = new THREE.Mesh(visorGeo, accentMat);
  visor.position.set(0, 0.24, 0.14);
  head.add(visor);
  disposables.push(visorGeo);

  // Hair / Crown / Bun
  const hairGeo = new THREE.BoxGeometry(0.48, 0.22, 0.46);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.set(0, 0.44, -0.02);
  head.add(hair);
  disposables.push(hairGeo);

  // Fighter-distinct silhouette crown props
  const spikeGeo = new THREE.ConeGeometry(0.14, 0.36, 6);
  const spike = new THREE.Mesh(spikeGeo, accentMat);
  spike.position.set(0, 0.58, 0.04);
  head.add(spike);
  disposables.push(spikeGeo);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.46, 0.58, 0);
    const upperGeo = new THREE.BoxGeometry(0.22, 0.44, 0.22);
    const upper = new THREE.Mesh(upperGeo, skinMat);
    upper.position.y = -0.18;
    const gloveGeo = new THREE.BoxGeometry(0.28, 0.28, 0.3);
    const glove = new THREE.Mesh(gloveGeo, auraMat);
    glove.position.set(0, -0.46, 0.05);
    armGroup.add(upper, glove);
    disposables.push(upperGeo, gloveGeo);
    torso.add(armGroup);
    return armGroup;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.19, 0.82, 0);
    const thighGeo = new THREE.BoxGeometry(0.24, 0.46, 0.26);
    const thigh = new THREE.Mesh(thighGeo, secondaryMat);
    thigh.position.y = -0.22;
    const bootGeo = new THREE.BoxGeometry(0.27, 0.38, 0.36);
    const boot = new THREE.Mesh(bootGeo, primaryMat);
    boot.position.set(0, -0.62, 0.04);
    legGroup.add(thigh, boot);
    disposables.push(thighGeo, bootGeo);
    bodyPivot.add(legGroup);
    return legGroup;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Translucent Hex Block Shield
  const shieldGeo = new THREE.CylinderGeometry(0.9, 0.9, 1.5, 6);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    wireframe: true,
    transparent: true,
    opacity: 0.85,
  });
  const blockShield = new THREE.Mesh(shieldGeo, shieldMat);
  blockShield.position.set(0, 1.15, 0.65);
  blockShield.rotation.x = Math.PI / 2;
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
      bodyPivot.scale.set(1.22, 1.08, 1.2);
      spike.scale.set(1.3, 0.7, 1.3);
      scarf.visible = true;
    } else if (fighterId === 'ah-beng') {
      bodyPivot.scale.set(0.94, 1.0, 0.94);
      spike.scale.set(1.0, 1.35, 1.0);
      scarf.visible = false;
    } else {
      bodyPivot.scale.set(1.02, 1.02, 1.02);
      spike.scale.set(0.8, 0.4, 0.8);
      scarf.visible = true;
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
      // Orient toward opponent (+1 faces +X -> rotation.y = +PI/2)
      bodyPivot.rotation.y = sim.facing === 1 ? Math.PI / 2 : -Math.PI / 2;

      // Reset default pose
      bodyPivot.position.set(0, 0, 0);
      bodyPivot.rotation.x = 0;
      bodyPivot.rotation.z = 0;
      torso.rotation.set(0, 0, 0);
      torso.position.set(0, 1.0, 0);
      head.rotation.set(0, 0, 0);
      leftArm.rotation.set(-0.4, 0, -0.2);
      rightArm.rotation.set(-0.85, 0, 0.25);
      leftLeg.rotation.set(0, 0, 0);
      rightLeg.rotation.set(0, 0, 0);
      blockShield.visible = false;

      scarf.rotation.x = 0.25 + Math.sin(time * 7 + sim.slot) * 0.16;
      auraRing.scale.setScalar(1 + Math.sin(time * 5) * 0.06 + (sim.superMeter >= 100 ? 0.22 : 0));

      // Flash white during active hitstun or super startup
      const hitFlash = sim.state === 'hitstun' && sim.stateFrame % 4 < 2;
      for (const m of flashMaterials) {
        if (hitFlash) {
          m.emissiveIntensity = 2.6;
        } else if (m === accentMat || m === auraMat) {
          m.emissiveIntensity = sim.superMeter >= 100 ? 2.4 : 1.4;
        } else if (m === primaryMat) {
          m.emissiveIntensity = 0.2;
        } else {
          m.emissiveIntensity = 0;
        }
      }

      switch (sim.state) {
        case 'idle': {
          const bob = Math.sin(time * 5.2 + sim.slot) * 0.04;
          torso.position.y = 1.0 + bob;
          leftArm.rotation.set(-1.1, 0.2, -0.25);
          rightArm.rotation.set(-1.35, -0.2, 0.25);
          leftLeg.rotation.x = -0.22;
          rightLeg.rotation.x = 0.25;
          break;
        }
        case 'walk': {
          const s = Math.sin(time * 13);
          leftLeg.rotation.x = s * 0.65;
          rightLeg.rotation.x = -s * 0.65;
          leftArm.rotation.x = -1.0 - s * 0.4;
          rightArm.rotation.x = -1.0 + s * 0.4;
          torso.position.y = 1.0 + Math.abs(s) * 0.05;
          break;
        }
        case 'jump': {
          leftLeg.rotation.x = -0.7;
          rightLeg.rotation.x = -0.9;
          leftArm.rotation.set(-2.2, 0, -0.4);
          rightArm.rotation.set(-2.0, 0, 0.4);
          break;
        }
        case 'crouch': {
          bodyPivot.position.y = -0.35;
          torso.rotation.x = 0.35;
          leftLeg.rotation.x = -0.85;
          rightLeg.rotation.x = -0.85;
          leftArm.rotation.set(-1.3, 0.3, -0.2);
          rightArm.rotation.set(-1.3, -0.3, 0.2);
          break;
        }
        case 'block': {
          blockShield.visible = true;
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
            torso.rotation.x = -0.25 * p;
            rightLeg.rotation.x = -1.55 * p;
            leftLeg.rotation.x = 0.25;
            leftArm.rotation.set(-1.1, 0, -0.7);
          } else if (move.slot === 'special1') {
            if (move.isProjectile) {
              torso.rotation.x = 0.25 * p;
              leftArm.rotation.set(-1.55 * p, 0.15, 0);
              rightArm.rotation.set(-1.55 * p, -0.15, 0);
            } else {
              torso.rotation.x = 0.42 * p;
              rightArm.rotation.set(-1.8 * p, 0, 0);
              leftArm.rotation.set(-1.8 * p, 0, 0);
            }
          } else if (move.slot === 'special2') {
            if (move.isDash) {
              // Cyclone / Lariat 360 spin
              bodyPivot.rotation.y += sim.stateFrame * 0.65;
              rightLeg.rotation.x = -1.45;
              leftArm.rotation.z = -1.35;
              rightArm.rotation.z = 1.35;
            } else {
              // Rising Dragon Uppercut
              torso.rotation.x = -0.2;
              rightArm.rotation.set(-2.95 * p, 0, 0.1);
              leftLeg.rotation.x = -0.8;
            }
          } else if (move.slot === 'super') {
            bodyPivot.rotation.y += sim.stateFrame * 0.8;
            torso.rotation.x = 0.35;
            leftArm.rotation.set(-2.2, 0, -0.8);
            rightArm.rotation.set(-2.2, 0, 0.8);
          }
          break;
        }
        case 'hitstun': {
          torso.rotation.x = -0.55;
          head.rotation.x = -0.45;
          leftArm.rotation.set(-0.5, 0, -0.8);
          rightArm.rotation.set(-0.5, 0, 0.8);
          break;
        }
        case 'taunt': {
          const wave = Math.sin(time * 16) * 0.25;
          torso.rotation.y = 0.35;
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
          torso.position.y = 1.0 + Math.abs(Math.sin(time * 4)) * 0.08;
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
