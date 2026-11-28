"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, useTexture } from "@react-three/drei";
import * as THREE from "three";
import {
  FLIGHT_COLS,
  FLIGHT_FRAME_H,
  FLIGHT_FRAME_W,
  FLIGHT_FRAMES,
  FLIGHT_ROWS,
  FLIGHT_SHEET,
  PEGASUS_SOURCE,
  PEGASUS_SOURCE_H,
  PEGASUS_SOURCE_W,
} from "../../lib/pegasusFrames";
import flight from "../../lib/pegasusFlight";
import "./PegasusFigure.css";

const SEGMENTS = 56;

// 16 frames at 12fps is a 1.33s stroke. Slow enough to read as a calm glide
// rather than a twitch, and in keeping with the idle rotations further down.
const FLIGHT_FPS = 12;

// World height of the figure. The width follows the generated frame aspect so
// the sprite is never stretched when the wings extend on the downstroke.
const PLANE_HEIGHT = 1.62;
const PLANE_WIDTH = PLANE_HEIGHT * (FLIGHT_FRAME_W / FLIGHT_FRAME_H);

// Motes drifting through the same volume as the figure. They are the cheapest
// honest depth cue available: near ones travel across the frame quickly and
// pass in front of the sprite, far ones crawl and sit behind it.
const DUST_COUNT = 160;
const DUST_Z_NEAR = 2.4;
const DUST_Z_FAR = -3.6;
const DUST_Z_SPAN = DUST_Z_NEAR - DUST_Z_FAR;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const hasFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

