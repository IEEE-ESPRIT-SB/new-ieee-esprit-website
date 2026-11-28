"use client";

import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useProgress, useTexture } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import "./PegasusIntro.css";

/**
 * First-visit intro using the same Pegasus mark as the site overlay
 * (`/images/pegasus-logo.webp`). Rendered as a textured plane with a
 * vertex-shader wing deformation.
 */

const PEGASUS_URL = "/images/pegasus-logo.webp";
const PEGASUS_ASPECT = 424 / 386;
const SESSION_KEY = "ieee-esprit:pegasus-intro-seen";

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function shouldPlayIntro(force) {
  if (force) return true;
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (!hasWebGL()) return false;
  try {
    return !window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return true;
  }
}

function markIntroSeen() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* private mode / storage blocked — intro can play again next load */
  }
}

/* -------------------------------------------------------------------------- */
/*  Shaders — same flap language as the site overlay                          */
/* -------------------------------------------------------------------------- */

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uSize;
  uniform float uPhase;
  uniform float uFlap;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;

    float nx = (p.x / max(uSize.x, 0.0001)) * 2.0;
    float ax = abs(nx);

    float wing = smoothstep(0.05, 0.98, ax);
    float body = 1.0 - smoothstep(0.0, 0.34, ax);

    float s = sin(uPhase);
    float c = cos(uPhase);

    float bend = pow(wing, 1.55);
    float lift = s * uFlap * 0.17 * bend;
    float curl = c * uFlap * 0.10 * pow(wing, 2.2) * sign(nx);
    float squeeze = s * uFlap * 0.045 * pow(wing, 1.85);

    p.y += lift + s * uFlap * 0.010 * body;
    p.z += curl;
    p.x -= sign(nx) * squeeze * uSize.x * 0.5;
    p.z += sin(uPhase * 0.5 + uv.y * 6.28318) * 0.008 * body;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uGlow;
  uniform float uGlowStrength;
  varying vec2 vUv;

  void main() {
    vec4 texel = texture2D(uMap, vUv);
    if (texel.a < 0.015) discard;

    vec3 outColor = linearToOutputTexel(vec4(texel.rgb, 1.0)).rgb;
    // A soft additive glow for the hero opening moment.
    outColor += uGlow * uGlowStrength * texel.a;
    float alpha = texel.a * uOpacity;
    gl_FragColor = vec4(outColor * alpha, alpha);
  }
