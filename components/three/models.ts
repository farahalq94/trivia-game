import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type ModelName = "controller" | "tetromino" | "pong" | "crown" | "npc" | "trophy";

/** Relic neon tokens as three.js colours. */
const NEON = {
  magenta: 0xff4fd8,
  violet: 0xa875ff,
  blue: 0x4d7dff,
  coral: 0xff6a5c,
  acid: 0xf3dc3a,
  cyan: 0x46d9ff,
  void: 0x2b1c48,
};

export type BuiltModel = {
  group: THREE.Group;
  /** Per-frame animation; t = seconds since start, dt = frame seconds. */
  update?: (t: number, dt: number) => void;
  /** Model-specific reaction to a tap. */
  onTap?: () => void;
};

/** Oil-slick iridescent finish, the Relic "fossil" look. */
function iridescent(color: number, glow = 0.08) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.35,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    iridescence: 1,
    iridescenceIOR: 1.6,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 820,
    emissive: color,
    emissiveIntensity: glow,
  });
}

function dark() {
  return new THREE.MeshPhysicalMaterial({ color: NEON.void, metalness: 0.4, roughness: 0.35, clearcoat: 0.6 });
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}

const rbox = (w: number, h: number, d: number, r = 0.12) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2));

/** A 0→1→0 pulse that decays; returns the current value and advances it. */
function decay(value: number, dt: number, rate = 2.5) {
  return Math.max(0, value - dt * rate);
}

function controller(): BuiltModel {
  const g = new THREE.Group();
  const shell = iridescent(NEON.violet);
  g.add(mesh(rbox(2.6, 1.1, 0.55, 0.3), shell));

  for (const side of [-1, 1]) {
    const grip = mesh(new THREE.CapsuleGeometry(0.38, 0.7, 8, 20), shell, side * 1.05, -0.55, 0);
    grip.rotation.z = side * 0.5;
    g.add(grip);
  }

  const pad = dark();
  g.add(mesh(rbox(0.56, 0.18, 0.16, 0.05), pad, -0.8, 0.1, 0.3));
  g.add(mesh(rbox(0.18, 0.56, 0.16, 0.05), pad, -0.8, 0.1, 0.3));

  const buttonColors = [NEON.magenta, NEON.blue, NEON.acid, NEON.cyan];
  const offsets = [
    [0, 0.2],
    [0.2, 0],
    [0, -0.2],
    [-0.2, 0],
  ];
  const buttons = buttonColors.map((c, i) => {
    const b = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 24), iridescent(c, 0.35), 0.8 + offsets[i][0], 0.1 + offsets[i][1], 0.3);
    b.rotation.x = Math.PI / 2;
    g.add(b);
    return b;
  });

  for (const side of [-1, 1]) {
    const stick = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 16), pad, side * 0.38, -0.3, 0.36);
    stick.rotation.x = Math.PI / 2;
    g.add(stick);
    g.add(mesh(new THREE.SphereGeometry(0.16, 24, 16), iridescent(NEON.magenta, 0.2), side * 0.38, -0.3, 0.48));
  }

  let flash = 0;
  return {
    group: g,
    update: (t, dt) => {
      flash = decay(flash, dt, 1.2);
      buttons.forEach((b, i) => {
        const wave = flash > 0 ? Math.max(0, Math.sin(t * 14 - i * 1.2)) * flash : 0;
        (b.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.35 + wave * 2.5;
        b.position.z = 0.3 - wave * 0.05;
      });
    },
    onTap: () => {
      flash = 1;
    },
  };
}

function tetromino(): BuiltModel {
  const g = new THREE.Group();
  const cells: [number, number, number][] = [
    [-1, 0.5, NEON.magenta],
    [0, 0.5, NEON.violet],
    [1, 0.5, NEON.blue],
    [0, -0.5, NEON.coral],
  ];
  const cubes = cells.map(([x, y, c]) => {
    const m = mesh(rbox(0.92, 0.92, 0.92, 0.14), iridescent(c), x, y, 0);
    m.userData.home = new THREE.Vector3(x, y, 0);
    g.add(m);
    return m;
  });

  let burst = 0;
  return {
    group: g,
    update: (_t, dt) => {
      burst = decay(burst, dt, 1.4);
      const spread = Math.sin(burst * Math.PI) * 0.7;
      cubes.forEach((m) => {
        const home = m.userData.home as THREE.Vector3;
        const dir = home.clone().add(new THREE.Vector3(0, 0, 0.0001)).normalize();
        m.position.copy(home).addScaledVector(dir, spread);
        m.rotation.set(spread * 1.5, spread * 2, 0);
      });
    },
    onTap: () => {
      burst = 1;
    },
  };
}