function Figure() {
  const mesh = useRef(null);
  const texture = useTexture(FLIGHT_SHEET);
  const base = useMemo(() => Float32Array.from({ length: (SEGMENTS + 1) * (SEGMENTS + 1) * 3 }), []);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    // Exactly one cell of the grid is shown at a time. ClampToEdge, three's
    // default, is what makes this safe: a non-power-of-two sheet cannot repeat.
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1 / FLIGHT_COLS, 1 / FLIGHT_ROWS);
    texture.offset.set(0, 1 - 1 / FLIGHT_ROWS);
    texture.needsUpdate = true;
  }, [texture]);

  useFrame((state) => {
    const element = mesh.current;
    if (!element) return;

    const time = state.clock.elapsedTime;
    const still = prefersReducedMotion();
    const fine = hasFinePointer();

    // Step the sprite through the flight cycle. Reduced motion holds the neutral
    // first frame, and the motion below is disabled too, so the figure is fully
    // still rather than silently animating.
    if (!still) {
      const frame = Math.floor(time * FLIGHT_FPS) % FLIGHT_FRAMES;
      const col = frame % FLIGHT_COLS;
      const row = Math.floor(frame / FLIGHT_COLS);
      // Offset only: this is a texture matrix uniform, so advancing a frame
      // costs no upload and no extra draw call.
      texture.offset.set(col / FLIGHT_COLS, 1 - (row + 1) / FLIGHT_ROWS);
    }

    // ---------------------------------------------------------------------
    // 3D flight path
    // A slow elliptical loop in world space: x and y carry the figure across
    // the frame while z swings it towards and away from the camera. Because
    // the plane really moves in depth, it grows, shrinks and foreshortens
    // against the backdrop instead of sliding around like a flat card.
    // ---------------------------------------------------------------------
    const t = time;
    const loopX = still ? 0 : Math.sin(t * 0.32) * 0.62;
    const loopY = still ? 0 : Math.sin(t * 0.26 + 1.1) * 0.26 + Math.sin(t * 0.63) * 0.05;
    const loopZ = still ? 0 : Math.cos(t * 0.32) * 0.9;

    // The derivatives of the path give the pose: the figure leans a few degrees
    // into the turn and pitches with the climb. The logo is a front-facing
    // mark, so the lean stays small — a stronger bank reads as a tilted card.
    const bank = still ? 0 : -Math.cos(t * 0.32) * 0.09;
    const yaw = still ? 0 : Math.sin(t * 0.32 + 0.75) * 0.14;
    const pitch = still ? 0 : Math.cos(t * 0.26 + 1.1) * 0.05;
    const pointerYaw = fine ? state.pointer.x * 0.07 : 0;
    const pointerPitch = fine ? -state.pointer.y * 0.04 : 0;

    // Scrolling tightens the same flight into a dive. These are world-space
    // translations on top of the page timeline's push-in, so the wings
    // foreshorten as they pass the camera rather than simply growing.
    const dive = flight.progress;
    const dive2 = dive * dive;

    // A travelling wave through the mesh so the silhouette breathes and never
    // sits perfectly flat. The amplitude rises with the dive, as if the air
    // were rushing past faster.
    if (!still) {
      const position = element.geometry.attributes.position;
      const array = position.array;
      const wind = 1 + dive * 1.6;

      for (let i = 0; i < array.length; i += 3) {
        const x = base[i];
        const y = base[i + 1];
        const wave =
          Math.sin(x * 1.7 + time * 0.9) * 0.05 + Math.cos(y * 2.1 - time * 0.7) * 0.04;
        array[i + 2] = base[i + 2] + wave * wind * (1 - Math.abs(y) * 0.35);
      }

      position.needsUpdate = true;
      // The material is unlit, so the normals are never sampled. Skipping the
      // recompute saves a full pass over the geometry every frame.
    }

    // Every transform below is assigned absolutely rather than incremented, so
    // none of them can drift while the pointer rests on the page.
    element.position.x = loopX * (1 - dive2 * 0.5) + dive2 * 0.12;
    element.position.y = loopY * (1 - dive2 * 0.5) + dive2 * 0.2;
    element.position.z = loopZ * (1 - dive2) + dive2 * 1.15;

    element.rotation.y = yaw * (1 - dive2 * 0.55) + pointerYaw + dive2 * 0.06;
    element.rotation.x = pitch * (1 - dive2 * 0.4) + pointerPitch - dive2 * 0.05;
    element.rotation.z =
      bank * (1 - dive2 * 0.3) + dive2 * 0.04 + (still ? 0 : Math.cos(time * 0.27) * 0.01);

    // No scale animation: the depth translation already changes the projected
    // size, and holding the world scale keeps the silhouette in proportion.
  });

  return (
    <mesh
      ref={(node) => {
        mesh.current = node;
        if (node && !node.userData.initialised) {
          node.geometry.attributes.position.array.forEach((value, i) => {
            base[i] = value;
          });
          node.userData.initialised = true;
        }
      }}
    >
      <planeGeometry args={[PLANE_WIDTH, PLANE_HEIGHT, SEGMENTS, SEGMENTS]} />
      <meshBasicMaterial
        map={texture}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

function Dust() {
  const points = useRef(null);
  const material = useRef(null);

  const { geometry, speeds } = useMemo(() => {
    const positions = new Float32Array(DUST_COUNT * 3);
    const drift = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i += 1) {
      // Spread wider than the frame: the near motes are the ones that sweep
      // across it, so they need room to enter and leave.
      positions[i * 3] = (Math.random() - 0.5) * 4.4;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3.2;
      positions[i * 3 + 2] = DUST_Z_FAR + Math.random() * DUST_Z_SPAN;
      drift[i] = 0.09 + Math.random() * 0.42;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geometry, speeds: drift };
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    const node = points.current;
    if (!node) return;

    if (material.current) {
      material.current.opacity = 0.42 * (1 - flight.progress * 0.85);
    }
    if (prefersReducedMotion()) return;

    // Nearer motes are pushed faster by the same scroll, which is what makes
    // the dive feel like it has volume rather than a single plane.
    const positions = geometry.attributes.position.array;
    const step = Math.min(delta, 0.05) * (1 + flight.progress * 8);

    for (let i = 0; i < DUST_COUNT; i += 1) {
      positions[i * 3 + 2] += speeds[i] * step;
      if (positions[i * 3 + 2] > DUST_Z_NEAR) positions[i * 3 + 2] -= DUST_Z_SPAN;
    }

    geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        ref={material}
        color="#a9b6ff"
        size={0.018}
        sizeAttenuation
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}

function Rig() {
  const { viewport, size } = useThree();

  // The figure is fitted by height and only allowed to use as much width as the
  // art column actually offers.
  const scale = useMemo(() => {
    const narrow = size.width < 768;

    const heightBudget = viewport.height * (narrow ? 0.76 : 0.82);
    const widthBudget = viewport.width * (narrow ? 1.35 : 0.78);

    return Math.min(heightBudget / PLANE_HEIGHT, widthBudget / PLANE_WIDTH);
  }, [size.width, viewport.width, viewport.height]);

  return (
    <>
      <Dust />
      <group scale={scale} position={[0, 0.05, 0]}>
        <Figure />
      </group>
    </>
  );
}

const supportsWebGL = () => {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
};

function FrameSentinel({ onReady }) {
  // Fires once. Calling onReady on every frame would re-render the tree
  // forever.
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    onReady?.();
  });
  return null;
}

export default function PegasusFigure() {
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(null);

  useEffect(() => {
    setWebgl(supportsWebGL());
  }, []);

  const markReady = useCallback(() => setReady(true), []);

  return (
    <div className="pegasus-figure" data-ready={ready ? "true" : "false"} aria-hidden="true">
      {/* Static stand-in: covers slow texture loads and every device without WebGL. */}
      <img
        className="pegasus-figure__fallback"
        src={PEGASUS_SOURCE}
        alt=""
        width={PEGASUS_SOURCE_W}
        height={PEGASUS_SOURCE_H}
        aria-hidden="true"
      />

      {webgl && (
        <Canvas
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          camera={{ fov: 34, near: 0.1, far: 60, position: [0, 0, 4.4] }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.15;
          }}
        >
          {/* The sentinel lives inside the boundary on purpose: it reports ready
              only once the sprite sheet has loaded and a frame has actually been
              drawn, so the static stand-in is never swapped out for a blank
              canvas. */}
          <Suspense fallback={null}>
            <FrameSentinel onReady={markReady} />
            <Rig />
          </Suspense>
          <AdaptiveDpr pixelated />
        </Canvas>
      )}
    </div>
  );
}
