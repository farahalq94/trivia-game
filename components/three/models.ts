import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type ModelName = "controller" | "tetromino" | "crt" | "crown" | "joystick" | "trophy";

export type BuiltModel = {
  group: THREE.Group;
  /** Per-frame animation; t = seconds since start, dt = frame seconds. */
  update?: (t: number, dt: number) => void;
  /** Model-specific reaction to a tap. */
  onTap?: () => void;
};

// ── Materials: real-world finishes ─────────────────────────────────

/** Matte injection-moulded plastic, like a console controller shell. */
const matPlastic = (color: number, roughness = 0.55) =>
  new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45 });

/** Glossy plastic (buttons, ball tops). */
const glossPlastic = (color: number) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 });

/** Soft-touch rubber (thumbstick caps). */
const rubber = (color = 0x1a181d) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0 });

/** Polished or brushed metal. */
const metal = (color: number, roughness = 0.25) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 1 });

const GOLD = 0xd9b057;
const CHROME = 0xd8d8de;

/** Cut gemstone: transmissive, high index of refraction. */
const gem = (color: number) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.04,
    metalness: 0,
    transmission: 0.55,
    thickness: 0.4,
    ior: 1.77,
    clearcoat: 1,
    specularIntensity: 1,
    flatShading: true,
  });

/** Small LED / emissive accent in the Relic neon palette. */
const led = (color: number, intensity = 1.2) =>
  new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}

const rbox = (w: number, h: number, d: number, r = 0.05, seg = 4) =>
  new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));

/** A cylinder whose axis points at the camera (+z). */
function disc(radiusTop: number, radiusBottom: number, height: number, material: THREE.Material, x: number, y: number, z: number, segments = 40) {
  const m = mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material, x, y, z);
  m.rotation.x = Math.PI / 2;
  return m;
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

// ── Game controller ────────────────────────────────────────────────