function pong(): BuiltModel {
  const g = new THREE.Group();
  const left = mesh(rbox(0.22, 1.1, 0.3, 0.1), iridescent(NEON.blue), -1.45, 0, 0);
  const right = mesh(rbox(0.22, 1.1, 0.3, 0.1), iridescent(NEON.magenta), 1.45, 0, 0);
  const ball = mesh(new THREE.SphereGeometry(0.17, 32, 16), iridescent(NEON.acid, 0.6));
  g.add(left, right, ball);

  const net = iridescent(NEON.violet, 0.15);
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(0.06, 0.16, 0.06, 0.02), net, 0, -1 + i * 0.4, -0.1));

  const pos = new THREE.Vector2(0, 0);
  const vel = new THREE.Vector2(1.6, 1.0);
  let boost = 0;
  return {
    group: g,
    update: (_t, dt) => {
      boost = decay(boost, dt, 0.5);
      const speed = 1 + boost * 2.5;
      pos.addScaledVector(vel, dt * speed);
      if (pos.x > 1.2 || pos.x < -1.2) {
        vel.x *= -1;
        pos.x = THREE.MathUtils.clamp(pos.x, -1.2, 1.2);
      }
      if (pos.y > 0.95 || pos.y < -0.95) {
        vel.y *= -1;
        pos.y = THREE.MathUtils.clamp(pos.y, -0.95, 0.95);
      }
      ball.position.set(pos.x, pos.y, 0);
      const follow = Math.min(1, dt * 6);
      left.position.y += (pos.y - left.position.y) * follow * (vel.x < 0 ? 1 : 0.4);
      right.position.y += (pos.y - right.position.y) * follow * (vel.x > 0 ? 1 : 0.4);
    },
    onTap: () => {
      boost = 1;
    },
  };
}

function crown(): BuiltModel {
  const g = new THREE.Group();
  const gold = iridescent(NEON.acid, 0.12);
  const band = mesh(new THREE.CylinderGeometry(1, 1.05, 0.55, 64, 1, true), gold);
  (band.material as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide;
  g.add(band);
  g.add(mesh(new THREE.TorusGeometry(1.03, 0.07, 16, 64), gold, 0, -0.27, 0).rotateX(Math.PI / 2));

  const jewelColors = [NEON.magenta, NEON.blue, NEON.coral, NEON.violet, NEON.cyan, NEON.magenta];
  const jewels: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 1.0;
    const z = Math.sin(a) * 1.0;
    g.add(mesh(new THREE.ConeGeometry(0.24, 0.75, 20), gold, x, 0.62, z));
    const jewel = mesh(new THREE.SphereGeometry(0.13, 24, 16), iridescent(jewelColors[i], 0.4), x, 1.05, z);
    jewels.push(jewel);
    g.add(jewel);
    g.add(mesh(new THREE.OctahedronGeometry(0.12), iridescent(jewelColors[(i + 2) % 6], 0.3), Math.cos(a) * 1.06, 0, Math.sin(a) * 1.06));
  }
  g.rotation.x = 0.25;

  let sparkle = 0;
  return {
    group: g,
    update: (t, dt) => {
      sparkle = decay(sparkle, dt, 1);
      jewels.forEach((j, i) => {
        const s = 1 + Math.max(0, Math.sin(t * 10 + i)) * sparkle * 0.9;
        j.scale.setScalar(s);
      });
    },
    onTap: () => {
      sparkle = 1;
    },
  };
}

