import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export interface IntroSceneOptions {
  container: HTMLElement;
  onWebGLUnavailable: () => void;
  onStageProgress?: (elapsedSeconds: number) => void;
}

export interface IntroSceneController {
  dispose: () => void;
}

const FIBRE_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPosition.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FIBRE_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uReveal;
  uniform float uOpacity;
  uniform float uSpeed;
  uniform float uOffset;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    // Progressive growth along curve u-axis
    float headMask = 1.0 - smoothstep(uReveal - 0.16, uReveal + 0.02, vUv.x);
    float tailFade = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

    // Racing luminous energy packets along fibre
    float pulseCoord = fract(vUv.x * 2.2 - uTime * uSpeed + uOffset);
    float pulse = pow(smoothstep(0.0, 0.35, pulseCoord) * (1.0 - smoothstep(0.35, 0.9, pulseCoord)), 2.2);

    // Secondary soft harmonic shimmer
    float shimmer = 0.5 + 0.5 * sin(vUv.x * 14.0 - uTime * 3.5 + uOffset * 6.2831);

    // Core brightness & soft volumetric rim falloff
    vec3 viewDir = normalize(vViewPos);
    float fresnelCore = pow(max(0.0, abs(dot(viewDir, normalize(vNormalView)))), 0.75);

    vec3 baseColor = mix(uColorA, uColorB, clamp(vUv.x * 0.85 + pulse * 0.35, 0.0, 1.0));
    vec3 hotCore = mix(baseColor, vec3(1.0, 0.97, 0.88), pulse * 0.55);

    float intensity = (0.28 + pulse * 1.15 + shimmer * 0.18) * fresnelCore;
    float alpha = clamp(headMask * tailFade * intensity * uOpacity, 0.0, 1.0);

    if (alpha < 0.005) discard;
    gl_FragColor = vec4(hotCore * (1.0 + pulse * 0.45), alpha);
  }
`;

const PARTICLE_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  attribute vec3 aScatterPos;
  attribute vec3 aConvergePos;

  uniform float uTime;
  uniform float uConverge;
  uniform float uExpand;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;

    // Smooth blend between cosmic scatter -> center convergence -> outward surge
    vec3 pos = mix(aScatterPos, aConvergePos, uConverge);

    // Organic orbital drift
    float angle = uTime * 0.28 + aPhase;
    float swirlRadius = 0.22 * (1.0 - uExpand * 0.4);
    pos.x += cos(angle) * swirlRadius;
    pos.y += sin(angle * 1.15) * swirlRadius;
    pos.z += sin(uTime * 0.5 + aPhase) * 0.3;

    // Outward radial dispersion in Scene 4
    vec3 radialDir = normalize(pos + vec3(0.0001, 0.0002, 0.001));
    pos += radialDir * (uExpand * 12.0);
    pos.z += uExpand * 9.5;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float twinkle = 0.65 + 0.35 * sin(uTime * 3.2 + aPhase * 5.0);
    vAlpha = twinkle * (1.0 - smoothstep(0.65, 1.0, uExpand));

    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z)), 1.5, 22.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float softGlow = pow(1.0 - d * 2.0, 2.2);
    gl_FragColor = vec4(vColor * (1.1 + softGlow * 0.45), softGlow * vAlpha);
  }
`;

// Pre-allocated vectors for zero-GC render loop
const _targetCamPos = new THREE.Vector3();
const _lookAtCenter = new THREE.Vector3(0, 0, 0);