function controllerShape() {
  // Right half of the silhouette as cubic Béziers, mirrored for the left.
  const start = new THREE.Vector2(0, 0.78);
  const segs: [number, number, number, number, number, number][] = [
    [0.6, 0.8, 1.05, 0.86, 1.32, 0.72],
    [1.56, 0.58, 1.66, 0.12, 1.72, -0.3],
    [1.8, -0.92, 1.7, -1.38, 1.34, -1.42],
    [1.04, -1.46, 0.9, -1.1, 0.74, -0.76],
    [0.6, -0.46, 0.34, -0.42, 0, -0.42],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(start.x, start.y);
  for (const s of segs) shape.bezierCurveTo(...s);
  const starts = [start, ...segs.slice(0, -1).map((s) => new THREE.Vector2(s[4], s[5]))];
  for (let i = segs.length - 1; i >= 0; i--) {
    const [c1x, c1y, c2x, c2y] = segs[i];
    shape.bezierCurveTo(-c2x, c2y, -c1x, c1y, -starts[i].x, starts[i].y);
  }
  return shape;
}

function controller(): BuiltModel {
  const g = new THREE.Group();
  const shellGeo = new THREE.ExtrudeGeometry(controllerShape(), {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.11,
    bevelSegments: 10,
    curveSegments: 64,
  });
  shellGeo.center();
  g.add(mesh(shellGeo, matPlastic(0x15131a, 0.5)));
  const front = 0.36; // front face z after centring

  // Shoulder bumpers
  for (const side of [-1, 1]) {
    const bumper = mesh(rbox(0.72, 0.16, 0.34, 0.07), matPlastic(0x141217, 0.4), side * 1.02, 0.84, 0);
    bumper.rotation.z = side * -0.12;
    g.add(bumper);
  }

  // D-pad (plus shape, slightly raised)
  const dpad = new THREE.Shape();
  const a = 0.09;
  const b = 0.27;
  dpad.moveTo(-a, b);
  [
    [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a],
  ].forEach(([x, y]) => dpad.lineTo(x, y));
  const dpadGeo = new THREE.ExtrudeGeometry(dpad, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
  g.add(mesh(dpadGeo, matPlastic(0x1f1d24, 0.38), -0.98, 0.16, front - 0.02));

  // Face buttons: glossy black caps with a thin coloured ring
  const ringColors = [0x46d9ff, 0xff6a5c, 0xff4fd8, 0xa875ff];
  const offsets = [
    [0, 0.24],
    [0.24, 0],
    [0, -0.24],
    [-0.24, 0],
  ];
  const buttons = offsets.map(([dx, dy], i) => {
    const holder = new THREE.Group();
    holder.position.set(0.98 + dx, 0.16 + dy, front);
    holder.add(disc(0.105, 0.11, 0.09, glossPlastic(0x0e0c12), 0, 0, 0.03));
    const ring = mesh(new THREE.TorusGeometry(0.075, 0.009, 8, 40), led(ringColors[i], 0.6), 0, 0, 0.08);
    holder.add(ring);
    g.add(holder);
    return { holder, ring };
  });

  // Thumbsticks: recessed well, shaft, concave rubber cap with grip ring
  for (const side of [-1, 1]) {
    const x = side * 0.46;
    const y = -0.38;
    g.add(mesh(new THREE.TorusGeometry(0.25, 0.035, 12, 48), matPlastic(0x0f0e12, 0.35), x, y, front - 0.01));
    g.add(disc(0.08, 0.09, 0.14, metal(0x2a2830, 0.5), x, y, front + 0.06));
    g.add(disc(0.2, 0.19, 0.09, rubber(), x, y, front + 0.16));
    g.add(mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 48), rubber(0x121015), x, y, front + 0.2));
  }

  // Touchpad, menu buttons and the light bar
  g.add(mesh(rbox(0.66, 0.34, 0.04, 0.04), glossPlastic(0x16141a), 0, 0.42, front));
  for (const side of [-1, 1]) g.add(mesh(rbox(0.07, 0.15, 0.04, 0.03), glossPlastic(0x0e0c12), side * 0.46, 0.5, front + 0.01));
  const lightBar = mesh(rbox(0.42, 0.035, 0.03, 0.015), led(0xff4fd8, 1.4), 0, 0.68, front + 0.01);
  g.add(lightBar);

  g.rotation.x = -0.16; // leaning back slightly, as on a display stand

  let press = 0;
  let which = 0;
  return {
    group: g,
    update: (t, dt) => {
      press = Math.max(0, press - dt * 3);
      buttons.forEach((btn, i) => {
        const p = i === which ? Math.sin(press * Math.PI) : 0;
        btn.holder.position.z = front - p * 0.04;
        (btn.ring.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + p * 3;
      });
      (lightBar.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.1 + Math.sin(t * 1.6) * 0.3 + press * 2;
    },
    onTap: () => {
      which = (which + 1 + Math.floor(Math.random() * 3)) % 4;
      press = 1;
    },
  };
}

// ── Anodised aluminium T block ─────────────────────────────────────

function tetromino(): BuiltModel {
  const g = new THREE.Group();
  const piece = new THREE.Group();
  const colors = [0xb0559c, 0x7566cc, 0x4682d6, 0xd06a52];
  const cells: [number, number][] = [
    [-1, 0.5],
    [0, 0.5],
    [1, 0.5],
    [0, -0.5],
  ];
  const size = 0.96;
  const cubes = cells.map(([x, y], i) => {
    const cube = mesh(rbox(size, size, size, 0.07, 6), metal(colors[i], 0.3), x, y, 0);
    cube.userData.home = new THREE.Vector3(x, y, 0);
    piece.add(cube);
    return cube;
  });
  g.add(piece);

  let turn = 0; // 1 → 0 while rotating a quarter turn
  let angle = 0;
  let from = 0;
  return {
    group: g,
    update: (_t, dt) => {
      if (turn > 0) {
        turn = Math.max(0, turn - dt * 2.2);
        const p = easeOut(1 - turn);
        const theta = from + (angle - from) * p;
        piece.rotation.z = theta;
        const gap = Math.sin(p * Math.PI) * 0.08;
        cubes.forEach((c) => c.position.copy(c.userData.home).multiplyScalar(1 + gap));
        // Keep the lowest cube resting on the plinth while it turns.
        const lowest = Math.min(...cells.map(([x, y]) => x * Math.sin(theta) + y * Math.cos(theta)));
        piece.position.y = -0.5 - lowest;
      }
    },
    onTap: () => {
      // Rotate like the falling piece does in the game.
      from = piece.rotation.z;
      angle = from - Math.PI / 2;
      turn = 1;
    },
  };
}

// ── Retro CRT television playing Pong ─────────────────────────────

function crt(): BuiltModel {
  const g = new THREE.Group();
  const shell = matPlastic(0x2b2730, 0.62);
  g.add(mesh(rbox(3.0, 2.25, 1.7, 0.16), shell));
  g.add(mesh(rbox(2.1, 1.6, 1.1, 0.2), shell, -0.15, 0.02, -1.1)); // tapered rear
  g.add(mesh(rbox(2.22, 1.72, 0.1, 0.08), matPlastic(0x121015, 0.45), -0.28, 0.02, 0.86)); // bezel

  // Screen: a canvas drawn every frame, on gently bulging glass.
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screenGeo = new THREE.PlaneGeometry(1.96, 1.47, 24, 18);
  const pos = screenGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, 0.09 - (x * x + y * y) * 0.05);
  }
  screenGeo.computeVertexNormals();
  const screenMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 1.25,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  g.add(mesh(screenGeo, screenMat, -0.28, 0.02, 0.86));

  // Control panel: two dials and a power LED
  const knob = metal(0x8c8a92, 0.4);
  g.add(disc(0.15, 0.17, 0.12, knob, 1.18, 0.5, 0.88));
  g.add(disc(0.12, 0.14, 0.12, knob, 1.18, 0.05, 0.88));
  for (let i = 0; i < 5; i++) g.add(mesh(rbox(0.32, 0.03, 0.02, 0.01), matPlastic(0x121015), 1.18, -0.38 - i * 0.08, 0.86));
  g.add(mesh(new THREE.SphereGeometry(0.035, 16, 12), led(0xff6a5c, 2), 1.18, -0.86, 0.86));
  for (const side of [-1, 1]) g.add(mesh(rbox(0.35, 0.1, 0.5, 0.04), matPlastic(0x18161b), side * 1.1, -1.16, 0.3)); // feet

  // Pong game state, in canvas pixels
  const W = canvas.width;
  const H = canvas.height;
  const ball = { x: W / 2, y: H / 2, vx: 150, vy: 95 };
  const paddles = { l: H / 2, r: H / 2 };
  const score = { l: 0, r: 0 };
  let boost = 0;

  const draw = () => {
    ctx.fillStyle = "#04060a";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#d9f6ff";
    ctx.shadowColor = "#7fe0ff";
    ctx.shadowBlur = 8;
    for (let y = 8; y < H; y += 18) ctx.fillRect(W / 2 - 2, y, 4, 10);
    ctx.fillRect(16, paddles.l - 22, 7, 44);
    ctx.fillRect(W - 23, paddles.r - 22, 7, 44);
    ctx.fillRect(ball.x - 4, ball.y - 4, 8, 8);
    ctx.font = "bold 34px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(score.l), W / 2 - 44, 44);
    ctx.fillText(String(score.r), W / 2 + 44, 44);
    ctx.shadowBlur = 0;
    // Scanlines and vignette for the tube look
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.75)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    texture.needsUpdate = true;
  };
  draw();

  return {
    group: g,
    update: (t, dt) => {
      boost = Math.max(0, boost - dt * 0.5);
      const s = dt * (1 + boost * 1.5);
      ball.x += ball.vx * s;
      ball.y += ball.vy * s;
      if (ball.y < 6 || ball.y > H - 6) {
        ball.vy *= -1;
        ball.y = THREE.MathUtils.clamp(ball.y, 6, H - 6);
      }
      // Paddles track the ball imperfectly, so points get scored.
      const miss = Math.sin(t * 0.7) * 26;
      paddles.l += (ball.y + miss - paddles.l) * Math.min(1, dt * 5);
      paddles.r += (ball.y - miss - paddles.r) * Math.min(1, dt * 5);
      for (const side of ["l", "r"] as const) {
        const px = side === "l" ? 23 : W - 23;
        const hit = side === "l" ? ball.x < px && ball.vx < 0 : ball.x > px && ball.vx > 0;
        if (!hit) continue;
        if (Math.abs(ball.y - paddles[side]) < 26) {
          ball.vx *= -1;
          ball.vy += (ball.y - paddles[side]) * 3;
        } else {
          score[side === "l" ? "r" : "l"] = (score[side === "l" ? "r" : "l"] + 1) % 10;
          Object.assign(ball, { x: W / 2, y: H / 2, vx: side === "l" ? 150 : -150, vy: (Math.random() - 0.5) * 200 });
        }
      }
      screenMat.emissiveIntensity = 1.2 + Math.sin(t * 50) * 0.03; // faint tube flicker
      draw();
    },
    onTap: () => {
      boost = 1;
    },
  };
}

