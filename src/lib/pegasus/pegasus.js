/**
 * ============================================================================
 *  FLYING PEGASUS — a full-screen Three.js layer that never blocks the page
 * ============================================================================
 *
 *  The artwork is a single flat cut-out (transparent WebP), so there is nothing
 *  to rig: the wing beat is produced in the vertex shader on a subdivided
 *  plane. Vertices are pushed up, forward and slightly inward by an amount
 *  that grows toward the wing tips, while the body band stays almost still.
 *  That reads as a real stroke because the tips travel furthest and curl in Z.
 *
 *  Everything else is choreography:
 *    - a closed Catmull-Rom loop gives the idle glide,
 *    - a damped pointer follow takes over while the visitor moves,
 *    - three seconds of silence hands control back to the loop,
 *    - scroll speed feeds the wing beat and lifts the figure a little,
 *    - a shrinking offset flies it in from off-screen on first paint.
 *
 *  The layer is a fixed, pointer-events:none canvas under the navbar. A single
 *  rAF loop drives it, it stops when the tab is hidden, and it disposes every
 *  GPU resource it allocated.
 *
 *  No framework, no build step: import { createPegasusOverlay } from "./pegasus.js".
 * ============================================================================
 */

import * as THREE from "three";

/* --------------------------------------------------------------------------
 * Tunables — every value the README tells you to edit lives here.
 * ------------------------------------------------------------------------ */

const DEFAULTS = {
  /** Parent element (or selector). The overlay is fixed, so body is right. */
  mount: null,
  /** Transparent cut-out of the Pegasus. Served over HTTP, never file://. */
  textureUrl: "./assets/pegasus.webp",
  /** Stacking order. The site navbar sits at 50, so stay below it. */
  zIndex: 30,
  /** Overall size multiplier on top of the responsive width. */
  scale: 1,
  /** Multiplier for the wing beat (1 = ~1.05 beats/s). */
  flapSpeed: 1,
  /** Multiplier for the wing travel in the vertex shader. */
  flapStrength: 1,
  /** Multiplier for the idle loop speed. */
  flightSpeed: 1,
  /** Feather particles trailing the figure. */
  particles: true,
  /** Mirror the sprite so the head points where it is travelling. */
  mirror: true,
  /** Step the figure back while it crosses copy, so text stays readable. */
  textAware: true,
  /** Opacity held while the figure sits over text (1 disables the veil). */
  textOpacity: 0.22,
  /** How fast the veil fades in and out, per second. */
  textVeilRate: 5,
  /** Milliseconds of pointer silence before the idle loop takes back over. */
  idleMs: 3000,
  /** Entrance duration in milliseconds. */
  entranceMs: 2200,
  /** Start state when nothing is stored yet. */
  startEnabled: true,
  /** localStorage key for the on/off preference. */
  storageKey: "ieee-esprit:pegasus-overlay",
  /** When set, the figure flies only while this element is visible, anchored to its right. */
  anchorSelector: null,
  /** CSS-pixel gap between the anchor's right edge and the flight area. */
  anchorGap: 24,
};

/* --------------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------------ */

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);
const lerp = (a, b, t) => a + (b - a) * t;
/** Frame-rate independent smoothing factor for a given rate. */
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

const readable = (value) => typeof value === "string" && value.trim().length > 0;

/** Elements that carry reading copy. The overlay wins over the page, so it has
 *  to know when the figure is covering words rather than empty backdrop. */
const COPY_SELECTOR =
  "p, h1, h2, h3, h4, h5, h6, li, a, button, dd, dt, blockquote, figcaption, label, time";

/** True when the node hit-tested under the figure is (or sits inside) copy. */
function isCopy(node) {
  if (!node || node.nodeType !== 1) return false;
  if (node.closest(".pegasus-overlay")) return false;
  const block = node.closest(COPY_SELECTOR);
  if (!block) return false;
  return (block.textContent || "").trim().length > 0;
}

function resolveMount(mount) {
  if (mount && typeof mount === "object" && mount.nodeType === 1) return mount;
  if (readable(mount)) {
    const found = document.querySelector(mount);
    if (found) return found;
  }
  return document.body;
}

/** The visible viewport, excluding the scrollbar so the canvas is not
 *  horizontally stretched by 15px against its CSS box. */
function viewportSize() {
  const root = document.documentElement;
  return {
    width: Math.max(1, root.clientWidth || window.innerWidth || 1),
    height: Math.max(1, root.clientHeight || window.innerHeight || 1),
  };
}

/** True when the browser can give us a WebGL context at all. */
function detectWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    // Release the probe context immediately; some drivers cap live contexts.
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    return true;
  } catch {
    return false;
  }
}