function detectWebGL2AndSoftware(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export function mountEnergyFibresScene(options: IntroSceneOptions): IntroSceneController {
  const { container, onWebGLUnavailable, onStageProgress } = options;
  const { supported, isSoftwareGl } = detectWebGL2AndSoftware();

  if (!supported) {
    onWebGLUnavailable();
    return { dispose: () => {} };
  }

  let width = Math.max(container.clientWidth, window.innerWidth, 320);
  let height = Math.max(container.clientHeight, window.innerHeight, 320);
  const isMobile = width < 768;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    onWebGLUnavailable();
    return { dispose: () => {} };
  }

  const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height);
  renderer.setClearColor(0x030b1c, 1);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030b1c, 0.032);

  // Studio environment for metallic Algerian geometric framing rings
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();

  const keyLight = new THREE.DirectionalLight(0xfbbf24, 2.0);
  keyLight.position.set(4, 6, 8);
  scene.add(keyLight);

  const fillLight = new THREE.HemisphereLight(0x38bdf8, 0x0b1120, 1.1);
  scene.add(fillLight);

  const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 120);
  camera.position.set(0, 0.4, 13.5);

  // Track disposables cleanly
  const disposables: { dispose: () => void }[] = [envTexture];

  // Palette constants
  const COLOR_BLUE = new THREE.Color(0x2563eb);
  const COLOR_SKY = new THREE.Color(0x38bdf8);
  const COLOR_VIOLET = new THREE.Color(0x8b5cf6);
  const COLOR_GOLD = new THREE.Color(0xf59e0b);
  const COLOR_GOLD_BRIGHT = new THREE.Color(0xfde68a);

  // 1. Curved 3D Energy Fibres (Primary swirling + Radial branching bundles)
  const fibreGroup = new THREE.Group();
  scene.add(fibreGroup);

  const fibreCount = isMobile ? 14 : 28;
  const tubularSegments = isMobile ? 48 : 88;
  const radialSegments = isMobile ? 5 : 6;
  const fibreMaterials: THREE.ShaderMaterial[] = [];

  for (let i = 0; i < fibreCount; i++) {
    const ratio = i / fibreCount;
    const baseAngle = ratio * Math.PI * 2;
    const radiusOuter = 5.5 + (i % 4) * 1.45;
    const radiusInner = 0.75 + (i % 3) * 0.35;
    const zStart = -14 - (i % 5) * 2.2;
    const zEnd = 6.5 + (i % 3) * 1.8;

    const pts: THREE.Vector3[] = [];
    const ctrlCount = 6;
    for (let k = 0; k < ctrlCount; k++) {
      const t = k / (ctrlCount - 1);
      // Spiral inward toward center around t=0.45, then fan outward elegantly
      const pinch = Math.sin(t * Math.PI);
      const r = THREE.MathUtils.lerp(radiusOuter, radiusInner, pinch * 0.85) + (t > 0.55 ? (t - 0.55) * 4.5 : 0);
      const twist = baseAngle + t * Math.PI * (i % 2 === 0 ? 1.35 : -1.15);
      const waveY = Math.sin(t * Math.PI * 2.0 + i) * 0.85;
      pts.push(
        new THREE.Vector3(
          Math.cos(twist) * r,
          Math.sin(twist) * r * 0.72 + waveY,
          THREE.MathUtils.lerp(zStart, zEnd, t)
        )
      );
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, i % 3 === 0 ? 0.036 : 0.022, radialSegments, false);
    disposables.push(tubeGeo);

    // Distribute electric blue, violet, and luminous gold harmoniously
    let colorA = COLOR_BLUE;
    let colorB = COLOR_SKY;
    if (i % 3 === 0) {
      colorA = COLOR_GOLD;
      colorB = COLOR_GOLD_BRIGHT;
    } else if (i % 3 === 1) {
      colorA = COLOR_VIOLET;
      colorB = COLOR_SKY;
    }

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uOpacity: { value: 1.0 },
        uSpeed: { value: 0.42 + (i % 5) * 0.09 },
        uOffset: { value: ratio },
        uColorA: { value: colorA },
        uColorB: { value: colorB },
      },
      vertexShader: FIBRE_VERTEX_SHADER,
      fragmentShader: FIBRE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(mat);
    fibreMaterials.push(mat);

    const mesh = new THREE.Mesh(tubeGeo, mat);
    fibreGroup.add(mesh);
  }

  // 2. Contemporary Geometric Halo Rings (Subtle Algerian-inspired 8-fold symmetry arcs)
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0, 0.2);
  scene.add(haloGroup);

  const outerRingGeo = new THREE.TorusGeometry(2.35, 0.018, 12, isMobile ? 64 : 96);
  const outerRingMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.22,
    transparent: true,
    opacity: 0,
  });
  const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
  haloGroup.add(outerRing);
  disposables.push(outerRingGeo, outerRingMat);

  const innerGeoRing = new THREE.TorusGeometry(1.92, 0.012, 8, 8); // Octagonal subtle geometric motif
  const innerGeoMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.82,
    roughness: 0.26,
    transparent: true,
    opacity: 0,
  });
  const innerOctagon = new THREE.Mesh(innerGeoRing, innerGeoMat);
  innerOctagon.rotation.z = Math.PI / 8;
  haloGroup.add(innerOctagon);
  disposables.push(innerGeoRing, innerGeoMat);

  // 3. Stardust & Energy Particles Field
  const particleCount = isMobile ? 160 : 460;
  const particleGeo = new THREE.BufferGeometry();
  const dummyPositions = new Float32Array(particleCount * 3);
  const scatterPositions = new Float32Array(particleCount * 3);
  const convergePositions = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);
  const phases = new Float32Array(particleCount);
  const colors = new Float32Array(particleCount * 3);

  const palettePool = [COLOR_GOLD_BRIGHT, COLOR_SKY, COLOR_VIOLET, COLOR_BLUE];

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const rScatter = 4.5 + Math.random() * 10.5;

    scatterPositions[i3] = rScatter * Math.sin(phi) * Math.cos(theta);
    scatterPositions[i3 + 1] = rScatter * Math.sin(phi) * Math.sin(theta) * 0.68;
    scatterPositions[i3 + 2] = (Math.random() - 0.5) * 14.0;

    // Converge into glowing torus / crown around center
    const ringR = 1.45 + Math.random() * 2.4;
    const ringA = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    convergePositions[i3] = Math.cos(ringA) * ringR;
    convergePositions[i3 + 1] = Math.sin(ringA) * ringR * 0.85;
    convergePositions[i3 + 2] = (Math.random() - 0.5) * 2.2;

    dummyPositions[i3] = scatterPositions[i3];
    dummyPositions[i3 + 1] = scatterPositions[i3 + 1];
    dummyPositions[i3 + 2] = scatterPositions[i3 + 2];

    sizes[i] = 1.4 + Math.random() * 3.0;
    phases[i] = Math.random() * Math.PI * 2;

    const picked = palettePool[i % palettePool.length];
    colors[i3] = picked.r;
    colors[i3 + 1] = picked.g;
    colors[i3 + 2] = picked.b;
  }

  particleGeo.setAttribute('position', new THREE.BufferAttribute(dummyPositions, 3));
  particleGeo.setAttribute('aScatterPos', new THREE.BufferAttribute(scatterPositions, 3));
  particleGeo.setAttribute('aConvergePos', new THREE.BufferAttribute(convergePositions, 3));
  particleGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  particleGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  disposables.push(particleGeo);

  const particleMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uConverge: { value: 0 },
      uExpand: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    },
    vertexShader: PARTICLE_VERTEX_SHADER,
    fragmentShader: PARTICLE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(particleMat);

  const particleSystem = new THREE.Points(particleGeo, particleMat);
  particleSystem.frustumCulled = false;
  scene.add(particleSystem);

  // Post-processing (Light Bloom only on capable GPU desktops/tablets)
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  const useBloom = !isSoftwareGl && !isMobile;

  if (useBloom) {
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.52, 0.45, 0.72);
    composer.addPass(bloomPass);
  } else {
    // Pre-compile shaders cleanly on non-software-GL when skipping composer
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
  }

  // Handle WebGL context loss/restoration
  let contextLost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    onWebGLUnavailable();
  };
  const onContextRestored = () => {
    contextLost = false;
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  // Responsive resize
  const handleResize = () => {
    if (disposed) return;
    width = Math.max(container.clientWidth, window.innerWidth, 320);
    height = Math.max(container.clientHeight, window.innerHeight, 320);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    if (composer) composer.setSize(width, height);
    if (bloomPass) bloomPass.resolution.set(width, height);
  };
  window.addEventListener('resize', handleResize);

  // Animation timeline (0 -> 5.2s)
  const clock = new THREE.Clock();
  let frameId = 0;
  let disposed = false;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    if (!sync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  const renderFrame = () => {
    if (disposed || contextLost) return;

    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    if (onStageProgress) {
      onStageProgress(elapsed);
    }

    // Scene choreography factors
    // Scene 1 (0.0 -> 1.3s): Fibres shoot & illuminate
    const reveal = THREE.MathUtils.clamp(elapsed / 1.45, 0.08, 1.0);
    // Scene 2 (1.1 -> 2.6s): Particles & halo converge at center
    const converge = THREE.MathUtils.smoothstep(elapsed, 0.9, 2.35);
    // Scene 4 (4.0 -> 5.2s): Expand forward into HomePage
    const expand = THREE.MathUtils.smoothstep(elapsed, 3.95, 5.15);

    for (let i = 0; i < fibreMaterials.length; i++) {
      const mat = fibreMaterials[i];
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uReveal.value = reveal;
      mat.uniforms.uOpacity.value = 1.0 - expand * 0.9;
    }

    particleMat.uniforms.uTime.value = elapsed;
    particleMat.uniforms.uConverge.value = converge;
    particleMat.uniforms.uExpand.value = expand;

    // Gentle orbital motion of 3D fibre structure
    fibreGroup.rotation.z = elapsed * 0.12;
    fibreGroup.rotation.y = Math.sin(elapsed * 0.4) * 0.14;
    const expansionScale = 1.0 + expand * 1.45;
    fibreGroup.scale.setScalar(expansionScale);

    // Geometric halo reveal in Scene 2 -> fade in Scene 4
    const haloAlpha = THREE.MathUtils.smoothstep(elapsed, 1.15, 1.95) * (1.0 - expand);
    outerRingMat.opacity = haloAlpha * 0.65;
    innerGeoMat.opacity = haloAlpha * 0.45;
    haloGroup.rotation.z = elapsed * 0.18;
    haloGroup.scale.setScalar(0.85 + converge * 0.18 + expand * 1.6);

    // Smooth damped camera push-in through scenes
    const targetZ = 13.5 - converge * 3.2 - expand * 7.2;
    const targetY = 0.4 - converge * 0.4;
    _targetCamPos.set(Math.sin(elapsed * 0.55) * 0.35 * (1 - expand), targetY, targetZ);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 4.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 4.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 3.6, delta);
    camera.lookAt(_lookAtCenter);

    if (composer && !isSoftwareGl) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }

    if (isSoftwareGl) {
      afterDraw(renderFrame);
    } else {
      frameId = window.requestAnimationFrame(renderFrame);
    }
  };

  if (isSoftwareGl) {
    renderFrame();
  } else {
    frameId = window.requestAnimationFrame(renderFrame);
  }

  return {
    dispose: () => {
      if (disposed) return;
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      for (const item of disposables) {
        item.dispose();
      }
      if (composer) {
        composer.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
