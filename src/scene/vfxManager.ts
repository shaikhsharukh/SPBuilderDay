import * as THREE from 'three/webgpu';
import type { CombatEvent, ProjectileState } from '@/game/types';

interface ActiveBurst {
  mesh: THREE.Group;
  ring: THREE.Mesh;
  sparks: THREE.Mesh[];
  velocities: THREE.Vector3[];
  age: number;
  maxAge: number;
  mat: THREE.MeshBasicMaterial;
}

export class VfxManager {
  private group = new THREE.Group();
  private bursts: ActiveBurst[] = [];
  private projMeshes = new Map<string, THREE.Group>();
  private sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  private ringGeo = new THREE.TorusGeometry(0.45, 0.055, 8, 24);
  private projCoreGeo = new THREE.SphereGeometry(0.32, 14, 14);
  private projRingGeo = new THREE.TorusGeometry(0.46, 0.05, 8, 20);

  constructor(private scene: THREE.Scene) {
    this.scene.add(this.group);
  }

  spawnFromEvent(ev: CombatEvent): void {
    if (
      ev.type !== 'hit' &&
      ev.type !== 'block' &&
      ev.type !== 'special' &&
      ev.type !== 'super' &&
      ev.type !== 'ko' &&
      ev.type !== 'double_ko'
    ) {
      return;
    }

    const color = ev.color ?? (ev.type === 'block' ? '#38bdf8' : '#fb923c');
    const burstGroup = new THREE.Group();
    burstGroup.position.set(ev.x, ev.y, 0.35);

    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
    });

    const ring = new THREE.Mesh(this.ringGeo, mat);
    burstGroup.add(ring);

    const sparkCount = ev.type === 'super' || ev.type === 'ko' ? 16 : 9;
    const sparks: THREE.Mesh[] = [];
    const velocities: THREE.Vector3[] = [];
    for (let i = 0; i < sparkCount; i += 1) {
      const s = new THREE.Mesh(this.sparkGeo, mat);
      const angle = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.4;
      const speed = (ev.type === 'super' || ev.type === 'ko' ? 8.5 : 5.5) + Math.random() * 4;
      velocities.push(
        new THREE.Vector3(
          Math.cos(angle) * speed,
          Math.sin(angle) * speed + 1.5,
          (Math.random() - 0.5) * 4,
        ),
      );
      sparks.push(s);
      burstGroup.add(s);
    }

    this.group.add(burstGroup);
    this.bursts.push({
      mesh: burstGroup,
      ring,
      sparks,
      velocities,
      age: 0,
      maxAge: ev.type === 'super' || ev.type === 'ko' ? 0.55 : 0.36,
      mat,
    });
  }

  syncProjectiles(projectiles: ProjectileState[], time: number): void {
    const activeIds = new Set(projectiles.map((p) => p.id));

    for (const [id, mesh] of this.projMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.group.remove(mesh);
        this.projMeshes.delete(id);
      }
    }

    for (const p of projectiles) {
      let mesh = this.projMeshes.get(p.id);
      if (!mesh) {
        mesh = new THREE.Group();
        const coreMat = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: p.color,
          emissiveIntensity: 3.0,
        });
        const outerMat = new THREE.MeshBasicMaterial({
          color: p.color,
          wireframe: true,
        });
        const core = new THREE.Mesh(this.projCoreGeo, coreMat);
        const halo = new THREE.Mesh(this.projRingGeo, outerMat);
        mesh.add(core, halo);
        this.group.add(mesh);
        this.projMeshes.set(p.id, mesh);
      }
      mesh.position.set(p.x, p.y, 0);
      mesh.rotation.z = time * 12;
      mesh.rotation.y = time * 8;
    }
  }

  update(dt: number): void {
    for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
      const b = this.bursts[i];
      b.age += dt;
      const t = b.age / b.maxAge;
      if (t >= 1) {
        this.group.remove(b.mesh);
        b.mat.dispose();
        this.bursts.splice(i, 1);
        continue;
      }

      b.ring.scale.setScalar(1 + t * 3.2);
      b.mat.opacity = 1 - t;

      for (let s = 0; s < b.sparks.length; s += 1) {
        const spark = b.sparks[s];
        const vel = b.velocities[s];
        spark.position.addScaledVector(vel, dt);
        vel.y -= 14 * dt;
        spark.scale.setScalar(1 - t * 0.8);
      }
    }
  }

  dispose(): void {
    this.scene.remove(this.group);
    this.sparkGeo.dispose();
    this.ringGeo.dispose();
    this.projCoreGeo.dispose();
    this.projRingGeo.dispose();
    for (const b of this.bursts) b.mat.dispose();
  }
}