function npc(): BuiltModel {
  const g = new THREE.Group();
  const skin = iridescent(NEON.coral);
  const shirt = iridescent(NEON.blue);
  const legs = iridescent(NEON.violet);
  const eye = dark();

  g.add(mesh(rbox(0.9, 0.9, 0.9, 0.12), skin, 0, 0.95, 0));
  g.add(mesh(rbox(0.14, 0.2, 0.06, 0.03), eye, -0.2, 1.0, 0.46));
  g.add(mesh(rbox(0.14, 0.2, 0.06, 0.03), eye, 0.2, 1.0, 0.46));
  g.add(mesh(rbox(0.9, 1.0, 0.5, 0.1), shirt, 0, 0, 0));
  const armL = new THREE.Group();
  armL.position.set(-0.6, 0.4, 0);
  armL.add(mesh(rbox(0.28, 0.9, 0.3, 0.08), shirt, 0, -0.4, 0));
  const armR = new THREE.Group();
  armR.position.set(0.6, 0.4, 0);
  armR.add(mesh(rbox(0.28, 0.9, 0.3, 0.08), shirt, 0, -0.4, 0));
  g.add(armL, armR);
  g.add(mesh(rbox(0.38, 0.8, 0.4, 0.08), legs, -0.22, -0.9, 0));
  g.add(mesh(rbox(0.38, 0.8, 0.4, 0.08), legs, 0.22, -0.9, 0));

  // The quest-giver "!" floating above the head.
  const alert = new THREE.Group();
  const acid = iridescent(NEON.acid, 0.5);
  alert.add(mesh(rbox(0.2, 0.55, 0.2, 0.06), acid, 0, 0.25, 0));
  alert.add(mesh(rbox(0.2, 0.2, 0.2, 0.06), acid, 0, -0.22, 0));
  alert.position.set(0, 1.95, 0);
  g.add(alert);

  let wave = 0;
  return {
    group: g,
    update: (t, dt) => {
      wave = decay(wave, dt, 0.7);
      alert.position.y = 1.95 + Math.sin(t * 3) * 0.08 + Math.sin(wave * Math.PI) * 0.5;
      alert.rotation.y = t * 1.5;
      armR.rotation.z = wave > 0 ? 2.4 + Math.sin(t * 16) * 0.35 * wave : 0;
    },
    onTap: () => {
      wave = 1;
    },
  };
}

function trophy(): BuiltModel {
  const g = new THREE.Group();
  const gold = iridescent(NEON.acid, 0.1);
  const profile = [
    [0, -0.2],
    [0.35, -0.15],
    [0.7, 0.2],
    [0.85, 0.7],
    [0.9, 1.15],
    [0.82, 1.18],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = mesh(new THREE.LatheGeometry(profile, 64), gold);
  (cup.material as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide;
  g.add(cup);
  for (const side of [-1, 1]) {
    const handle = mesh(new THREE.TorusGeometry(0.32, 0.07, 16, 32, Math.PI), gold, side * 0.85, 0.6, 0);
    handle.rotation.z = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    g.add(handle);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.6, 24), gold, 0, -0.5, 0));
  g.add(mesh(rbox(1.1, 0.35, 1.1, 0.08), iridescent(NEON.violet), 0, -0.95, 0));
  const star = mesh(new THREE.OctahedronGeometry(0.22), iridescent(NEON.magenta, 0.4), 0, 0.6, 0.86);
  g.add(star);

  let shine = 0;
  return {
    group: g,
    update: (t, dt) => {
      shine = decay(shine, dt, 0.8);
      star.rotation.y = t * 2;
      gold.emissiveIntensity = 0.1 + shine * 0.8;
    },
    onTap: () => {
      shine = 1;
    },
  };
}

const BUILDERS: Record<ModelName, () => BuiltModel> = { controller, tetromino, pong, crown, npc, trophy };

/**
 * Builds a model centred on the origin and scaled so its largest side is
 * `size` units; `height` is its scaled height, for seating it on a pedestal.
 */
export function buildModel(name: ModelName, size = 2.6): BuiltModel & { height: number } {
  const built = BUILDERS[name]();
  const box = new THREE.Box3().setFromObject(built.group);
  const dims = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const inner = new THREE.Group();
  inner.add(built.group);
  built.group.position.sub(center);
  const scale = size / Math.max(dims.x, dims.y, dims.z);
  inner.scale.setScalar(scale);
  return { ...built, group: inner, height: dims.y * scale };
}