`;

/* -------------------------------------------------------------------------- */
/*  Pegasus plane                                                             */
/* -------------------------------------------------------------------------- */

function PegasusPlane({ flightRef, flapRef, glowRef, opacityRef }) {
  const mesh = useRef(null);
  const material = useRef(null);
  const texture = useTexture(PEGASUS_URL);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  }, [texture]);

  const uniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uSize: { value: new THREE.Vector2(2.2, 2.2 / PEGASUS_ASPECT) },
      uPhase: { value: 0 },
      uFlap: { value: 0.8 },
      uOpacity: { value: 1 },
      uGlow: { value: new THREE.Color("#cbb5ff") },
      uGlowStrength: { value: 0 },
    }),
    [texture]
  );

  useFrame((state, delta) => {
    if (!mesh.current || !material.current) return;
    const t = state.clock.elapsedTime;
    const f = flightRef.current;
    const flap = flapRef.current;
    const glow = glowRef.current;
    const opacity = opacityRef.current;

    material.current.uniforms.uPhase.value += (0.9 + flap * 1.0) * delta * Math.PI * 2;
    material.current.uniforms.uFlap.value = 0.7 + flap * 0.85;
    material.current.uniforms.uGlowStrength.value = glow;
    material.current.uniforms.uOpacity.value = opacity;

    mesh.current.position.set(f.x, f.y + Math.sin(t * 1.1) * 0.035, f.z);
    mesh.current.rotation.set(f.rx, f.ry, f.rz + Math.sin(t * 1.0) * 0.012);
    mesh.current.scale.setScalar(f.scale);
  });

  const w = 2.2;
  const h = w / PEGASUS_ASPECT;

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[w, h, 40, 28]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/*  Particles & light burst                                                   */
/* -------------------------------------------------------------------------- */

function SparkField({ burstRef }) {
  const count = 160;
  const points = useRef(null);
  const data = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
      speeds[i] = 0.12 + Math.random() * 0.4;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, phases };
  }, []);

  useFrame((state, dt) => {
    if (!points.current) return;
    const pos = points.current.geometry.attributes.position.array;
    const burst = burstRef.current;
    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      pos[i3 + 1] += data.speeds[i] * dt * (0.35 + burst * 2.6);
      pos[i3] += Math.sin(state.clock.elapsedTime * 0.35 + data.phases[i]) * dt * 0.12;
      if (pos[i3 + 1] > 3.5) {
        pos[i3 + 1] = -3.2 - Math.random() * 1.5;
        pos[i3] = (Math.random() - 0.5) * 10;
        pos[i3 + 2] = (Math.random() - 0.5) * 5;
      }
    }
    points.current.geometry.attributes.position.needsUpdate = true;
    points.current.material.opacity = 0.22 + burst * 0.6;
    points.current.material.size = 0.03 + burst * 0.05;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#d9c6ff"
        size={0.035}
        transparent
        opacity={0.28}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

function BurstLight({ burstRef }) {
  const light = useRef(null);
  useFrame(() => {
    if (!light.current) return;
    const b = burstRef.current;
    light.current.intensity = 6 + b * 28;
    light.current.distance = 14 + b * 8;
  });
  return <pointLight ref={light} position={[0, 0.6, 3]} intensity={6} distance={14} color="#d8c2ff" />;
}

/* -------------------------------------------------------------------------- */
/*  Camera director                                                           */
/* -------------------------------------------------------------------------- */

function CameraDirector({
  flightRef,
  flapRef,
  burstRef,
  glowRef,
  opacityRef,
  titleWrapRef,
  titleGlowRef,
  sceneRef,
  onReveal,
  onReady,
  onComplete,
  reduced,
}) {
  const { camera } = useThree();
  const done = useRef(false);

  useEffect(() => {
    camera.position.set(0.2, 0.3, 10.5);
    camera.lookAt(0, 0, 0);

    if (reduced) {
      flightRef.current.x = 0;
      flightRef.current.y = 0.15;
      flightRef.current.z = 0;
      flightRef.current.ry = 0;
      flightRef.current.rx = 0;
      flightRef.current.rz = 0;
      flightRef.current.scale = 1;
      flapRef.current = 0.3;
      glowRef.current = 0.05;
      camera.position.set(0, 0.5, 6.0);
      camera.lookAt(0, 0.2, 0);
      if (titleWrapRef.current) {
        gsap.set(titleWrapRef.current, { opacity: 1, scale: 1 });
      }
      const t = window.setTimeout(() => {
        if (done.current) return;
        done.current = true;
        onComplete();
      }, 1400);
      return () => window.clearTimeout(t);
    }

    const tl = gsap.timeline({
      defaults: { ease: "power2.out" },
      onComplete: () => {
        if (done.current) return;
        done.current = true;
        onComplete();
      },
    });

    const cam = camera.position;
    const look = { x: -3.2, y: 0.0, z: -2.5 };

    flightRef.current.x = -9;
    flightRef.current.y = -0.4;
    flightRef.current.z = -6;
    flightRef.current.ry = 0.24;
    flightRef.current.rx = 0.05;
    flightRef.current.rz = -0.1;
    flightRef.current.scale = 0.82;
    flapRef.current = 0.65;
    burstRef.current = 0;
    glowRef.current = 0;
    opacityRef.current = 1;

    if (titleWrapRef.current) gsap.set(titleWrapRef.current, { opacity: 0, scale: 0.96, y: 18 });
    if (titleGlowRef.current) gsap.set(titleGlowRef.current, { opacity: 0, xPercent: -40 });
    if (sceneRef.current) gsap.set(sceneRef.current, { opacity: 1 });

    // 1. Pegasus enters flying from distance left — natural flight.
    tl.to(flightRef.current, { x: -3.2, y: 0.05, z: -2.2, ry: 0.16, rz: -0.04, duration: 3.0, ease: "power1.out" }, 0)
      .to(flapRef, { current: 0.75, duration: 3.0, ease: "sine.inOut" }, 0)
      .to(cam, { x: -1.6, y: 0.55, z: 9.0, duration: 3.0, ease: "power1.inOut" }, 0)
      .to(look, { x: -2.6, y: 0.15, z: -1.8, duration: 3.0, ease: "power1.inOut" }, 0)

      // 2. Graceful approach toward center.
      .to(flightRef.current, { x: -0.6, y: 0.2, z: -0.4, ry: 0.07, rx: 0.01, rz: -0.01, duration: 2.6, ease: "power2.inOut" }, 2.8)
      .to(flapRef, { current: 0.65, duration: 2.6, ease: "sine.inOut" }, 2.8)
      .to(cam, { x: 0.4, y: 0.85, z: 6.8, duration: 2.6, ease: "power2.inOut" }, 2.8)
      .to(look, { x: -0.3, y: 0.3, z: 0, duration: 2.6, ease: "power2.inOut" }, 2.8)

      // 3. Slow down and settle into center pose.
      .to(flightRef.current, { x: 0, y: 0.12, z: 0, ry: 0, rx: 0, rz: 0, duration: 1.8, ease: "power3.out" }, 5.2)
      .to(flapRef, { current: 0.55, duration: 1.6, ease: "power2.out" }, 5.2)
      .to(cam, { x: 0, y: 0.75, z: 6.0, duration: 1.8, ease: "power2.out" }, 5.2)
      .to(look, { x: 0, y: 0.3, z: 0, duration: 1.8, ease: "power2.out" }, 5.2)

      // 4. Wings-open pose.
      .to(flapRef, { current: 1.6, duration: 0.7, ease: "power2.out" }, 6.8)
      .to(flapRef, { current: 0.75, duration: 2.6, ease: "sine.inOut" }, 7.5)
      .to(burstRef, { current: 1, duration: 0.45, ease: "power2.out" }, 7.0)
      .to(burstRef, { current: 0, duration: 2.2, ease: "power2.out" }, 7.45)
      .to(glowRef, { current: 0.4, duration: 0.45, ease: "power2.out" }, 7.0)
      .to(glowRef, { current: 0.08, duration: 2.4, ease: "power2.out" }, 7.45)
      .to(flightRef.current, { y: 0.24, scale: 1.08, duration: 2.0, ease: "power2.out" }, 6.8)
      .to(cam, { x: 0, y: 0.95, z: 5.4, duration: 2.0, ease: "power2.inOut" }, 6.8)
      .to(look, { x: 0, y: 0.42, z: 0, duration: 2.0, ease: "power2.inOut" }, 6.8)

      // 5. Hold pose.
      .to(flightRef.current, { y: 0.2, duration: 1.8, ease: "sine.inOut" }, 8.8)
      .to(cam, { x: 0, y: 0.9, z: 5.6, duration: 1.8, ease: "sine.inOut" }, 8.8);

    // 6. Title reveal — "IEEE ESPRIT Student Branch" appears centered.
    if (titleWrapRef.current) {
      tl.to(titleWrapRef.current, { opacity: 1, scale: 1, y: 0, duration: 1.2, ease: "power3.out" }, 9.6);
    }
    if (titleGlowRef.current) {
      tl.to(titleGlowRef.current, { opacity: 0.9, xPercent: 180, duration: 1.4, ease: "power2.inOut" }, 9.8)
        .to(titleGlowRef.current, { opacity: 0, duration: 0.4, ease: "power2.out" }, 11.0);
    }

    // 7. Hold Pegasus + title together briefly.
    tl.to(flightRef.current, { y: 0.18, duration: 1.4, ease: "sine.inOut" }, 10.6)
      .to(flapRef, { current: 0.6, duration: 1.4, ease: "sine.inOut" }, 10.6);

    // 8. Transition out: fade Pegasus and scene, keep title briefly, then reveal homepage.
    tl.to(opacityRef, { current: 0, duration: 1.2, ease: "power2.inOut" }, 11.8)
      .to(glowRef, { current: 0, duration: 1.0, ease: "power2.inOut" }, 11.8)
      .to(cam, { z: 6.2, y: 0.85, duration: 1.4, ease: "power2.inOut" }, 11.8);

    if (sceneRef.current) {
      tl.to(sceneRef.current, { opacity: 0, duration: 1.1, ease: "power2.inOut" }, 12.2);
    }
    if (titleWrapRef.current) {
      tl.to(titleWrapRef.current, { opacity: 0, scale: 0.98, y: -10, duration: 0.9, ease: "power2.inOut" }, 12.8);
    }

    // Signal homepage reveal during crossfade.
    tl.call(() => onReveal?.(), [], 12.3);
    // Signal hero title readiness as intro title fades.
    tl.call(() => onReady?.(), [], 12.9);

    const applyLook = () => camera.lookAt(look.x, look.y, look.z);
    gsap.ticker.add(applyLook);

    return () => {
      gsap.ticker.remove(applyLook);
      tl.kill();
    };
  }, [camera, flightRef, flapRef, burstRef, glowRef, opacityRef, titleWrapRef, titleGlowRef, sceneRef, onReveal, onReady, onComplete, reduced]);

  return null;
}

/* -------------------------------------------------------------------------- */
/*  Scene                                                                     */
/* -------------------------------------------------------------------------- */

function IntroScene({ onReveal, onReady, onComplete, reduced, titleWrapRef, titleGlowRef, sceneRef }) {
  const flightRef = useRef({ x: -9, y: -0.4, z: -6, ry: 0.24, rx: 0.05, rz: -0.1, scale: 0.82 });
  const flapRef = useRef(0.65);
  const burstRef = useRef(0);
  const glowRef = useRef(0);
  const opacityRef = useRef(1);

  return (
    <>
      <color attach="background" args={["#060818"]} />
      <fog attach="fog" args={["#060818", 7, 22]} />

      <ambientLight intensity={0.55} color="#c4ccff" />
      <directionalLight position={[4, 6, 5]} intensity={2.0} color="#fff4e8" />
      <directionalLight position={[-5, 3, -3]} intensity={0.8} color="#8e7cff" />
      <BurstLight burstRef={burstRef} />

      <SparkField burstRef={burstRef} />

      <Suspense fallback={null}>
        <PegasusPlane
          flightRef={flightRef}
          flapRef={flapRef}
          glowRef={glowRef}
          opacityRef={opacityRef}
        />
      </Suspense>

      {/* Ground glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.55, 0]}>
        <circleGeometry args={[5.5, 64]} />
        <meshBasicMaterial color="#6f61ff" transparent opacity={0.07} />
      </mesh>

      <CameraDirector
        flightRef={flightRef}
        flapRef={flapRef}
        burstRef={burstRef}
        glowRef={glowRef}
        opacityRef={opacityRef}
        titleWrapRef={titleWrapRef}
        titleGlowRef={titleGlowRef}
        sceneRef={sceneRef}
        onReveal={onReveal}
        onReady={onReady}
        onComplete={onComplete}
        reduced={reduced}
      />
    </>
  );
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: false };
  }
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(err) {
    console.error("PegasusIntro failed to load", err);
    this.props.onError?.();
  }
  render() {
    if (this.state.error) return null;
    return this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/*  Public component                                                          */
/* -------------------------------------------------------------------------- */

function LoaderHud() {
  const { progress, active } = useProgress();
  return (
    <div className="pegasus-intro__hud" aria-live="polite">
      <p className="pegasus-intro__eyebrow">{active ? "Loading" : "Loading"}</p>
      <div className="pegasus-intro__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <span className="pegasus-intro__bar-fill" style={{ transform: `scaleX(${clamp(progress / 100, 0, 1)})` }} />
      </div>
    </div>
  );
}

export default function PegasusIntro({ onComplete, onReveal, onReady, force = false }) {
  const [visible, setVisible] = useState(null); // null = deciding, false = skip, true = play
  const [failed, setFailed] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const revealedRef = useRef(false);
  const finishingRef = useRef(false);
  const titleWrapRef = useRef(null);
  const titleGlowRef = useRef(null);
  const sceneRef = useRef(null);
  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const readyRef = useRef(false);
  const readyOnce = useCallback(() => {
    if (readyRef.current) return;
    readyRef.current = true;
    onReadyRef.current?.();
  }, []);

  const revealOnce = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealing(true);
    onRevealRef.current?.();
  }, []);

  const finishOnce = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    markIntroSeen();
    if (!revealedRef.current) revealOnce();
    if (!readyRef.current) readyOnce();
    setVisible(false);
    onCompleteRef.current?.();
  }, [revealOnce, readyOnce]);

  const decidedRef = useRef(false);
  useEffect(() => {
    if (decidedRef.current) return;
    decidedRef.current = true;
    const play = shouldPlayIntro(force);
    setVisible(play);
    if (!play) {
      revealedRef.current = true;
      readyRef.current = true;
      finishingRef.current = true;
      onRevealRef.current?.();
      onReadyRef.current?.();
      onCompleteRef.current?.();
    }
  }, [force]);

  // Skip or failure: quick graceful exit.
  const skipIntro = useCallback(() => {
    if (finishingRef.current) return;
    markIntroSeen();
    revealOnce();
    readyOnce();
    const fadeTargets = [sceneRef.current, titleWrapRef.current].filter(Boolean);
    if (fadeTargets.length && !reduced) {
      gsap.to(fadeTargets, {
        opacity: 0,
        duration: 0.45,
        ease: "power2.out",
        overwrite: true,
        onComplete: () => finishOnce(),
      });
    } else {
      finishOnce();
    }
  }, [reduced, revealOnce, readyOnce, finishOnce]);

  useEffect(() => {
    if (!visible) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    // Safety net: never trap the visitor if loading or rendering stalls.
    const id = window.setTimeout(() => {
      setFailed(true);
      skipIntro();
    }, reduced ? 2500 : 17000);
    return () => window.clearTimeout(id);
  }, [visible, reduced, skipIntro]);

  if (visible !== true) return null;

  return (
    <div
      className="pegasus-intro"
      style={{ pointerEvents: "auto" }}
      aria-hidden={revealing ? "true" : undefined}
    >
      <div ref={sceneRef} className="pegasus-intro__scene" style={{ position: "absolute", inset: 0 }}>
        {!failed ? (
          <SceneErrorBoundary
            onError={() => {
              setFailed(true);
              window.setTimeout(skipIntro, 700);
            }}
          >
            <Canvas
              className="pegasus-intro__canvas"
              dpr={[1, reduced ? 1.25 : 1.75]}
              gl={{ antialias: !reduced, alpha: false, powerPreference: "high-performance" }}
              camera={{ fov: 42, near: 0.1, far: 60, position: [0.2, 0.3, 10.5] }}
              onCreated={({ gl }) => {
                gl.setClearColor("#060818", 1);
                gl.outputColorSpace = THREE.SRGBColorSpace;
              }}
            >
              <IntroScene
                onReveal={revealOnce}
                onReady={readyOnce}
                onComplete={finishOnce}
                reduced={reduced}
                titleWrapRef={titleWrapRef}
                titleGlowRef={titleGlowRef}
                sceneRef={sceneRef}
              />
            </Canvas>
          </SceneErrorBoundary>
        ) : (
          <div className="pegasus-intro__error">
            <p>The Pegasus could not take flight. Entering the site.</p>
          </div>
        )}

        <div className="pegasus-intro__veil" />
        <div className="pegasus-intro__vignette" />
      </div>

      <div ref={titleWrapRef} className="pegasus-intro__title-wrap" aria-live="polite">
        <div className="pegasus-intro__title-glow" ref={titleGlowRef} aria-hidden="true" />
        <h1 className="pegasus-intro__title">
          <span className="pegasus-intro__title-line">IEEE ESPRIT</span>
          <span className="pegasus-intro__title-line pegasus-intro__title-line--sub">Student Branch</span>
        </h1>
      </div>

      {!revealing && <LoaderHud />}

      <button type="button" className="pegasus-intro__skip" onClick={skipIntro}>
        Skip intro
      </button>
    </div>
  );
}

useTexture.preload(PEGASUS_URL);