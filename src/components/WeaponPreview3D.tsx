import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ArrowType } from '../game/types';
import { ARROW_SPECS, buildArrowMesh, buildBowRig } from '../game/weapons';

interface WeaponPreview3DProps {
  arrowType: ArrowType;
}

const BOW_WOOD_BY_TYPE: Record<ArrowType, number> = {
  [ArrowType.NORMAL]: 0x6f4321,
  [ArrowType.FIRE]: 0x5c2314,
  [ArrowType.ICE]: 0x264b6e,
  [ArrowType.ELECTRIC]: 0x1a3b4d,
  [ArrowType.EXPLOSIVE]: 0x3b221e,
  [ArrowType.POISON]: 0x2b4523,
  [ArrowType.HEAVY]: 0x2e2c2a,
  [ArrowType.DOUBLE]: 0x5e4120,
  [ArrowType.TRIPLE]: 0x6b4d1e,
  [ArrowType.FIVE_SPREAD]: 0x541a24,
  [ArrowType.RAPID]: 0x4f3e19,
  [ArrowType.PIERCING]: 0x18324f,
  [ArrowType.HOMING]: 0x361c4d,
  [ArrowType.EMPEROR]: 0x140d0a,
  [ArrowType.RAINBOW]: 0x3b1e54,
  [ArrowType.KNIFE]: 0x3f1d1d,
  [ArrowType.BULLET]: 0x453512,
  [ArrowType.SWORD]: 0x1e293b,
  [ArrowType.BOMB]: 0x261f1d,
  [ArrowType.DYNAMITE]: 0x5c1818,
  [ArrowType.AXE]: 0x3d2212,
  [ArrowType.DRAGON]: 0x450a0a,
  [ArrowType.LASER]: 0x0f172a,
  [ArrowType.SHADOW]: 0x1e1033,
  [ArrowType.COSMIC]: 0x172554,
  [ArrowType.GOD]: 0x140f0a,
  [ArrowType.SNIPER]: 0x0f172a,
  [ArrowType.ROCKET]: 0x450a0a,
  [ArrowType.ACID]: 0x1a2e05,
  [ArrowType.THUNDER]: 0x172554,
  [ArrowType.GOLDEN_DRAGON]: 0x261404,
  [ArrowType.PLASMA]: 0x083344,
  [ArrowType.HELLFIRE]: 0x450a0a,
  [ArrowType.CURSED]: 0x2e1065,
  [ArrowType.DIVINE_LASER]: 0x1e293b,
  [ArrowType.ULTIMATE_DRAGON]: 0x09070d,
  [ArrowType.WIND_BLADE]: 0x064e3b,
  [ArrowType.MAGMA]: 0x450a0a,
  [ArrowType.GLACIER]: 0x0c4a6e,
  [ArrowType.SOUL_REAPER]: 0x1f0a36,
  [ArrowType.SANDSTORM]: 0x451a03,
  [ArrowType.AQUA_TRIDENT]: 0x083344,
  [ArrowType.BLACK_HOLE]: 0x070412,
  [ArrowType.INFINITY_GOD]: 0x171426,
};

const BOW_TRIM_BY_TYPE: Record<ArrowType, number> = {
  [ArrowType.NORMAL]: 0xd9a841,
  [ArrowType.FIRE]: 0xff7b29,
  [ArrowType.ICE]: 0x67e8f9,
  [ArrowType.ELECTRIC]: 0x45f3ff,
  [ArrowType.EXPLOSIVE]: 0xff4b3a,
  [ArrowType.POISON]: 0x84cc16,
  [ArrowType.HEAVY]: 0xb8b2a6,
  [ArrowType.DOUBLE]: 0xf5d08a,
  [ArrowType.TRIPLE]: 0xf5c956,
  [ArrowType.FIVE_SPREAD]: 0xf43f5e,
  [ArrowType.RAPID]: 0xfde047,
  [ArrowType.PIERCING]: 0x38bdf8,
  [ArrowType.HOMING]: 0xc084fc,
  [ArrowType.EMPEROR]: 0xffd700,
  [ArrowType.RAINBOW]: 0xf472b6,
  [ArrowType.KNIFE]: 0xe2e8f0,
  [ArrowType.BULLET]: 0xfacc15,
  [ArrowType.SWORD]: 0x60a5fa,
  [ArrowType.BOMB]: 0xff5a1f,
  [ArrowType.DYNAMITE]: 0xef4444,
  [ArrowType.AXE]: 0xf97316,
  [ArrowType.DRAGON]: 0xff5a1f,
  [ArrowType.LASER]: 0x22d3ee,
  [ArrowType.SHADOW]: 0xc084fc,
  [ArrowType.COSMIC]: 0x38bdf8,
  [ArrowType.GOD]: 0xffd700,
  [ArrowType.SNIPER]: 0x38bdf8,
  [ArrowType.ROCKET]: 0xf97316,
  [ArrowType.ACID]: 0xa3e635,
  [ArrowType.THUNDER]: 0xfde047,
  [ArrowType.GOLDEN_DRAGON]: 0xffd700,
  [ArrowType.PLASMA]: 0x22d3ee,
  [ArrowType.HELLFIRE]: 0xff5a1f,
  [ArrowType.CURSED]: 0xc084fc,
  [ArrowType.DIVINE_LASER]: 0xfef08a,
  [ArrowType.ULTIMATE_DRAGON]: 0xff2d55,
  [ArrowType.WIND_BLADE]: 0x34d399,
  [ArrowType.MAGMA]: 0xff4500,
  [ArrowType.GLACIER]: 0x7dd3fc,
  [ArrowType.SOUL_REAPER]: 0xe879f9,
  [ArrowType.SANDSTORM]: 0xfbbf24,
  [ArrowType.AQUA_TRIDENT]: 0x22d3ee,
  [ArrowType.BLACK_HOLE]: 0xa855f7,
  [ArrowType.INFINITY_GOD]: 0xffd700,
};

