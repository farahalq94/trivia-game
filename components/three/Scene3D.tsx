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

/**
 * One interactive 3D model on a glass pedestal.
 * Drag (or arrow keys) to spin it; tap (or Enter / Space) to make it react.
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
    renderer.toneMappingExposure = 1.1;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.04).texture;
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.9, 8.2);
    camera.lookAt(0, -0.35, 0);

    // Neon rim lights from the Relic palette.
    const magenta = new THREE.PointLight(0xff4fd8, 40, 20);
    magenta.position.set(-3.5, 2.5, 3);
    const blue = new THREE.PointLight(0x4d7dff, 40, 20);
    blue.position.set(3.5, -0.5, 3);
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(-2, 4, 5);
    scene.add(new THREE.AmbientLight(0xb7a2e0, 0.4), magenta, blue, key);

    // Glass pedestal with a violet glow ring.
    const pedestal = new THREE.Group();
    pedestal.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.6, 0.28, 64),
        new THREE.MeshPhysicalMaterial({
          color: 0x140b22,
          metalness: 0.6,
          roughness: 0.3,
          clearcoat: 0.4,
          emissive: 0x2b1c48,
          emissiveIntensity: 0.5,
          envMapIntensity: 0.12,
        }),
      ),
    );
    // Dark glass top with a soft violet glow where the model's light falls.
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 256;
    const ctx = glowCanvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "#5a3f8f");
    grad.addColorStop(0.55, "#2b1c48");
    grad.addColorStop(1, "#140b22");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    glowTexture.colorSpace = THREE.SRGBColorSpace;
    const top = new THREE.Mesh(new THREE.CircleGeometry(1.45, 64), new THREE.MeshBasicMaterial({ map: glowTexture }));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.142;
    pedestal.add(top);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.47, 0.025, 12, 96),
      new THREE.MeshBasicMaterial({ color: 0xa875ff }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14;
    pedestal.add(ring);
    const PEDESTAL_TOP = -1.45;
    pedestal.position.y = PEDESTAL_TOP - 0.14;
    scene.add(pedestal);

    const built = buildModel(model);
    // Seat the model just above the pedestal, whatever its height.
    const baseY = PEDESTAL_TOP + 0.3 + built.height / 2;
    const spinner = new THREE.Group(); // user rotation
    const floater = new THREE.Group(); // bob + hop
    spinner.add(built.group);
    floater.add(spinner);
    scene.add(floater);

    // ── Interaction state ──────────────────────────────────────────
    let rotY = -0.5;
    let rotX = 0;
    let velY = 0;
    let tiltX = 0;
    let tiltY = 0;
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    let hovered = false;
    let hop = 0; // 1 → 0 after a tap
    let scale = 1;

    const canvas = renderer.domElement;
    canvas.style.touchAction = "pan-y";
    canvas.style.cursor = "grab";

    const tap = () => {
      hop = 1;
      built.onTap?.();
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        moved += Math.abs(dx) + Math.abs(dy);
        rotY += dx * 0.012;
        rotX = THREE.MathUtils.clamp(rotX + dy * 0.008, -0.7, 0.7);
        velY = dx * 0.012;
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        tiltY = ((e.clientX - rect.left) / rect.width - 0.5) * 0.5;
        tiltX = ((e.clientY - rect.top) / rect.height - 0.5) * 0.3;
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
      tiltX = 0;
      tiltY = 0;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") velY = -0.12;
      else if (e.key === "ArrowRight") velY = 0.12;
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

    // ── Size & visibility ──────────────────────────────────────────
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      camera.aspect = w / h;
      // Keep the whole model in view in narrow boxes.
      camera.position.z = w / h < 0.9 ? 8.2 / Math.max(w / h, 0.55) * 0.9 : 8.2;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let visible = true;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(host);

    // ── Loop ───────────────────────────────────────────────────────
    const timer = new THREE.Timer();
    timer.connect(document); // pauses time while the tab is hidden
    let raf = 0;
    const loop = (now?: number) => {
      raf = requestAnimationFrame(loop);
      timer.update(now);
      const dt = Math.min(timer.getDelta(), 0.05);
      const t = timer.getElapsed();
      if (!visible || document.hidden) return;

      if (!dragging) {
        rotY += velY;
        velY *= Math.pow(0.04, dt);
        if (!reduceMotion && Math.abs(velY) < 0.004) rotY += dt * 0.45;
        rotX += (0 - rotX) * Math.min(1, dt * 2);
      }

      hop = Math.max(0, hop - dt * 1.6);
      const hopY = reduceMotion ? 0 : Math.sin(hop * Math.PI) * 0.7;
      const hopSpin = reduceMotion ? 0 : (1 - hop) * Math.PI * 2 * (hop > 0 ? 1 : 0);

      spinner.rotation.set(rotX + tiltX, rotY + tiltY + hopSpin, 0);
      floater.position.y = baseY + (reduceMotion ? 0 : Math.sin(t * 1.4) * 0.08) + hopY;

      scale += ((hovered ? 1.06 : 1) - scale) * Math.min(1, dt * 8);
      floater.scale.setScalar(scale);
      (ring.material as THREE.MeshBasicMaterial).color.setHex(hovered || dragging ? 0xff4fd8 : 0xa875ff);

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
          mats.forEach((m) => m.dispose());
        }
      });
      glowTexture.dispose();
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
      aria-label={`${label}. Drag or use arrow keys to spin it, press Enter to make it move.`}
      tabIndex={0}
    />
  );
}