/* --------------------------------------------------------------------------
 * Shaders
 * ------------------------------------------------------------------------ */

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uSize;    // world width/height of the plane
  uniform float uPhase;  // wing-beat phase in radians
  uniform float uFlap;   // 0..1.4 amplitude scaler
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;

    // Span coordinate: -1 at one wing tip, 0 on the body axis, +1 at the other.
    float nx = (p.x / max(uSize.x, 0.0001)) * 2.0;
    float ax = abs(nx);

    // Wings start just off the body and reach full travel at the tips.
    float wing = smoothstep(0.05, 0.98, ax);
    float body = 1.0 - smoothstep(0.0, 0.34, ax);

    float s = sin(uPhase);
    float c = cos(uPhase);

    // The tip travels furthest; the power curve bends the wing instead of
    // translating it rigidly.
    float bend = pow(wing, 1.55);
    float lift = s * uFlap * 0.17 * bend;
    // Z curl, opposite on each side, so the wings cup the air.
    float curl = c * uFlap * 0.10 * pow(wing, 2.2) * sign(nx);
    // Slight span foreshortening: on the upstroke the wings pull inward.
    float squeeze = s * uFlap * 0.045 * pow(wing, 1.85);

    p.y += lift + s * uFlap * 0.010 * body;
    p.z += curl;
    p.x -= sign(nx) * squeeze * uSize.x * 0.5;

    // A slow breath through the body keeps the flat card from reading as rigid.
    p.z += sin(uPhase * 0.5 + uv.y * 6.28318) * 0.008 * body;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec4 texel = texture2D(uMap, vUv);

    // Cutting the near-transparent fringe is what keeps the edge halo-free.
    if (texel.a < 0.015) discard;

    // The sampler already hands back linear light: three uploads an sRGB
    // texture as SRGB8_ALPHA8, so the GPU decodes it. Encoding it back with
    // three's own output transform is the whole colour-management story, and
    // it round-trips to the authored pixels instead of muddying the bronze.
    vec3 outColor = linearToOutputTexel(vec4(texel.rgb, 1.0)).rgb;
    float alpha = texel.a * uOpacity;
    // Premultiplied, because the canvas context is premultiplied.
    gl_FragColor = vec4(outColor * alpha, alpha);
  }
