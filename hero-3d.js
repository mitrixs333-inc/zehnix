import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function initHero3D(container, fallbackEl, opts = {}) {
  if (!container) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 5.4);

  // Subtle ambient + dramatic obsidian studio rim lighting
  const hemi = new THREE.HemisphereLight(0xf3eeff, 0x120a22, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
  keyLight.position.set(3.5, 4.2, 4.8);
  scene.add(keyLight);

  const accentLight = new THREE.PointLight(0x8b5cf6, 18, 12, 1.5);
  accentLight.position.set(-2.6, -1.6, 2.8);
  scene.add(accentLight);

  const rimLight = new THREE.PointLight(0x14b8a6, 12, 12, 1.5);
  rimLight.position.set(2.8, 2.4, -2.5);
  scene.add(rimLight);

  // Build tiny procedural environment reflection texture (zero external HDR file)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0713);
  const panelGeo = new THREE.PlaneGeometry(8, 8);
  const p1 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xe6dfff }));
  p1.position.set(5, 6, 4);
  p1.lookAt(0, 0, 0);
  envScene.add(p1);
  const p2 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x6d28d9 }));
  p2.position.set(-6, -3, 3);
  p2.lookAt(0, 0, 0);
  envScene.add(p2);
  const p3 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x14b8a6 }));
  p3.position.set(4, 2, -6);
  p3.lookAt(0, 0, 0);
  envScene.add(p3);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  // Ambient micro star/particle halo
  const pCount = 90;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const r = 1.85 + Math.random() * 1.45;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    pPos[i * 3 + 2] = r * Math.cos(phi) * 0.65;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xa78bfa,
    size: 0.032,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  const pivot = new THREE.Group();
  scene.add(pivot);

  let haloOuter = null;
  let haloAccent = null;
  let prismMesh = null;
  let loaded = false;

  const loader = new GLTFLoader();
  loader.load(
    opts.modelUrl || '/assets/z_core_hero.glb',
    (gltf) => {
      const root = gltf.scene;
      // Compute bounding box & center cleanly
      const box = new THREE.Box3().setFromObject(root);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.75 / maxDim;
      root.scale.setScalar(scale);
      root.position.sub(center.multiplyScalar(scale));

      root.traverse((child) => {
        if (!child.isMesh) return;
        const n = (child.name || '').toLowerCase();
        if (n.includes('halo_outer')) haloOuter = child;
        if (n.includes('halo_accent')) haloAccent = child;
        if (n.includes('z_prism')) prismMesh = child;
        if (child.material && child.material.isMeshStandardMaterial) {
          child.material.envMapIntensity = 1.25;
        }
      });

      pivot.add(root);
      // Slight heroic presentation tilt
      pivot.rotation.set(0.14, -0.26, 0.0);
      loaded = true;
      container.classList.add('is-ready');
      if (fallbackEl) fallbackEl.classList.add('is-hidden');
    },
    undefined,
    () => {
      // Fail gracefully to crisp static SVG
      container.classList.remove('is-ready');
    }
  );

  // Resize observer
  function resize() {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // Pointer & scroll reactivity
  let targetRX = 0.12;
  let targetRY = -0.24;
  let currRX = targetRX;
  let currRY = targetRY;
  let scrollProgress = 0;

  const onPointerMove = (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    targetRY = -0.22 + nx * 0.42;
    targetRX = 0.1 + ny * 0.28;
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  const onScroll = () => {
    const maxH = Math.max(window.innerHeight, 1);
    scrollProgress = Math.min(1.5, Math.max(0, window.scrollY / maxH));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Pause rendering when hero is off-screen or tab hidden
  let inView = true;
  const io = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 }
  );
  io.observe(container);

  const targetColor = new THREE.Color(0x8b5cf6);
  const currColor = new THREE.Color(0x8b5cf6);

  let rafId = 0;
  const clock = new THREE.Clock();

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!inView || document.hidden) return;

    const t = clock.getElapsedTime();
    currRX += (targetRX - currRX) * 0.06;
    currRY += (targetRY - currRY) * 0.06;

    pivot.rotation.x = currRX + Math.sin(t * 0.7) * 0.045 + scrollProgress * 0.35;
    pivot.rotation.y = currRY + Math.cos(t * 0.52) * 0.09 + scrollProgress * 0.65;
    pivot.position.y = Math.sin(t * 0.85) * 0.08 - scrollProgress * 0.35;

    if (haloOuter) haloOuter.rotation.z = t * 0.18;
    if (haloAccent) haloAccent.rotation.z = -t * 0.28;
    particles.rotation.y = t * 0.035 + scrollProgress * 0.3;
    particles.rotation.x = Math.sin(t * 0.2) * 0.08;

    currColor.lerp(targetColor, 0.08);
    accentLight.color.copy(currColor);
    pMat.color.copy(currColor);
    if (prismMesh && prismMesh.material && prismMesh.material.emissive) {
      prismMesh.material.emissive.copy(currColor);
    }

    if (loaded) {
      renderer.render(scene, camera);
    }
  }
  animate();

  return {
    setAccent(hex) {
      if (hex) targetColor.set(hex);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      envRT.dispose();
      renderer.dispose();
    }
  };
}