export const WeaponPreview3D: React.FC<WeaponPreview3DProps> = ({ arrowType }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }

    const w = Math.max(240, el.clientWidth || 320);
    const h = Math.max(190, el.clientHeight || 240);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 30);
    camera.position.set(0, 0.35, 3.1);
    camera.lookAt(0, 0, 0);

    // Dramatic forge three-point spotlighting tinted by weapon element
    const spec = ARROW_SPECS[arrowType];
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 3.0);
    keyLight.position.set(3.2, 4.2, 4.2);
    scene.add(keyLight);

    const fillLight = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 1.1);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(spec.color, 3.8, 12);
    rimLight.position.set(-2.4, 1.4, -1.5);
    scene.add(rimLight);

    // Glowing forge pedestal ring
    const ringGeo = new THREE.TorusGeometry(0.95, 0.022, 12, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: 0.78,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.82;
    scene.add(ring);

    // Real composite 3D bow + nocked arrow(s) OR oversized standalone weapon showcase
    const displayGroup = new THREE.Group();
    const standalone =
      arrowType === ArrowType.KNIFE ||
      arrowType === ArrowType.BULLET ||
      arrowType === ArrowType.SWORD ||
      arrowType === ArrowType.BOMB ||
      arrowType === ArrowType.DYNAMITE ||
      arrowType === ArrowType.AXE;
    const extraMeshes: THREE.Object3D[] = [];

    if (standalone) {
      const heroModel = buildArrowMesh(arrowType, arrowType === ArrowType.BOMB || arrowType === ArrowType.DYNAMITE ? 2.1 : 1.75);
      displayGroup.add(heroModel);
      extraMeshes.push(heroModel);
    } else {
      const bowRig = buildBowRig(BOW_WOOD_BY_TYPE[arrowType], BOW_TRIM_BY_TYPE[arrowType], 1.15);
      bowRig.setArrowType(arrowType);
      bowRig.updateDraw(0.45);
      bowRig.group.position.set(-0.08, 0.04, 0);
      displayGroup.add(bowRig.group);

      const extraAngles =
        arrowType === ArrowType.FIVE_SPREAD || arrowType === ArrowType.GOD
          ? [-0.28, -0.14, 0.14, 0.28]
          : arrowType === ArrowType.TRIPLE ||
              arrowType === ArrowType.EMPEROR ||
              arrowType === ArrowType.RAINBOW ||
              arrowType === ArrowType.DRAGON ||
              arrowType === ArrowType.COSMIC
            ? [-0.19, 0.19]
            : arrowType === ArrowType.DOUBLE ||
                arrowType === ArrowType.LASER ||
                arrowType === ArrowType.SHADOW
              ? [0.12]
              : [];
      for (const ang of extraAngles) {
        const extra = buildArrowMesh(arrowType, 1.15);
        extra.position.set(0.18, ang * 0.8, 0);
        extra.rotation.z = ang;
        displayGroup.add(extra);
        extraMeshes.push(extra);
      }
    }

    displayGroup.rotation.z = standalone ? 0.18 : 0.22;
    scene.add(displayGroup);

    const onResize = () => {
      if (!renderer || !el) return;
      const nw = Math.max(200, el.clientWidth || 320);
      const nh = Math.max(160, el.clientHeight || 240);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let frame = 0;
    const start = performance.now();
    const animate = () => {
      if (disposed || !renderer) return;
      const t = (performance.now() - start) * 0.001;
      displayGroup.rotation.y = t * 0.65;
      displayGroup.position.y = Math.sin(t * 2.0) * 0.08;
      ring.rotation.z = t * 0.3;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const m = obj as THREE.Mesh;
          if (m.geometry) geos.add(m.geometry);
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((mm) => mats.add(mm));
          else if (mat) mats.add(mat);
        }
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      extraMeshes.length = 0;
      renderer?.dispose();
    };
  }, [arrowType]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-h-[200px]"
      aria-label={`${ARROW_SPECS[arrowType].label} 3D preview`}
    />
  );
};