`;

/* --------------------------------------------------------------------------
 * Idle loop, in normalised viewport coordinates (-1..1).
 * Rescaled to world units on every resize.
 * ------------------------------------------------------------------------ */

const PATH_POINTS = [
  [0.30, 0.20, 0.06],
  [0.44, 0.28, -0.10],
  [0.56, 0.20, 0.12],
  [0.54, 0.10, -0.06],
  [0.40, 0.08, 0.10],
  [0.30, 0.14, -0.04],
];

/** A 64px radial falloff, used by the feather particles. Built lazily so the
 *  module can be imported before the DOM exists. */
function makeSoftDot() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.35, "rgba(255,255,255,0.55)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/* --------------------------------------------------------------------------
 * The overlay
 * ------------------------------------------------------------------------ */

export class PegasusOverlay {
  constructor(options = {}) {
    if (typeof window === "undefined" || typeof document === "undefined") {
      throw new Error("PegasusOverlay needs a browser environment.");
    }

    this.options = { ...DEFAULTS, ...options };
    this.destroyed = false;
    this.ready = false;
    this.enabled = true;
    this.running = false;
    /** Hidden without changing the saved preference (e.g. behind a hero). */
    this.suspended = false;
    this.raf = 0;
    this.time = 0;
    this.entrance = 0;

    // Interaction state.
    this.pointer = new THREE.Vector2(0, 0);
    this.follow = 0;
    this.lastInput = -Infinity;
    this.scrollImpulse = 0;
    this.lastScrollY = window.scrollY || 0;
    this.lastScrollAt = -Infinity;

    // Readability veil: the layer paints over the page, so it steps back while
    // it is crossing words. `veil` is the damped 0..1 multiplier on opacity.
    this.veil = 1;
    this.overText = false;
    this.lastProbe = -Infinity;
    this.screen = { x: 0, y: 0, w: 0, h: 0 };
    this._projected = new THREE.Vector3();

    // Optional anchor: when set, the figure only flies to the right of it.
    this.anchorActive = this.options.anchorSelector ? 0 : 1;
    this.anchorRect = null;
    this._anchorEl = null;

    // Flight state.
    this.progress = 0;
    this.flapPhase = 0;
    this.facing = 1;
    this.faceBlend = 1;
    this.pos = new THREE.Vector3();
    this.rot = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.tangent = new THREE.Vector3();

    // Media query for reduced motion, kept live.
    this.motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.still = this.motionQuery.matches;

    this._bindHandlers();
    this._buildDom();

    // Respect the visitor's last choice, then decide whether WebGL is viable.
    // The stored value is a string, so it must be narrowed back to a boolean:
    // leaving it as "off" would make every truthiness check lie.
    const stored = this._readPreference();
    const remembered = stored === "on" ? true : stored === "off" ? false : null;
    this.enabled = remembered === null ? this.options.startEnabled : remembered;
    this.webgl = detectWebGL();

    if (this.webgl) {
      this._createStage();
      this._loadTexture();
    } else {
      this._setState("fallback");
    }

    this._updateToggle();

    if (this.enabled) this.start();
  }

  /* ---------------------------------------------------------------- public */

  /** Turn the animation (and the visible layer) on or off. */
  setEnabled(enabled) {
    if (this.destroyed) return;
    const next = Boolean(enabled);
    if (next === this.enabled) return;

    this.enabled = next;
    this._writePreference(next);
    this._updateToggle();

    if (next) this.start();
    else this.stop();
  }

  toggle() {
    this.setEnabled(!this.enabled);
  }

  isEnabled() {
    return this.enabled;
  }

  /**
   * Hide the layer and pause the loop *without* touching the saved preference.
   * Used by the host page to keep the overlay off the hero, which already has
   * its own Pegasus. `resume()` brings it back exactly where it left off.
   */
  suspend() {
    if (this.destroyed || this.suspended) return;
    this.suspended = true;
    this.stop();
    this._updateStage();
  }

  resume() {
    if (this.destroyed || !this.suspended) return;
    this.suspended = false;
    this._updateStage();
    if (this.enabled) this.start();
  }

  /** Stop the loop without changing the saved preference. */
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.running = false;
  }

  /** Resume the loop if the layer is enabled. */
  start() {
    if (this.destroyed || !this.webgl || this.running) return;
    // Called from a few places (texture load, visibility, context restore), so
    // the enabled/suspended state is re-checked here rather than at each call.
    if (!this.enabled || this.suspended || document.hidden) return;
    this.running = true;
    // Drop the elapsed time accumulated while paused so the first frame after
    // resuming cannot jump the whole figure to the other side of the screen.
    this.timer?.reset();
    this.raf = requestAnimationFrame(this._tick);
  }

  /** Full teardown: listeners, DOM, GPU resources. Safe to call twice. */
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stop();
    this._unbindHandlers();

    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    if (this.motionQuery) {
      if (this._onMotionChange) this.motionQuery.removeEventListener?.("change", this._onMotionChange);
    }

    if (this.texture) {
      // TextureLoader listens on `image`; dropping the reference lets GC take
      // the decoded bitmap even if a request is still in flight.
      this.texture.dispose();
      this.texture = null;
    }
    if (this.particleTexture) {
      this.particleTexture.dispose();
      this.particleTexture = null;
    }
    if (this.material) {
      this.material.dispose();
      this.material = null;
    }
    if (this.geometry) {
      this.geometry.dispose();
      this.geometry = null;
    }
    if (this.particles) {
      this.particles.geometry.dispose();
      this.particles.material.dispose();
      this.particles = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      // Hand the GPU context back instead of waiting for the browser to reclaim
      // it; on long SPA sessions that is the difference between one context and
      // a "too many contexts" warning.
      this.renderer.forceContextLoss?.();
      this.renderer = null;
    }

    this.timer?.disconnect();
    this.timer = null;

    this.root?.remove();
    this.root = null;
  }

  /* ------------------------------------------------------------------ DOM */

  _buildDom() {
    const root = document.createElement("div");
    root.className = "pegasus-overlay";
    root.dataset.state = "loading";
    root.dataset.enabled = String(this.enabled);
    root.dataset.suspended = String(this.suspended);
    root.style.setProperty("--pegasus-z", String(this.options.zIndex));
    root.style.setProperty("--pegasus-size", "34vw");

    const stage = document.createElement("div");
    stage.className = "pegasus-overlay__stage";
    stage.setAttribute("aria-hidden", "true");

    this.canvas = document.createElement("canvas");
    this.canvas.className = "pegasus-overlay__canvas";
    // Bound here rather than in _bindHandlers: the canvas only exists now.
    this.canvas.addEventListener("webglcontextlost", this._onContextLost, false);
    this.canvas.addEventListener("webglcontextrestored", this._onContextRestored, false);

    this.fallback = document.createElement("img");
    this.fallback.className = "pegasus-overlay__fallback";
    this.fallback.src = this.options.textureUrl;
    this.fallback.alt = "";
    this.fallback.decoding = "async";
    this.fallback.draggable = false;
    this.fallback.setAttribute("aria-hidden", "true");

    stage.append(this.canvas, this.fallback);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "pegasus-overlay__toggle";
    button.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M3.5 15.2c3.1-.1 5.1-1.9 6.3-5.3C11 6.5 12.7 4.2 15.3 4.2c-.5 1.3-.3 2.4.5 3.2 1.2 1 2.4.6 3.2 1.7.9 1.3.2 2.9-1.3 3.5-2.1.9-4.2.2-5.9-1.9-.6 2.9-1.9 5-4.1 6.3"
          fill="none" stroke="currentColor" stroke-width="1.35"
          stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span class="pegasus-overlay__label">Fly</span>
      <span class="pegasus-overlay__switch" aria-hidden="true"></span>
    `;
    button.addEventListener("click", this._onToggleClick);
    this.button = button;

    root.append(stage, button);
    resolveMount(this.options.mount).appendChild(root);

    this.root = root;
    this.stage = stage;
    this._updateToggle();
  }

  _setState(state) {
    if (this.root) this.root.dataset.state = state;
  }

  _updateStage() {
    if (this.root) this.root.dataset.suspended = String(this.suspended);
  }

  _updateToggle() {
    if (!this.button) return;
    this.button.setAttribute("aria-pressed", String(this.enabled));
    this.button.setAttribute("aria-label", this.enabled ? "Hide the flying pegasus" : "Show the flying pegasus");
    this.button.title = this.enabled ? "Hide the flying pegasus" : "Show the flying pegasus";
    if (this.root) this.root.dataset.enabled = String(this.enabled);
  }

  _readPreference() {
    try {
      return localStorage.getItem(this.options.storageKey);
    } catch {
      return null;
    }
  }

  _writePreference(enabled) {
    try {
      localStorage.setItem(this.options.storageKey, enabled ? "on" : "off");
    } catch {
      /* private mode — the preference simply does not persist */
    }
  }

  /* ------------------------------------------------------------------ three */

  _createStage() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: window.matchMedia("(min-width: 768px)").matches,
      powerPreference: "high-performance",
      // Matches the premultiplied output of the fragment shader, so the canvas
      // composites over the page without a light fringe.
      premultipliedAlpha: true,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    this.camera.position.set(0, 0, 7.2);

    this.timer = new THREE.Timer();
    // Timer pauses itself while the document is hidden, so the first delta
    // after a tab switch is never a multi-second jump.
    this.timer.connect(document);

    this._measureViewport();
    this._buildPegasus();
    if (this.options.particles && !this.still) this._buildParticles();
    this._buildPath();
    this._resizeRenderer();

    if (this.still) this.entrance = 1;
  }

  _measureViewport() {
    const { width, height } = viewportSize();
    // Breakpoints come from media queries, not from `clientWidth`: a desktop
    // scrollbar would otherwise knock a 768px tablet into the phone branch.
    this.isMobile = window.matchMedia("(max-width: 767px)").matches;
    this.isTablet = !this.isMobile && window.matchMedia("(max-width: 1199px)").matches;

    this.visibleH = 2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.position.z;
    this.visibleW = this.visibleH * (width / height);
    this.halfW = this.visibleW / 2;
    this.halfH = this.visibleH / 2;
  }

  _buildPegasus() {
    const aspect = this.options.textureAspect || 424 / 386;
    this.artAspect = aspect;

    this.group = new THREE.Group();
    this.group.renderOrder = 0;
    this.scene.add(this.group);

    this.uniforms = {
      uMap: { value: null },
      uSize: { value: new THREE.Vector2(1, 1) },
      uPhase: { value: 0 },
      uFlap: { value: 1 },
      uOpacity: { value: 0 },
    };

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      // Premultiplied "over": the shader already multiplied by alpha.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });

    this.segments = this.isMobile ? 22 : 40;
    this.geometry = this._makePlane();
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }

  _makePlane() {
    const width = Math.max(0.001, this.planeW || 1);
    const height = Math.max(0.001, this.planeH || 1);
    const geometry = new THREE.PlaneGeometry(width, height, this.segments, this.segments);
    if (this.uniforms) {
      this.uniforms.uSize.value.set(width, height);
    }
    return geometry;
  }

  _loadTexture() {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    loader.load(
      this.options.textureUrl,
      (texture) => {
        if (this.destroyed) {
          texture.dispose();
          return;
        }

        // sRGB is what the WebP is authored in; without it the bronze reads
        // washed out once the shader treats the samples as linear.
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(
          8,
          this.renderer?.capabilities.getMaxAnisotropy?.() || 1
        );
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;

        this.texture = texture;
        this.uniforms.uMap.value = texture;
        this.ready = true;
        this._setState("live");
        this.start();
      },
      undefined,
      () => {
        // A missing or corrupt texture is not an error the visitor should see:
        // the static image is already on screen.
        if (!this.destroyed) this._setState("fallback");
      }
    );
  }

  _buildParticles() {
    const count = this.isMobile ? 46 : 120;
    this.particleCount = count;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const tints = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const maxLife = new Float32Array(count);

    // Park the pool far below the frame; additive black contributes nothing,
    // but keeping them out of view also keeps the bounding sphere sane.
    for (let i = 0; i < count; i += 1) {
      positions[i * 3 + 1] = -999;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particleTexture = new THREE.CanvasTexture(makeSoftDot());
    particleTexture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.PointsMaterial({
      size: 0.055,
      map: particleTexture,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      sizeAttenuation: true,
      toneMapped: false,
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 1;
    this.scene.add(points);

    this.particleTexture = particleTexture;
    this.particles = points;
    this.particleData = { positions, colors, tints, velocities, life, maxLife, cursor: 0 };
    this.spawnAccumulator = 0;
    this.warm = new THREE.Color("#ffd7a4");
    this.cool = new THREE.Color("#bda6ff");
  }

  _spawnParticle() {
    const data = this.particleData;
    const index = data.cursor;
    data.cursor = (data.cursor + 1) % this.particleCount;

    const i = index * 3;
    const facing = this.faceBlend >= 0 ? 1 : -1;

    // Emit just behind the body, at the height of the haunches.
    data.positions[i] =
      this.pos.x - facing * this.planeW * 0.24 + (Math.random() - 0.5) * this.planeW * 0.1;
    data.positions[i + 1] =
      this.pos.y - this.planeH * 0.16 + (Math.random() - 0.5) * this.planeH * 0.12;
    data.positions[i + 2] = this.pos.z - 0.06;

    data.velocities[i] = -facing * (0.18 + Math.random() * 0.32);
    data.velocities[i + 1] = -0.04 - Math.random() * 0.12;
    data.velocities[i + 2] = (Math.random() - 0.5) * 0.06;

    const duration = 1.1 + Math.random() * 1.5;
    data.life[index] = duration;
    data.maxLife[index] = duration;

    // A warm spark near the body, cooler violet as it drifts away. The tint is
    // stored once; the per-frame fade multiplies into `colors`, never into this.
    const mix = Math.random();
    data.tints[i] = lerp(this.warm.r, this.cool.r, mix);
    data.tints[i + 1] = lerp(this.warm.g, this.cool.g, mix);
    data.tints[i + 2] = lerp(this.warm.b, this.cool.b, mix);
    data.colors[i] = data.tints[i];
    data.colors[i + 1] = data.tints[i + 1];
    data.colors[i + 2] = data.tints[i + 2];
  }

  _updateParticles(dt) {
    if (!this.particles) return;

    const data = this.particleData;

    // Spawn rate follows speed: a slow glide barely sheds anything.
    const rate = this.still ? 0 : 14 * (1 + this.follow * 0.8 + this.scrollImpulse);
    this.spawnAccumulator += dt * rate;
    while (this.spawnAccumulator >= 1) {
      this.spawnAccumulator -= 1;
      this._spawnParticle();
    }

    const positions = data.positions;
    for (let index = 0; index < this.particleCount; index += 1) {
      if (data.life[index] <= 0) continue;

      data.life[index] -= dt;
      const i = index * 3;

      if (data.life[index] <= 0) {
        // Retire: black vertex colour costs nothing under additive blending.
        positions[i + 1] = -999;
        data.colors[i] = data.colors[i + 1] = data.colors[i + 2] = 0;
        continue;
      }

      positions[i] += data.velocities[i] * dt;
      positions[i + 1] += data.velocities[i + 1] * dt;
      positions[i + 2] += data.velocities[i + 2] * dt;
      data.velocities[i] *= 1 - 0.4 * dt;
      data.velocities[i + 1] -= 0.05 * dt;

      // Fade by scaling the vertex colour, which additive blending honours.
      const t = data.life[index] / data.maxLife[index];
      const fade = t * t * 0.9;
      data.colors[i] = data.tints[i] * fade;
      data.colors[i + 1] = data.tints[i + 1] * fade;
      data.colors[i + 2] = data.tints[i + 2] * fade;
    }

    this.particles.geometry.attributes.position.needsUpdate = true;
    this.particles.geometry.attributes.color.needsUpdate = true;
  }

  _buildPath() {
    const spreadX = this.isMobile ? 0.34 : 0.6;
    this.curve = new THREE.CatmullRomCurve3(
      PATH_POINTS.map(
        ([x, y, z]) => new THREE.Vector3(x * spreadX * this.halfW, y * this.halfH, z)
      ),
      true,
      "catmullrom",
      0.5
    );
    this.curve.arcLengthDivisions = 200;
  }

  _resizeRenderer() {
    const { width, height } = viewportSize();

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height, false);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    // Figure size comes from the viewport width, then gets capped by height so
    // a short landscape phone cannot push it out of frame.
    const fraction = this.isMobile ? 0.62 : this.isTablet ? 0.44 : 0.33;
    const maxCssWidth = this.isMobile ? Infinity : 620;
    let planeW = this.visibleW * fraction;
    if (maxCssWidth !== Infinity) {
      planeW = Math.min(planeW, (maxCssWidth / width) * this.visibleW);
    }
    let planeH = planeW / this.artAspect;
    const maxH = this.visibleH * (this.isMobile ? 0.4 : 0.46);
    if (planeH > maxH) {
      planeH = maxH;
      planeW = planeH * this.artAspect;
    }

    planeW *= this.options.scale;
    planeH *= this.options.scale;

    this.planeW = planeW;
    this.planeH = planeH;

    // Rebuild the plane at the new world size: the shader mixes world units and
    // normalised span, so scaling a unit plane would distort the wing curl.
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.geometry = this._makePlane();
      this.mesh.geometry = this.geometry;
    }

    // The static stand-in must occupy the same box as the plane.
    const cssWidth = (planeW / this.visibleW) * width;
    this.root.style.setProperty("--pegasus-size", `${cssWidth.toFixed(1)}px`);

    this._buildPath();
  }

  /* --------------------------------------------------------------- events */

  _bindHandlers() {
    this._onToggleClick = () => this.toggle();
    this._onPointerMove = (event) => {
      const { width, height } = viewportSize();
      const nx = clamp((event.clientX / width) * 2 - 1, -1, 1);
      const ny = clamp(-((event.clientY / height) * 2 - 1), -1, 1);
      // A spring, not a snap: the follow value eases in over a few frames.
      this.pointer.x += (nx - this.pointer.x) * 0.35;
      this.pointer.y += (ny - this.pointer.y) * 0.35;
      this.lastInput = performance.now();
    };
    this._onPointerDown = (event) => {
      this._onPointerMove(event);
      this.lastInput = performance.now();
    };
    this._onScroll = () => {
      const y = window.scrollY || 0;
      const delta = Math.abs(y - this.lastScrollY);
      this.lastScrollY = y;
      this.lastScrollAt = performance.now();
      if (delta > 0) {
        this.scrollImpulse = Math.min(1.4, this.scrollImpulse + delta / 320);
      }
    };
    this._onResize = () => {
      if (this.resizeTimer) clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        if (this.destroyed || !this.webgl) return;
        this._measureViewport();
        this._resizeRenderer();
      }, 140);
    };
    this._onVisibility = () => {
      if (document.hidden) this.stop();
      else if (this.enabled) {
        this.timer?.reset();
        this.start();
      }
    };
    this._onMotionChange = (event) => {
      this.still = event.matches;
      if (this.still) {
        this.entrance = 1;
        if (this.particles) this.particles.visible = false;
      } else if (this.particles) {
        this.particles.visible = true;
      }
    };
    this._onContextLost = (event) => {
      // Preventing the default is what allows a later restore; until then the
      // static image stands in silently.
      event.preventDefault();
      this.ready = false;
      this.stop();
      this._setState("fallback");
    };
    this._onContextRestored = () => {
      this.ready = Boolean(this.texture);
      if (this.ready) this._setState("live");
      if (this.enabled) this.start();
    };

    window.addEventListener("pointermove", this._onPointerMove, { passive: true });
    window.addEventListener("pointerdown", this._onPointerDown, { passive: true });
    window.addEventListener("scroll", this._onScroll, { passive: true });
    window.addEventListener("resize", this._onResize, { passive: true });
    window.addEventListener("orientationchange", this._onResize, { passive: true });
    document.addEventListener("visibilitychange", this._onVisibility);
    this.motionQuery.addEventListener?.("change", this._onMotionChange);
  }

  _unbindHandlers() {
    window.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("scroll", this._onScroll);
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("orientationchange", this._onResize);
    document.removeEventListener("visibilitychange", this._onVisibility);
    this.motionQuery?.removeEventListener?.("change", this._onMotionChange);
    this.button?.removeEventListener("click", this._onToggleClick);
    this.canvas?.removeEventListener("webglcontextlost", this._onContextLost);
    this.canvas?.removeEventListener("webglcontextrestored", this._onContextRestored);
  }

  /* ------------------------------------------------------------ animation */

  _tick = () => {
    if (this.destroyed || !this.running) return;
    this.raf = requestAnimationFrame(this._tick);

    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.05);
    if (!this.ready) return;

    this.time += dt;
    this._update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  _update(dt) {
    const now = performance.now();
    const idle = now - this.lastInput > this.options.idleMs;

    // --- engagement ------------------------------------------------------
    // `follow` is the master 0..1 blend between the idle loop and the pointer.
    const wantFollow = idle ? 0 : 1;
    this.follow += (wantFollow - this.follow) * damp(idle ? 1.0 : 5.5, dt);

    this.scrollImpulse *= Math.exp(-2.2 * dt);

    // --- entrance --------------------------------------------------------
    if (this.entrance < 1) {
      this.entrance = Math.min(1, this.entrance + dt / (this.options.entranceMs / 1000));
    }
    const entry = easeOutCubic(this.entrance);

    // --- wing beat -------------------------------------------------------
    // Flaps get faster when the figure is chasing the pointer or the page is
    // scrolling; gliding is slow and wide.
    const beatHz =
      (0.92 + this.follow * 0.45 + this.scrollImpulse * 0.9) *
      this.options.flapSpeed *
      (this.still ? 0.22 : 1);
    this.flapPhase += dt * beatHz * Math.PI * 2;

    const flapAmount =
      (0.85 + this.follow * 0.25 + this.scrollImpulse * 0.2) *
      this.options.flapStrength *
      (this.still ? 0.2 : this.entrance);

    this.uniforms.uPhase.value = this.flapPhase;
    this.uniforms.uFlap.value = flapAmount;
    // Applied at the end of the frame, once the veil has been measured.
    this.baseOpacity = Math.min(1, this.entrance * 2.4);

    // --- path ------------------------------------------------------------
    const pace =
      (0.040 + this.follow * 0.012) * this.options.flightSpeed * (this.still ? 0.2 : 1);
    this.progress = (this.progress + pace * dt) % 1;

    this.curve.getPointAt(this.progress, this.target);
    this.curve.getTangentAt(this.progress, this.tangent);

    // Pointer pulls the figure toward the cursor without dragging it there.
    if (this.follow > 0.001) {
      this.target.x += this.pointer.x * this.halfW * 0.52 * this.follow;
      this.target.y += this.pointer.y * this.halfH * 0.42 * this.follow;
      this.target.z += 0.22 * this.follow;
    }

    // Scroll lifts it into a climb and pushes it slightly toward the viewer.
    this.target.y += this.scrollImpulse * 0.16;
    this.target.z -= this.scrollImpulse * 0.10;

    // Optional anchor: keep the flight to the right of a specific element.
    if (this.options.anchorSelector) {
      this._updateAnchor();
      const hasAnchor = Boolean(this.anchorRect);
      this.anchorActive += (hasAnchor ? 1 - this.anchorActive : -this.anchorActive) * damp(3.5, dt);

      if (this.anchorRect) {
        const { width, height } = viewportSize();
        const rect = this.anchorRect;
        const gap = this.options.anchorGap ?? 24;
        const areaX = rect.right + gap + this.planeW * 0.45;
        const maxX = width - this.planeW * 0.35;

        // Not enough room to the right of the title: hide rather than overlap.
        if (areaX > maxX) {
          this.anchorActive += -this.anchorActive * damp(3.5, dt);
        } else {
          const cx = clamp(areaX, width * 0.55, maxX);
          const cy = rect.top + rect.height * 0.45;

          const worldCx = (cx / width - 0.5) * this.visibleW;
          const worldCy = -(cy / height - 0.5) * this.visibleH;
          const loopX = Math.sin(this.progress * Math.PI * 2) * this.planeW * 0.18;
          const loopY = Math.cos(this.progress * Math.PI * 2 * 0.8) * this.planeH * 0.14;

          this.target.x = worldCx + loopX;
          this.target.y = worldCy + loopY;
          this.target.z = 0.08;
          this.tangent.set(
            Math.cos(this.progress * Math.PI * 2),
            -Math.sin(this.progress * Math.PI * 2 * 0.8) * 0.6,
            0
          ).normalize();
        }
      }
    }

    this.pos.lerp(this.target, damp(this.follow > 0.01 ? 3.4 : 2.2, dt));

    // --- facing ----------------------------------------------------------
    if (this.options.mirror) {
      if (this.options.anchorSelector && this.anchorRect) {
        this.facing = 1;
      } else {
        // Hysteresis stops the sprite stuttering around the vertical tangent.
        if (this.tangent.x > 0.22) this.facing = 1;
        else if (this.tangent.x < -0.22) this.facing = -1;
      }
      this.faceBlend += (this.facing - this.faceBlend) * damp(7, dt);
    }

    // --- pose ------------------------------------------------------------
    // Keep the flight level: the logo is a front-facing mark, so a big roll or
    // yaw reads as a tilted card rather than as banking. A few degrees of lean
    // is enough to feel alive without ever looking crooked.
    const yawTarget = clamp(this.tangent.x * 0.1, -0.12, 0.12) + this.pointer.x * 0.04 * this.follow;
    const pitchTarget = clamp(-this.tangent.y * 0.16, -0.1, 0.1) + this.pointer.y * 0.03 * this.follow;
    const rollTarget =
      clamp(-this.tangent.x * 0.12, -0.09, 0.09) + Math.sin(this.flapPhase) * 0.006;

    const rotationDamp = damp(3.2, dt);
    this.rot.x += (pitchTarget - this.rot.x) * rotationDamp;
    this.rot.y += (yawTarget - this.rot.y) * rotationDamp;
    this.rot.z += (rollTarget - this.rot.z) * rotationDamp;

    // --- placement -------------------------------------------------------
    // The entrance offset is applied on top of the path, so the figure slides
    // in from the left while already following its loop.
    const anchored = this.options.anchorSelector && this.anchorRect;
    const entryX = (1 - entry) * (anchored ? this.planeW * 0.6 : -this.visibleW * 0.95);
    const entryY = (1 - entry) * (anchored ? this.planeH * 0.25 : this.visibleH * 0.25);
    const entryZ = (1 - entry) * (anchored ? 0.2 : 1.1);

    this.group.position.set(
      this.pos.x + entryX,
      this.pos.y + entryY,
      this.pos.z + entryZ
    );
    this.group.rotation.set(this.rot.x, this.rot.y, this.rot.z);
    // Mirroring through zero gives the turn a card-flip beat instead of a pop.
    this.group.scale.x = this.faceBlend;

    // Lift slightly while edge-on so the flip does not read as a vanished card.
    this.group.position.z += (1 - Math.abs(this.faceBlend)) * 0.18;

    // --- readability veil ------------------------------------------------
    // The layer sits above the page, so the figure steps back whenever it is
    // crossing copy instead of washing the words out.
    this._updateVeil(now, dt);
    const anchorFade = this.options.anchorSelector ? this.anchorActive : 1;
    this.uniforms.uOpacity.value = this.baseOpacity * this.veil * anchorFade;

    if (this.particles) {
      // Reduced motion draws no feather trail at all. The trail belongs to the
      // figure, so it steps back with it over copy.
      this.particles.visible = !this.still && anchorFade > 0.01;
      this.particles.material.opacity = 0.85 * this.veil * anchorFade;
      this._updateParticles(dt);
    }
  }

  /* -------------------------------------------------------------- anchor */

  _updateAnchor() {
    const selector = this.options.anchorSelector;
    if (!selector) {
      this.anchorActive = 1;
      this.anchorRect = null;
      return;
    }

    if (!this._anchorEl || !this._anchorEl.isConnected) {
      this._anchorEl = document.querySelector(selector);
    }

    const el = this._anchorEl;
    if (!el) {
      this.anchorActive = 0;
      this.anchorRect = null;
      return;
    }

    const rect = el.getBoundingClientRect();
    const { width, height } = viewportSize();
    const visible =
      rect.bottom > 0 &&
      rect.top < height &&
      rect.right > 0 &&
      rect.left < width &&
      rect.width > 0 &&
      rect.height > 0;

    this.anchorRect = visible ? rect : null;
  }

  /* ------------------------------------------------------------ readability */

  /**
   * Fade the figure out while it crosses copy.
   *
   * The layer is fixed above the page, so at full strength the mark can sit on
   * top of a paragraph. Hit-testing a few points of the figure every ~100ms
   * (not every frame) tells us whether words are underneath; the result is
   * damped, so the retreat reads as a soft fade rather than a flicker.
   */
  _updateVeil(now, dt) {
    if (!this.options.textAware) {
      this.veil = 1;
      return;
    }

    this._projectCentre();

    // elementFromPoint forces a synchronous layout; doing it while the page is
    // scrolling can starve rAF and freeze the flight. Wait until the scroll has
    // settled, then re-probe once over the new content underneath.
    const scrolling = now - this.lastScrollAt < 120;
    const interval = this.isMobile ? 160 : 120;
    if (!scrolling && now - this.lastProbe > interval) {
      this.lastProbe = now;
      this.overText = this._overText();
      // Keeps the static fallback in sync: it is dimmed through CSS.
      if (this.root) this.root.dataset.dim = String(this.overText);
    }

    const want = this.overText ? this.options.textOpacity : 1;
    this.veil += (want - this.veil) * damp(this.options.textVeilRate, dt);
  }

  /** World position → CSS pixels, plus the figure's on-screen width/height. */
  _projectCentre() {
    const { width, height } = viewportSize();
    // The renderer refreshes these on every draw, but the veil is computed
    // before the draw of the current frame — and cannot rely on a draw having
    // happened at all (a paused tab, a first frame after creation).
    this.camera.updateMatrixWorld();
    this._projected.copy(this.group.position).project(this.camera);
    this.screen.x = (this._projected.x * 0.5 + 0.5) * width;
    this.screen.y = (-this._projected.y * 0.5 + 0.5) * height;
    this.screen.w = (this.planeW / this.visibleW) * width;
    this.screen.h = (this.planeH / this.visibleH) * height;
  }

  /** Sample the page under the figure; phones probe a smaller cross. */
  _overText() {
    const { width, height } = viewportSize();
    const { x, y, w, h } = this.screen;
    const probes = this.isMobile
      ? [
          [0, 0],
          [0, -0.3],
          [0, 0.3],
        ]
      : [
          [0, 0],
          [0, -0.28],
          [0, 0.28],
          [-0.26, 0],
          [0.26, 0],
        ];

    for (let i = 0; i < probes.length; i++) {
      const px = clamp(x + probes[i][0] * w, 1, width - 2);
      const py = clamp(y + probes[i][1] * h, 1, height - 2);
      if (isCopy(document.elementFromPoint(px, py))) return true;
    }
    return false;
  }
}

/** Convenience factory. */
export function createPegasusOverlay(options) {
  return new PegasusOverlay(options);
}

export default PegasusOverlay;