// ── Jewelled crown ────────────────────────────────────────────────

function crown(): BuiltModel {
  const g = new THREE.Group();
  const gold = metal(GOLD, 0.2);
  const R = 1;

  const band = mesh(new THREE.CylinderGeometry(R, R * 1.04, 0.62, 96, 1, true), gold);
  (band.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  g.add(band);
  g.add(mesh(new THREE.TorusGeometry(R * 1.045, 0.055, 16, 120), gold, 0, -0.31, 0).rotateX(Math.PI / 2));
  g.add(mesh(new THREE.TorusGeometry(R * 1.0, 0.035, 16, 120), gold, 0, 0.31, 0).rotateX(Math.PI / 2));

  // Velvet cap inside
  const velvet = new THREE.MeshPhysicalMaterial({ color: 0x3a0716, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0x9a2c48), sheenRoughness: 0.5 });
  const cap = mesh(new THREE.SphereGeometry(R * 0.97, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), velvet, 0, 0.05, 0);
  cap.scale.y = 0.55;
  g.add(cap);

  // Points topped with pearls, gems set into the band
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xe8e1d6, roughness: 0.22, clearcoat: 1, iridescence: 0.35, iridescenceIOR: 1.3 });
  const gemColors = [0x9b111e, 0x0f52ba, 0x0b6e4f, 0x9b111e, 0x0f52ba, 0x6a1b9a, 0x9b111e, 0x0f52ba];
  const gems: THREE.Mesh[] = [];
  const N = 8;
  for (let i = 0; i < N; i++) {
    const ang = (i / N) * Math.PI * 2;
    const ox = Math.cos(ang);
    const oz = Math.sin(ang);
    const point = mesh(new THREE.ConeGeometry(0.2, 0.62, 32), gold, ox * R, 0.6, oz * R);
    point.scale.z = 0.35;
    point.rotation.y = Math.PI / 2 - ang;
    g.add(point);
    g.add(mesh(new THREE.SphereGeometry(0.065, 24, 16), pearl, ox * R, 0.93, oz * R));

    const setting = mesh(new THREE.TorusGeometry(0.1, 0.025, 10, 32), gold, ox * (R + 0.02), 0, oz * (R + 0.02));
    setting.rotation.y = Math.PI / 2 - ang;
    g.add(setting);
    const stone = mesh(new THREE.OctahedronGeometry(0.1, 1), gem(gemColors[i]), ox * (R + 0.04), 0, oz * (R + 0.04));
    stone.scale.set(1, 1.25, 0.55);
    stone.rotation.y = Math.PI / 2 - ang;
    gems.push(stone);
    g.add(stone);
  }

  // Monde and cross on top
  g.add(mesh(new THREE.SphereGeometry(0.13, 32, 24), gold, 0, 0.66, 0));
  g.add(mesh(rbox(0.06, 0.3, 0.06, 0.02), gold, 0, 0.92, 0));
  g.add(mesh(rbox(0.2, 0.06, 0.06, 0.02), gold, 0, 0.96, 0));

  g.rotation.x = 0.18;

  let glint = 0;
  return {
    group: g,
    update: (t, dt) => {
      glint = Math.max(0, glint - dt * 0.9);
      gems.forEach((s, i) => {
        const m = s.material as THREE.MeshPhysicalMaterial;
        m.emissive.setHex(gemColors[i]);
        m.emissiveIntensity = glint * Math.max(0, Math.sin(t * 9 - i)) * 1.5;
      });
    },
    onTap: () => {
      glint = 1;
    },
  };
}

