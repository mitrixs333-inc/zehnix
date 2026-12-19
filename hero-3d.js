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
  renderer.toneMappingExposure = 1.24;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 5.25);

  // Balanced frontal + rim studio lighting so platinum #EDE7F6 reads true AT REST
  scene.add(new THREE.HemisphereLight(0xfaf7ff, 0x18102c, 1.35));

  const frontKey = new THREE.DirectionalLight(0xf7f4ff, 2.2);
  frontKey.position.set(0.6, 1.8, 5.8);
  scene.add(frontKey);

  const topRightSpec = new THREE.DirectionalLight(0xffffff, 1.45);
  topRightSpec.position.set(3.6, 4.2, 4.4);
  scene.add(topRightSpec);

  const fillLeft = new THREE.DirectionalLight(0xd8ccf9, 0.95);
  fillLeft.position.set(-4.2, 1.2, 3.4);
  scene.add(fillLeft);

  const accentLight = new THREE.PointLight(0x7c3aed, 12, 12, 1.5);
  accentLight.position.set(-2.4, -1.8, 2.8);
  scene.add(accentLight);

  const rimLight = new THREE.PointLight(0x14b8a6, 11, 12, 1.5);
  rimLight.position.set(2.8, 2.2, -2.5);
  scene.add(rimLight);

  // Procedural studio softbox environment (frontal panel keeps Z bright straight-on!)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1c1430);
  const panelGeo = new THREE.PlaneGeometry(9, 9);

  // Main frontal softbox directly behind camera so front bevels & face reflect crisp platinum
  const pFront = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xf4effc }));
  pFront.position.set(0, 1.2, 6.2);
  pFront.lookAt(0, 0, 0);
  envScene.add(pFront);

  // Upper-right specular accent panel
  const pSpec = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  pSpec.position.set(5.5, 5.5, 3.5);
  pSpec.lookAt(0, 0, 0);
  envScene.add(pSpec);

  // Left violet bounce panel
  const pViolet = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x7c3aed }));
  pViolet.position.set(-6, -2, 3);
  pViolet.lookAt(0, 0, 0);
  envScene.add(pViolet);

  // Rear teal rim panel
  const pTeal = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x14b8a6 }));
  pTeal.position.set(4, 2, -6);
  pTeal.lookAt(0, 0, 0);
  envScene.add(pTeal);

  const envRT = pmrem.fromScene(envScene, 0.045);
  scene.environment = envRT.texture;
  pmrem.dispose();

  // Subtle floating dust particles around the wide orbital rings
  const pCount = 68;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const r = 1.95 + Math.random() * 1.15;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    pPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    pPos[i * 3 + 2] = r * Math.cos(phi) * 0.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xa78bfa,
    size: 0.028,
    transparent: true,
    opacity: 0.48,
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
    opts.modelUrl || '/assets/z_core_hero_v5.glb',
    (gltf) => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.78 / maxDim;
      root.scale.setScalar(scale);
      root.position.sub(center.multiplyScalar(scale));

      root.traverse((child) => {
        if (!child.isMesh) return;
        const n = (child.name || '').toLowerCase();
        if (n.includes('halo_outer')) haloOuter = child;
        if (n.includes('halo_accent')) haloAccent = child;
        if (n.includes('z_prism')) prismMesh = child;

        if (child.material && child.material.isMeshStandardMaterial) {
          var matName = (child.material.name || '').toLowerCase();
          var key = matName + ' ' + n + ' ' + ((child.parent && child.parent.name) || '').toLowerCase();

          if (key.includes('platinum') && !key.includes('obsidian')) {
            // Match exact original #EDE7F6 brand platinum — zero grey tint from any angle
            child.material.color.set(0xede7f6);
            child.material.metalness = 0.04;
            child.material.roughness = 0.42;
            child.material.emissive.set(0xede7f6);
            child.material.emissiveIntensity = 0.50;
            child.material.envMapIntensity = 0.65;
          } else if (key.includes('obsidian_frame')) {
            // Exact #0B0713 obsidian backing inside the upper cutout window
            child.material.color.set(0x0b0713);
            child.material.metalness = 0.2;
            child.material.roughness = 0.45;
            child.material.emissive.set(0x0b0713);
            child.material.emissiveIntensity = 0.15;
          } else if (key.includes('lavender_slash') || key.includes('z_slash')) {
            child.material.color.set(0xc4b5fd);
            child.material.emissive.set(0xc4b5fd);
            child.material.emissiveIntensity = 0.92;
            child.material.metalness = 0.05;
            child.material.roughness = 0.22;
          } else if (key.includes('violet_core') || key.includes('z_prism')) {
            child.material.color.set(0x8b5cf6);
            child.material.emissive.set(0x7c3aed);
            child.material.emissiveIntensity = 0.95;
            child.material.metalness = 0.15;
            child.material.roughness = 0.20;
          } else {
            child.material.envMapIntensity = 1.2;
          }
        }
      });

      pivot.add(root);
      pivot.rotation.set(0.05, -0.14, 0.0);
      loaded = true;
      container.classList.add('is-ready');
      if (fallbackEl) fallbackEl.classList.add('is-hidden');
    },
    undefined,
    () => {
      container.classList.remove('is-ready');
    }
  );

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

  // Subtle pointer follow + direct touch/mouse drag-to-tilt with spring return
  let baseRX = 0.04;
  let baseRY = -0.14;
  let followRX = 0;
  let followRY = 0;
  let dragRX = 0;
  let dragRY = 0;
  let currRX = baseRX;
  let currRY = baseRY;
  let scrollProgress = 0;

  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let dragStartRX = 0;
  let dragStartRY = 0;

  const hitArea = container.parentElement || container;
  hitArea.style.cursor = 'grab';

  const onDown = (e) => {
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    dragStartRX = dragRX;
    dragStartRY = dragRY;
    hitArea.style.cursor = 'grabbing';
  };

  const onMove = (e) => {
    if (isDragging) {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      dragRY = Math.max(-1.05, Math.min(1.05, dragStartRY + dx * 0.0085));
      dragRX = Math.max(-0.65, Math.min(0.65, dragStartRX + dy * 0.0065));
      return;
    }
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    followRY = nx * 0.28;
    followRX = ny * 0.16;
  };

  const onUp = () => {
    isDragging = false;
    hitArea.style.cursor = 'grab';
  };

  hitArea.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });

  const onScroll = () => {
    const maxH = Math.max(window.innerHeight, 1);
    scrollProgress = Math.min(1.5, Math.max(0, window.scrollY / maxH));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  let inView = true;
  const io = new IntersectionObserver(
    (entries) => { inView = entries[0]?.isIntersecting ?? true; },
    { threshold: 0.02 }
  );
  io.observe(container);

  const targetColor = new THREE.Color(0x7c3aed);
  const currColor = new THREE.Color(0x7c3aed);

  let rafId = 0;
  const clock = new THREE.Clock();

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!inView || document.hidden) return;

    const t = clock.getElapsedTime();

    if (!isDragging) {
      dragRX *= 0.94;
      dragRY *= 0.94;
    }

    const goalRX = baseRX + followRX + dragRX + Math.sin(t * 0.72) * 0.04 + scrollProgress * 0.22;
    const goalRY = baseRY + followRY + dragRY + Math.sin(t * 0.45) * 0.10 + scrollProgress * 0.45;
    currRX += (goalRX - currRX) * 0.09;
    currRY += (goalRY - currRY) * 0.09;

    pivot.rotation.x = currRX;
    pivot.rotation.y = currRY;
    pivot.position.y = Math.sin(t * 0.9) * 0.055 - scrollProgress * 0.24;

    if (haloOuter) haloOuter.rotation.z = t * 0.16;
    if (haloAccent) haloAccent.rotation.z = -t * 0.24;
    particles.rotation.y = t * 0.03 + scrollProgress * 0.2;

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
      hitArea.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('scroll', onScroll);
      envRT.dispose();
      renderer.dispose();
    }
  };
}
