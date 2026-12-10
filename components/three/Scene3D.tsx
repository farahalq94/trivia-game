"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildModel, type ModelName } from "./models";

export type Scene3DProps = {
  model: ModelName;
  /** Accessible description, e.g. "3D game controller". */
  label: string;
};

const PLINTH_TOP = -1.25;

/**
 * One realistic 3D object on a black display plinth, lit like a product
 * shot. It turns slowly; drag (or arrow keys) to spin it, tap (or Enter /
 * Space) to make it do its thing.
 */
export default function Scene3D({ model, label }: Scene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.style.display = "block";

    const scene = new THREE.Scene();
    // Studio reflections: a soft room, kept low so the scene stays moody.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.03).texture;
    scene.environment = envMap;
    scene.environmentIntensity = 0.5;

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

    // ── Lights: warm key with soft shadows, cool fill, neon rims ──────
    const key = new THREE.DirectionalLight(0xfff1e0, 3.2);
    key.position.set(-5, 4, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -3;
    key.shadow.camera.right = 3;
    key.shadow.camera.top = 3;
    key.shadow.camera.bottom = -3;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    key.shadow.radius = 6;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    const fill = new THREE.HemisphereLight(0xb7a2e0, 0x0b0612, 0.45);
    const rimMagenta = new THREE.SpotLight(0xff4fd8, 90, 20, Math.PI / 5, 0.6, 1.5);
    rimMagenta.position.set(-4, 3, -3.5);
    const rimBlue = new THREE.SpotLight(0x4d7dff, 90, 20, Math.PI / 5, 0.6, 1.5);
    rimBlue.position.set(4, 2.5, -3.5);
    scene.add(key, fill, rimMagenta, rimBlue);

    // ── Display plinth: black lacquer with a thin underglow ───────────
    const plinth = new THREE.Group();
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x08070b, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, 0.22, 96), lacquer);
    base.position.y = PLINTH_TOP - 0.11;
    base.receiveShadow = true;
    plinth.add(base);
    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.79, 0.012, 8, 128),
      new THREE.MeshBasicMaterial({ color: 0xa875ff, transparent: true, opacity: 0.55 }),
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = PLINTH_TOP - 0.22;
    plinth.add(glowRing);
    scene.add(plinth);
    rimMagenta.target = base;
    rimBlue.target = base;

    // ── The object ────────────────────────────────────────────────────
    const built = buildModel(model);
    const turntable = new THREE.Group();
    turntable.position.y = PLINTH_TOP;
    turntable.add(built.group);
    scene.add(turntable);
    key.target = turntable;

    const lookY = PLINTH_TOP + built.height * 0.45;
    const frame = (aspect: number) => {
      const narrow = aspect < 0.9 ? 1 / Math.max(aspect, 0.55) * 0.9 : 1;
      const dist = 9.4 * narrow;
      camera.position.set(0, lookY + dist * 0.2, dist);
      camera.lookAt(0, lookY, 0);
    };

    // ── Interaction ───────────────────────────────────────────────────
    let rotY = -0.45;
    let velY = 0;
    let tiltY = 0;
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let hovered = false;

    canvas.style.touchAction = "pan-y";
    canvas.style.cursor = "grab";

    const tap = () => built.onTap?.();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - lastX;
        moved += Math.abs(dx);
        rotY += dx * 0.01;
        velY = dx * 0.01;
        lastX = e.clientX;
      } else {
        const rect = canvas.getBoundingClientRect();
        tiltY = ((e.clientX - rect.left) / rect.width - 0.5) * 0.25;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (moved < 6) tap();
    };
    const onCancel = () => {
      dragging = false;
      canvas.style.cursor = "grab";
    };
    const onEnter = () => (hovered = true);
    const onLeave = () => {
      hovered = false;
      tiltY = 0;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") velY = -0.1;
      else if (e.key === "ArrowRight") velY = 0.1;
      else if (e.key === "Enter" || e.key === " ") tap();
      else return;
      e.preventDefault();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    canvas.addEventListener("pointerenter", onEnter);
    canvas.addEventListener("pointerleave", onLeave);
    host.addEventListener("keydown", onKey);

    // ── Size & visibility ─────────────────────────────────────────────
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      camera.aspect = w / h;
      frame(w / h);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let visible = true;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(host);

    // ── Loop ──────────────────────────────────────────────────────────
    const timer = new THREE.Timer();
    timer.connect(document); // pauses time while the tab is hidden
    let raf = 0;
    let shownTilt = 0;
    let ringGlow = 0.55;
    const loop = (now?: number) => {
      raf = requestAnimationFrame(loop);
      timer.update(now);
      const dt = Math.min(timer.getDelta(), 0.05);
      const t = timer.getElapsed();
      if (!visible || document.hidden) return;

      if (!dragging) {
        rotY += velY;
        velY *= Math.pow(0.05, dt);
        // A slow museum turntable.
        if (!reduceMotion && Math.abs(velY) < 0.003) rotY += dt * 0.22;
      }
      shownTilt += (tiltY - shownTilt) * Math.min(1, dt * 4);
      turntable.rotation.y = rotY + shownTilt;

      ringGlow += ((hovered || dragging ? 1 : 0.55) - ringGlow) * Math.min(1, dt * 6);
      (glowRing.material as THREE.MeshBasicMaterial).opacity = ringGlow;

      built.update?.(t, dt);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      timer.dispose();
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("pointerenter", onEnter);
      canvas.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("keydown", onKey);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            (m as THREE.MeshStandardMaterial).map?.dispose();
            (m as THREE.MeshStandardMaterial).emissiveMap?.dispose();
            m.dispose();
          });
        }
      });
      envMap.dispose();
      pmrem.dispose();
      room.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [model]);

  return (
    <div
      ref={hostRef}
      className="art3d__canvas"
      role="img"
      aria-label={`${label}. Drag or use arrow keys to turn it, press Enter to use it.`}
      tabIndex={0}
    />
  );
}