// ── Arcade joystick panel ─────────────────────────────────────────

function joystick(): BuiltModel {
  const g = new THREE.Group();
  // Brushed-steel control panel
  g.add(mesh(rbox(3.0, 0.28, 1.7, 0.06), metal(0x3b3842, 0.38)));
  g.add(mesh(rbox(2.9, 0.02, 1.6, 0.01), matPlastic(0x121015, 0.3), 0, 0.15, 0)); // printed top sheet

  // Stick: dust washer, chrome shaft, glossy ball top
  const stick = new THREE.Group();
  stick.position.set(-0.75, 0.16, 0);
  stick.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.015, 48), matPlastic(0x0b0a0d, 0.4), 0, 0.01, 0));
  stick.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 24), metal(CHROME, 0.08), 0, 0.48, 0));
  stick.add(mesh(new THREE.SphereGeometry(0.33, 48, 32), glossPlastic(0xc0185a), 0, 1.0, 0));
  g.add(stick);

  // Two arcade buttons: chrome bezel, concave glossy plunger
  const plungers = [0x46d9ff, 0xff6a5c].map((c, i) => {
    const x = 0.45 + i * 0.68;
    const z = i === 0 ? 0.12 : -0.08;
    g.add(mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.07, 48), metal(CHROME, 0.12), x, 0.18, z));
    const plunger = mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.16, 48), glossPlastic(c), x, 0.25, z);
    const mat = plunger.material as THREE.MeshPhysicalMaterial;
    mat.emissive.setHex(c);
    mat.emissiveIntensity = 0.12;
    g.add(plunger);
    return plunger;
  });

  let action = 0;
  let dir = 1;
  return {
    group: g,
    update: (_t, dt) => {
      action = Math.max(0, action - dt * 1.8);
      const p = Math.sin(action * Math.PI);
      stick.rotation.z = -dir * p * 0.35;
      stick.rotation.x = p * 0.15;
      plungers.forEach((pl, i) => {
        const down = i === (dir > 0 ? 0 : 1) ? p : 0;
        pl.position.y = 0.25 - down * 0.06;
        (pl.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.12 + down * 1.6;
      });
    },
    onTap: () => {
      dir = -dir;
      action = 1;
    },
  };
}

// ── Trophy ────────────────────────────────────────────────────────

function trophy(): BuiltModel {
  const g = new THREE.Group();
  const gold = metal(GOLD, 0.16);

  const profile = [
    [0.0, 0.0],
    [0.22, 0.02],
    [0.5, 0.18],
    [0.74, 0.52],
    [0.86, 0.95],
    [0.9, 1.3],
    [0.94, 1.36],
    [0.86, 1.36],
    [0.8, 1.0],
    [0.0, 0.9],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = mesh(new THREE.LatheGeometry(profile, 96), gold, 0, 0.75, 0);
  (cup.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  g.add(cup);

  for (const side of [-1, 1]) {
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(side * 0.82, 1.95, 0),
      new THREE.Vector3(side * 1.45, 2.05, 0),
      new THREE.Vector3(side * 1.4, 1.2, 0),
      new THREE.Vector3(side * 0.6, 1.0, 0),
    );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.055, 16), gold));
  }

  const stem = new THREE.LatheGeometry(
    [
      [0.34, 0.0],
      [0.12, 0.12],
      [0.09, 0.35],
      [0.17, 0.45],
      [0.09, 0.55],
      [0.1, 0.75],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    64,
  );
  g.add(mesh(stem, gold, 0, 0.0, 0));

  // Black lacquer plinth with an engraved plate
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x0d0c10, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
  g.add(mesh(rbox(1.25, 0.32, 1.25, 0.04), lacquer, 0, -0.17, 0));
  g.add(mesh(rbox(1.5, 0.22, 1.5, 0.04), lacquer, 0, -0.44, 0));
  g.add(mesh(rbox(0.7, 0.16, 0.02, 0.01), metal(GOLD, 0.35), 0, -0.17, 0.63));

  let shine = 0;
  return {
    group: g,
    update: (_t, dt) => {
      shine = Math.max(0, shine - dt * 0.8);
      (gold as THREE.MeshStandardMaterial).roughness = 0.16 - shine * 0.1;
      (gold as THREE.MeshStandardMaterial).emissive.setHex(GOLD);
      (gold as THREE.MeshStandardMaterial).emissiveIntensity = shine * 0.25;
    },
    onTap: () => {
      shine = 1;
    },
  };
}

const BUILDERS: Record<ModelName, () => BuiltModel> = { controller, tetromino, crt, crown, joystick, trophy };

/**
 * Builds a model, scales it so its largest side is `size` units, centres
 * it on x/z and stands its base on y = 0. Every mesh casts and receives
 * shadows.
 */
export function buildModel(name: ModelName, size = 2.7): BuiltModel & { height: number } {
  const built = BUILDERS[name]();
  built.group.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const box = new THREE.Box3().setFromObject(built.group);
  const dims = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = size / Math.max(dims.x, dims.y, dims.z);
  const inner = new THREE.Group();
  inner.add(built.group);
  built.group.position.set(-center.x, -box.min.y, -center.z);
  inner.scale.setScalar(scale);
  return { ...built, group: inner, height: dims.y * scale };
}
