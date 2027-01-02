import * as THREE from 'three';
import { LevelDef, PlatformDef } from './types';
import { ProceduralTextureSet } from './textures';

export interface BuiltEnvironment {
  group: THREE.Group;
  platformGroups: THREE.Group[];
  shieldGroups: THREE.Group[];
  trapGroups: THREE.Group[];
  ventMeshes: THREE.Mesh[];
  clouds: THREE.Group[];
  lavaMesh: THREE.Mesh | null;
  floatingRocks: Array<{ mesh: THREE.Object3D; baseY: number; phase: number; speed: number }>;
  flickerLights: Array<{ light: THREE.PointLight; base: number; phase: number }>;
  dispose: () => void;
}

function makeSkyDome(topHex: string, bottomHex: string): THREE.Mesh {
  const geo = new THREE.SphereGeometry(120, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(topHex) },
      bottomColor: { value: new THREE.Color(bottomHex) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = smoothstep(-0.18, 0.72, h);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function makeCloudCluster(colorHex: number, scale: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.96,
    metalness: 0,
    transparent: true,
    opacity: 0.88,
  });
  const puffs: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.9],
    [1.6, -0.25, 0.2, 1.4],
    [-1.6, -0.2, -0.2, 1.45],
    [0.7, 0.55, -0.35, 1.2],
    [-0.7, 0.45, 0.35, 1.1],
  ];
  for (const [px, py, pz, r] of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
    m.position.set(px, py, pz);
    m.scale.set(1.25, 0.65, 0.9);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function makePineTree(leafColor: number, snowCap = false): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x543822, roughness: 0.9 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.85, flatShading: true });
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.7 - i * 0.38, 2.2 - i * 0.2, 7), leafMat);
    cone.position.y = 2.6 + i * 1.25;
    cone.castShadow = true;
    g.add(cone);

    if (snowCap) {
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(1.3 - i * 0.3, 0.8, 7),
        new THREE.MeshStandardMaterial({ color: 0xedf6fc, roughness: 0.78, flatShading: true })
      );
      cap.position.y = 3.25 + i * 1.25;
      g.add(cap);
    }
  }
  return g;
}

function makeBrazier(flameColor = 0xff7b22): { group: THREE.Group; light: THREE.PointLight } {
  const g = new THREE.Group();
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0x3b3533, roughness: 0.45, metalness: 0.78 });
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.35, 8), bowlMat);
  stand.position.y = 0.675;
  g.add(stand);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.26, 0.35, 8), bowlMat);
  bowl.position.y = 1.45;
  g.add(bowl);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.78, 6),
    new THREE.MeshBasicMaterial({ color: flameColor })
  );
  flame.position.y = 1.92;
  g.add(flame);

  const light = new THREE.PointLight(flameColor, 5, 14, 1.6);
  light.position.y = 2.2;
  g.add(light);

  return { group: g, light };
}

function makeTargetProp(targetTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4527, roughness: 0.85 });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), woodMat);
  postL.position.set(-0.32, 0.85, -0.15);
  postL.rotation.z = -0.12;
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), woodMat);
  postR.position.set(0.32, 0.85, -0.15);
  postR.rotation.z = 0.12;
  const postB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), woodMat);
  postB.position.set(0, 0.8, 0.45);
  postB.rotation.x = -0.35;
  g.add(postL, postR, postB);

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.16, 18),
    [
      new THREE.MeshStandardMaterial({ color: 0x6d5232, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: 0x6d5232, roughness: 0.9 }),
    ]
  );
  disc.position.set(0, 1.35, 0);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);
  return g;
}

function makeCastleTower(stoneTex: THREE.CanvasTexture, bannerColor: number): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.84, metalness: 0.05 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 16, 10), stoneMat);
  body.position.y = 8;
  body.receiveShadow = true;
  g.add(body);

  const topRim = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.6, 1.2, 10), stoneMat);
  topRim.position.y = 16.4;
  g.add(topRim);

  // Battlements
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.75), stoneMat);
    merlon.position.set(Math.cos(a) * 2.5, 17.5, Math.sin(a) * 2.5);
    merlon.rotation.y = -a;
    g.add(merlon);
  }

  // Banner flag
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 3.4, 0.08),
    new THREE.MeshStandardMaterial({ color: bannerColor, roughness: 0.8 })
  );
  banner.position.set(0, 12.2, 2.75);
  g.add(banner);
  return g;
}

function getPlatformMaterial(style: PlatformDef['style'], tex: ProceduralTextureSet): THREE.MeshStandardMaterial {
  switch (style) {
    case 'wood':
      return new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.82, metalness: 0.04 });
    case 'grass':
      return new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.9, metalness: 0.02 });
    case 'sand':
      return new THREE.MeshStandardMaterial({ map: tex.sand, roughness: 0.88, metalness: 0.02 });
    case 'ice':
      return new THREE.MeshStandardMaterial({ map: tex.ice, roughness: 0.22, metalness: 0.12 });
    case 'temple':
      return new THREE.MeshStandardMaterial({ map: tex.temple, roughness: 0.72, metalness: 0.15 });
    case 'obsidian':
      return new THREE.MeshStandardMaterial({ map: tex.obsidian, roughness: 0.42, metalness: 0.35 });
    case 'marble':
      return new THREE.MeshStandardMaterial({ map: tex.marble, roughness: 0.3, metalness: 0.18 });
    case 'stone':
    default:
      return new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.82, metalness: 0.06 });
  }
}

export function buildArenaEnvironment(level: LevelDef, tex: ProceduralTextureSet): BuiltEnvironment {
  const group = new THREE.Group();
  const platformGroups: THREE.Group[] = [];
  const shieldGroups: THREE.Group[] = [];
  const trapGroups: THREE.Group[] = [];
  const ventMeshes: THREE.Mesh[] = [];
  const clouds: THREE.Group[] = [];
  const flickerLights: Array<{ light: THREE.PointLight; base: number; phase: number }> = [];
  const floatingRocks: Array<{ mesh: THREE.Object3D; baseY: number; phase: number; speed: number }> = [];
  let lavaMesh: THREE.Mesh | null = null;

  // 1. Procedural gradient sky dome
  group.add(makeSkyDome(level.skyTop, level.skyBottom));

  // 2. Build playable platforms pivoted at (p.x, p.y, p.z) so moving platforms translate cleanly
  for (let i = 0; i < level.platforms.length; i++) {
    const p = level.platforms[i];
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, p.y, p.z);
    const topMat = getPlatformMaterial(p.style, tex);

    // Main solid platform deck
    const deckGeo = new THREE.BoxGeometry(p.width, p.height, p.depth);
    const deck = new THREE.Mesh(deckGeo, topMat);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pGroup.add(deck);

    // Crisp rim trim strip on top edges (golden sheen on moving platforms)
    const isMoving = Boolean(p.move);
    const trimColor = isMoving
      ? 0xe8b948
      : p.style === 'wood'
        ? 0x4b2f19
        : p.style === 'temple' || p.style === 'marble'
          ? 0xd4a64a
          : p.style === 'ice'
            ? 0xe8f6ff
            : p.style === 'obsidian'
              ? 0xff5a22
              : p.style === 'grass'
                ? 0x4c7a30
                : 0x625d58;

    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(p.width + 0.22, 0.16, p.depth + 0.22),
      new THREE.MeshStandardMaterial({
        color: trimColor,
        roughness: isMoving || p.style === 'temple' || p.style === 'marble' ? 0.28 : 0.72,
        metalness: isMoving || p.style === 'temple' || p.style === 'marble' ? 0.78 : 0.1,
        emissive: p.style === 'obsidian' ? 0xff3c00 : isMoving ? 0x6b470c : 0x000000,
        emissiveIntensity: p.style === 'obsidian' ? 0.45 : isMoving ? 0.35 : 0,
      })
    );
    rim.position.set(0, p.height * 0.5 - 0.08, 0);
    rim.receiveShadow = true;
    pGroup.add(rim);

    // Support pillars or tapered floating rock island underside
    if (level.biome === 'towers' || level.biome === 'training') {
      const legMat = new THREE.MeshStandardMaterial({ color: 0x4f321b, roughness: 0.88 });
      for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 16, 7), legMat);
        leg.position.set(sx * (p.width * 0.38), -p.height * 0.5 - 8, -0.8);
        pGroup.add(leg);
      }
    } else {
      const rockColor =
        p.style === 'obsidian'
          ? 0x262024
          : p.style === 'ice'
            ? 0x8fb8d6
            : p.style === 'sand'
              ? 0xa87643
              : p.style === 'temple'
                ? 0x7d6b4e
                : 0x56534f;
      const under = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(p.width, p.depth) * 0.54, isMoving ? 3.1 : 4.8 + (i % 2) * 1.4, 7),
        new THREE.MeshStandardMaterial({ color: rockColor, roughness: 0.92, flatShading: true })
      );
      under.position.set(0, -p.height * 0.5 - (isMoving ? 1.5 : 2.35 + (i % 2) * 0.65), 0);
      under.rotation.x = Math.PI;
      under.scale.set(p.width / Math.max(p.width, p.depth), 1, p.depth / Math.max(p.width, p.depth));
      pGroup.add(under);
    }

    if (p.lavaVent) {
      const ventGeo = new THREE.CylinderGeometry(0.95, 1.15, 0.22, 12);
      const ventMat = new THREE.MeshStandardMaterial({
        color: 0x3b1a14,
        emissive: 0xff4500,
        emissiveIntensity: 0.65,
        roughness: 0.45,
      });
      const vent = new THREE.Mesh(ventGeo, ventMat);
      vent.position.set(0, p.height * 0.5 + 0.05, 0);
      pGroup.add(vent);
      ventMeshes.push(vent);
    }

    platformGroups.push(pGroup);
    group.add(pGroup);
  }

  // 2b. Wooden shields / defensive barricades (Castle Defense)
  if (level.shields) {
    const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.8 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x5c6370, roughness: 0.35, metalness: 0.82 });
    for (const sDef of level.shields) {
      const sg = new THREE.Group();
      sg.position.set(sDef.x, sDef.y, 0);

      const board = new THREE.Mesh(new THREE.BoxGeometry(sDef.width, sDef.height, 2.2), woodMat);
      board.castShadow = true;
      board.receiveShadow = true;
      sg.add(board);

      // Iron cross straps & top spikes for medieval barricade silhouette
      for (const ry of [-0.55, 0, 0.55]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(sDef.width + 0.08, 0.14, 2.28), ironMat);
        strap.position.y = ry;
        sg.add(strap);
      }
      for (const sz of [-0.75, 0, 0.75]) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 5), ironMat);
        spike.position.set(0, sDef.height * 0.5 + 0.18, sz);
        sg.add(spike);
      }

      shieldGroups.push(sg);
      group.add(sg);
    }
  }

  // 2c. Moving arena traps (rotating blades, fire orbs, and spike hazards)
  if (level.traps) {
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb88635, roughness: 0.32, metalness: 0.82 });
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.28, metalness: 0.88 });
    const fireCoreMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff4500,
      emissiveIntensity: 1.65,
      roughness: 0.22,
      metalness: 0.15,
    });
    const fireRingMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff8c1a,
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.35,
    });
    const bladeSteelMat = new THREE.MeshStandardMaterial({ color: 0xd4dbe4, roughness: 0.22, metalness: 0.92 });
    const spikeIronMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.32, metalness: 0.88 });
    for (const tDef of level.traps) {
      const tg = new THREE.Group();
      tg.position.set(tDef.x, tDef.y, 0);
      const kind = tDef.kind ?? 'blade';

      if (kind === 'fire_orb') {
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(tDef.radius * 0.72, 1), fireCoreMat);
        core.castShadow = true;
        tg.add(core);

        const halo = new THREE.Mesh(new THREE.TorusGeometry(tDef.radius * 0.95, 0.09, 8, 24), fireRingMat);
        tg.add(halo);

        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI * 2) / 6;
          const flare = new THREE.Mesh(new THREE.ConeGeometry(0.16, tDef.radius * 0.65, 5), fireRingMat);
          flare.position.set(Math.cos(ang) * tDef.radius * 0.75, Math.sin(ang) * tDef.radius * 0.75, 0);
          flare.rotation.z = ang - Math.PI / 2;
          tg.add(flare);
        }
      } else if (kind === 'spike') {
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(tDef.radius * 0.68, 0), spikeIronMat);
        core.castShadow = true;
        tg.add(core);

        for (let k = 0; k < 10; k++) {
          const ang = (k * Math.PI * 2) / 10;
          const barb = new THREE.Mesh(new THREE.ConeGeometry(0.14, tDef.radius * 0.88, 4), spikeMat);
          barb.position.set(Math.cos(ang) * tDef.radius * 0.62, Math.sin(ang) * tDef.radius * 0.62, 0);
          barb.rotation.z = ang - Math.PI / 2;
          tg.add(barb);
        }
      } else if (kind === 'electric') {
        const elecCoreMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x22d3ee,
          emissiveIntensity: 1.9,
          roughness: 0.14,
          metalness: 0.35,
        });
        const elecRingMat = new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfde047,
          emissiveIntensity: 1.4,
          roughness: 0.2,
          metalness: 0.5,
        });
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(tDef.radius * 0.65, 1), elecCoreMat);
        tg.add(core);
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(tDef.radius * 0.96, 0.075, 8, 22), elecRingMat);
        tg.add(r1);
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(tDef.radius * 0.88, 0.06, 6, 18), elecCoreMat);
        r2.rotation.x = Math.PI / 2;
        tg.add(r2);
      } else if (kind === 'laser') {
        const laserCoreMat = new THREE.MeshStandardMaterial({
          color: 0xff1744,
          emissive: 0xff1744,
          emissiveIntensity: 2.3,
          roughness: 0.1,
          metalness: 0.6,
        });
        const emitterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.85 });
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(tDef.radius * 0.45, tDef.radius * 0.45, tDef.radius * 0.6, 8), emitterMat);
        hub.rotation.z = Math.PI / 2;
        tg.add(hub);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, tDef.radius * 2.5, 8), laserCoreMat);
        beam.rotation.z = Math.PI / 2;
        tg.add(beam);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(tDef.radius * 0.86, 0.065, 6, 18), laserCoreMat);
        tg.add(ring);
      } else if (kind === 'dark_magic') {
        const darkCoreMat = new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x7e22ce,
          emissiveIntensity: 2.1,
          roughness: 0.15,
          metalness: 0.5,
        });
        const runeRingMat = new THREE.MeshStandardMaterial({
          color: 0xe879f9,
          emissive: 0xc026d3,
          emissiveIntensity: 1.6,
          roughness: 0.2,
          metalness: 0.7,
        });
        const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(tDef.radius * 0.56, 0), darkCoreMat);
        tg.add(orb);
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(tDef.radius * 0.96, 0.065, 6, 6), runeRingMat);
        tg.add(r1);
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(tDef.radius * 0.78, 0.05, 6, 6), runeRingMat);
        r2.rotation.z = Math.PI / 6;
        tg.add(r2);
      } else {
        const core = new THREE.Mesh(new THREE.DodecahedronGeometry(tDef.radius * 0.66, 0), bronzeMat);
        core.castShadow = true;
        tg.add(core);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(tDef.radius * 0.62, 0.08, 6, 18), bladeSteelMat);
        tg.add(ring);

        // Radial saw blades
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI * 2) / 8;
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.22, tDef.radius * 0.86, 4), bladeSteelMat);
          blade.position.set(Math.cos(ang) * tDef.radius * 0.68, Math.sin(ang) * tDef.radius * 0.68, 0);
          blade.rotation.z = ang - Math.PI / 2;
          tg.add(blade);
        }
      }

      trapGroups.push(tg);
      group.add(tg);
    }
  }

  // 3. Drifting atmospheric clouds
  const expansionCloudColors: Partial<Record<string, number>> = {
    monster_forest: 0x24302b,
    skeleton_empire: 0x3b4252,
    venom_valley: 0x274224,
    blood_castle: 0x3d121a,
    monster_apocalypse: 0x301424,
    dragon_mountain: 0x4f2318,
    shadow_realm: 0x1e1633,
    dragon_kingdom: 0x5c2c16,
    dragon_apocalypse: 0x4a1622,
    robot_city: 0x13203d,
    cyber_battlefield: 0x24153d,
    machine_empire: 0x1e293b,
    alien_invasion: 0x183028,
    cyber_apocalypse: 0x2b1024,
    fallen_heaven: 0x3f2e1f,
    chaos_realm: 0x3d1229,
    apocalypse_realm: 0x2b0a1a,
    sky_kingdom: 0x1e3a5f,
    space_battlefield: 0x161233,
    infinite_dragons: 0x3d1824,
    shadow_apocalypse: 0x19122e,
    world_destroyer: 0x2e0b22,
    legendary_arena: 0x3f2d14,
    immortal_kingdom: 0x3d2f18,
    dragon_god_realm: 0x451a03,
    infinite_darkness: 0x0b0f1f,
    final_apocalypse: 0x2a1408,
    sky_kingdom_war: 0xe0f7ff,
    volcano_doom: 0x450a0a,
    frozen_death: 0xdcf2ff,
    cyberpunk_city: 0x160b2e,
    haunted_shadow: 0x140d21,
    desert_apocalypse: 0xe3b87a,
    underwater_atlantis: 0x0f5c6e,
    space_invasion: 0x0b1029,
    multiverse_chaos: 0x2d0e4f,
    ultimate_god_apocalypse: 0x3b0816,
  };
  const cloudColor =
    expansionCloudColors[level.biome] ??
    (level.biome === 'apocalypse' || level.biome === 'demon'
      ? 0x261529
      : level.biome === 'emperor'
        ? 0x3b1f0e
        : level.biome === 'hellfire'
          ? 0x471d18
          : level.biome === 'cursed_forest'
            ? 0x1e3534
            : level.biome === 'lost_kingdom'
              ? 0x1c5c6b
              : level.biome === 'ice_dragon'
                ? 0xe2f4ff
                : level.biome === 'robot'
                  ? 0x172544
                  : level.biome === 'sky_apocalypse'
                    ? 0x5b3d9c
                    : level.biome === 'titan_war'
                      ? 0x6b4d37
                      : level.biome === 'lava' || level.biome === 'titan'
                        ? 0x52312d
                        : level.biome === 'sky'
                          ? 0xffe0c4
                          : level.biome === 'desert'
                            ? 0xf7dfc0
                            : 0xf4f7fa);
  for (let i = 0; i < (level.id >= 41 || level.biome === 'apocalypse' || level.biome === 'emperor' ? 13 : 10); i++) {
    const cloud = makeCloudCluster(cloudColor, 0.85 + Math.random() * 1.15);
    cloud.position.set(-42 + i * 9 + Math.random() * 3, 7 + Math.random() * 11, -18 - Math.random() * 26);
    cloud.userData.speed = 0.35 + Math.random() * 0.55;
    clouds.push(cloud);
    group.add(cloud);
  }

  // 4. Distant panoramic terrain silhouettes (never a bare empty void!)
  const expansionHillColors: Partial<Record<string, number>> = {
    monster_forest: 0x1a2820,
    skeleton_empire: 0x29303b,
    venom_valley: 0x1c3318,
    blood_castle: 0x290c12,
    monster_apocalypse: 0x220c18,
    dragon_mountain: 0x33160e,
    shadow_realm: 0x130d24,
    dragon_kingdom: 0x3d1e0d,
    dragon_apocalypse: 0x2b0a12,
    robot_city: 0x0f172a,
    cyber_battlefield: 0x1a0e30,
    machine_empire: 0x111827,
    alien_invasion: 0x0f261e,
    cyber_apocalypse: 0x210a1a,
    fallen_heaven: 0x2e2114,
    chaos_realm: 0x2b0c1c,
    apocalypse_realm: 0x1d0610,
    sky_kingdom: 0x142c47,
    space_battlefield: 0x0d0924,
    infinite_dragons: 0x290c14,
    shadow_apocalypse: 0x100b21,
    world_destroyer: 0x1d0614,
    legendary_arena: 0x2b1e0a,
    immortal_kingdom: 0x2b200f,
    dragon_god_realm: 0x301202,
    infinite_darkness: 0x070a14,
    final_apocalypse: 0x1f1106,
    sky_kingdom_war: 0x5c8fb8,
    volcano_doom: 0x290707,
    frozen_death: 0xb6dcf2,
    cyberpunk_city: 0x0a0d1c,
    haunted_shadow: 0x0d0914,
    desert_apocalypse: 0xb07438,
    underwater_atlantis: 0x063547,
    space_invasion: 0x070918,
    multiverse_chaos: 0x1a0833,
    ultimate_god_apocalypse: 0x1a040a,
  };
  const hillColor =
    expansionHillColors[level.biome] ??
    (level.biome === 'snow' || level.biome === 'ice_dragon'
      ? 0xd6e9f7
      : level.biome === 'desert'
        ? 0xc4884c
        : level.biome === 'cursed_forest'
          ? 0x162926
          : level.biome === 'lost_kingdom'
            ? 0x0b3f4d
            : level.biome === 'robot'
              ? 0x131d38
              : level.biome === 'demon' || level.biome === 'hellfire'
                ? 0x2b110d
                : level.biome === 'emperor'
                  ? 0x261408
                  : level.biome === 'titan_war'
                    ? 0x443931
                    : level.biome === 'sky_apocalypse'
                      ? 0x3b286b
                      : level.biome === 'apocalypse'
                        ? 0x1a0c1c
                        : level.biome === 'lava' || level.biome === 'titan'
                          ? 0x2a1b1f
                          : level.biome === 'sky'
                            ? 0xf0c9a8
                            : level.biome === 'forest'
                              ? 0x3b6136
                              : 0x5b6b59);

  const hillMat = new THREE.MeshStandardMaterial({ color: hillColor, roughness: 0.94, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const r = 10 + (i % 4) * 5;
    const h = 12 + (i % 5) * 6;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), hillMat);
    peak.position.set(-54 + i * 8.5, -16 + h * 0.32, -32 - (i % 3) * 10);
    group.add(peak);
  }

  // 5. Biome-specific hero landmarks & foreground/background dressing
  if (level.biome === 'training') {
    const t1 = makeTargetProp(tex.target);
    t1.position.set(-1.5, 0, -1.2);
    t1.rotation.y = 0.25;
    const t2 = makeTargetProp(tex.target);
    t2.position.set(1.6, 0, -1.3);
    t2.rotation.y = -0.25;
    group.add(t1, t2);

    // Timber fence rail behind center platform
    const fenceMat = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.85 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 0.2), fenceMat);
    rail.position.set(0, 0.85, -1.7);
    group.add(rail);
    for (let x = -4; x <= 4; x += 2) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.3, 0.24), fenceMat);
      post.position.set(x, 0.65, -1.7);
      group.add(post);
    }

    // Surrounding pines
    for (const [tx, tz, sc] of [[-14, -8, 1.2], [-9, -11, 1.4], [10, -10, 1.35], [15, -7, 1.1]]) {
      const pine = makePineTree(0x3a6b35);
      pine.position.set(tx, -3.5, tz);
      pine.scale.setScalar(sc);
      group.add(pine);
    }
  } else if (level.biome === 'forest') {
    // Lush green meadow floor far beneath the elevated forest ledges
    const meadow = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 120),
      new THREE.MeshStandardMaterial({ map: tex.grass, color: 0x6ca34b, roughness: 0.96, metalness: 0 })
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.set(0, -10.5, -14);
    meadow.receiveShadow = true;
    group.add(meadow);

    // Layered pine grove across background & flanks
    const treeColors = [0x2b6330, 0x3b7d38, 0x4b8f42];
    for (let i = 0; i < 20; i++) {
      const pine = makePineTree(treeColors[i % treeColors.length]);
      const backRow = i >= 10;
      const idx = i % 10;
      pine.position.set(
        -24 + idx * 5.2 + (backRow ? 2.4 : 0),
        -10.5,
        backRow ? -16 - (idx % 3) * 4.5 : -7 - (idx % 3) * 2.8
      );
      pine.scale.setScalar((backRow ? 1.5 : 1.05) + (idx % 3) * 0.32);
      group.add(pine);
    }

    // Mossy boulders & shrubs behind the arena platforms
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c665a, roughness: 0.92, flatShading: true });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x438236, roughness: 0.88, flatShading: true });
    for (const [bx, by, bz, br] of [
      [-11.2, 0.4, -1.5, 0.55],
      [-2.5, 2.0, -1.5, 0.48],
      [6.2, 1.0, -1.5, 0.62],
      [12.6, 2.9, -1.5, 0.54],
    ]) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), bushMat);
      bush.position.set(bx, by, bz);
      bush.scale.set(1.25, 0.82, 0.9);
      bush.castShadow = true;
      group.add(bush);
    }
    for (const [rx, rz, rr] of [[-13, -6, 1.8], [-4, -9, 2.2], [8, -8, 2.0], [16, -6, 1.7]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
      rock.position.set(rx, -9.8, rz);
      rock.scale.set(1.3, 0.7, 1.0);
      group.add(rock);
    }
  } else if (level.biome === 'towers') {
    const towerA = makeCastleTower(tex.stone, 0xb84c27);
    towerA.position.set(-16, -15, -12);
    towerA.scale.setScalar(0.9);
    const towerB = makeCastleTower(tex.stone, 0x2e6eb5);
    towerB.position.set(16, -13, -14);
    group.add(towerA, towerB);
  } else if (level.biome === 'castle' || level.biome === 'sky' || level.biome === 'dark_castle') {
    const isDark = level.biome === 'dark_castle';
    const bannerA = isDark ? 0x8f1d2c : level.biome === 'sky' ? 0x3d78c2 : 0xb0302a;
    const bannerB = isDark ? 0x5c237a : level.biome === 'sky' ? 0xe0b248 : 0x2d5fa3;
    const towerTex = level.biome === 'sky' ? tex.marble : isDark ? tex.obsidian : tex.stone;
    const tL = makeCastleTower(towerTex, bannerA);
    tL.position.set(-16, -14, -14);
    const tM = makeCastleTower(towerTex, bannerB);
    tM.position.set(0, -16, -20);
    tM.scale.setScalar(1.25);
    const tR = makeCastleTower(towerTex, bannerA);
    tR.position.set(17, -13, -14);
    group.add(tL, tM, tR);

    if (isDark) {
      // Eerie pale violet moon behind the dark castle silhouette
      const moon = new THREE.Mesh(
        new THREE.CircleGeometry(6.5, 28),
        new THREE.MeshBasicMaterial({ color: 0xdcc7ff, fog: false })
      );
      moon.position.set(-14, 13, -64);
      group.add(moon);

      // Flickering crimson braziers framing the arena
      for (const brX of [-11.0, 5.0, 12.2]) {
        const br = makeBrazier(0xff384f);
        br.group.position.set(brX, brX === 5.0 ? 1.15 : 0.3, -1.9);
        group.add(br.group);
        flickerLights.push({ light: br.light, base: 7, phase: Math.random() * 6 });
      }
    }
  } else if (level.biome === 'desert') {
    // Sweeping golden sand floor below the elevated ruins
    const sandFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 130),
      new THREE.MeshStandardMaterial({ map: tex.sand, color: 0xd9a86c, roughness: 0.94, metalness: 0 })
    );
    sandFloor.rotation.x = -Math.PI / 2;
    sandFloor.position.set(0, -10.5, -14);
    sandFloor.receiveShadow = true;
    group.add(sandFloor);

    // Sandstone dunes
    const duneMat = new THREE.MeshStandardMaterial({ color: 0xc99255, roughness: 0.95, flatShading: true });
    for (const [dx, dz, dr, dh] of [[-24, -14, 14, 6], [-4, -18, 16, 7.5], [16, -15, 13, 6.5]]) {
      const dune = new THREE.Mesh(new THREE.SphereGeometry(dr, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), duneMat);
      dune.position.set(dx, -11, dz);
      dune.scale.set(1.4, dh / dr, 0.85);
      group.add(dune);
    }

    // Ancient desert ruin obelisks, broken pillars & stone arch
    const ruinMat = new THREE.MeshStandardMaterial({ map: tex.temple, roughness: 0.78 });
    for (const [ox, oz, h] of [[-14, -9, 13], [5, -13, 17], [17, -9, 11]]) {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.3, h, 4), ruinMat);
      ob.position.set(ox, -10.5 + h * 0.5, oz);
      group.add(ob);
    }

    // Ruined sandstone archway framing the center vista
    const archGroup = new THREE.Group();
    const archPillarL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 13.5, 1.5), ruinMat);
    archPillarL.position.set(-4.5, 6.75, 0);
    const archPillarR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 13.5, 1.5), ruinMat);
    archPillarR.position.set(4.5, 6.75, 0);
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.6, 1.8), ruinMat);
    archBeam.position.set(0, 13.6, 0);
    archGroup.add(archPillarL, archPillarR, archBeam);
    archGroup.position.set(0, -10.5, -8.5);
    group.add(archGroup);

    // Broken columns
    for (const [cx, cz, ch] of [[-9, -6.5, 7.5], [10.5, -7, 6.2], [-18, -7, 5.4]]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.88, ch, 8), ruinMat);
      col.position.set(cx, -10.5 + ch * 0.5, cz);
      col.rotation.z = cx < 0 ? 0.08 : -0.1;
      group.add(col);
    }

    // Glowing desert sun disc
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(7.2, 28),
      new THREE.MeshBasicMaterial({ color: 0xffebb3, fog: false })
    );
    sunDisc.position.set(18, 13, -68);
    group.add(sunDisc);
  } else if (level.biome === 'snow') {
    for (let i = 0; i < 10; i++) {
      const pine = makePineTree(0x284b52, true);
      pine.position.set(-20 + i * 4.5, -5.5 + (i % 3) * 0.8, -9 - (i % 3) * 4);
      pine.scale.setScalar(1.0 + (i % 3) * 0.3);
      group.add(pine);
    }
  } else if (level.biome === 'temple') {
    const colMat = new THREE.MeshStandardMaterial({ map: tex.temple, roughness: 0.7 });
    for (const cx of [-8, 0, 8, 15]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 13, 10), colMat);
      col.position.set(cx, 1.2, -5.5);
      group.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 2.4), colMat);
      cap.position.set(cx, 7.9, -5.5);
      group.add(cap);
    }
    for (const bx of [-11, 3.8, 11.8]) {
      const br = makeBrazier(0xffae33);
      br.group.position.set(bx, bx === 3.8 ? 3.65 : 0.1, -1.6);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 5, phase: Math.random() * 6 });
    }
  } else if (level.biome === 'lava' || level.biome === 'titan') {
    // Glowing animated magma sea far below platforms
    const lavaGeo = new THREE.PlaneGeometry(180, 120);
    lavaGeo.rotateX(-Math.PI / 2);
    const lavaMat = new THREE.MeshStandardMaterial({
      map: tex.lava,
      emissive: 0xff4400,
      emissiveMap: tex.lava,
      emissiveIntensity: 1.25,
      roughness: 0.35,
    });
    lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
    lavaMesh.position.set(0, -10.5, -10);
    group.add(lavaMesh);

    // Towering basalt spikes & glowing braziers
    const basaltMat = new THREE.MeshStandardMaterial({ map: tex.obsidian, roughness: 0.65 });
    for (const [bx, bz, bh] of [[-16, -9, 18], [-6, -15, 22], [8, -14, 24], [19, -8, 19]]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, bh, 6), basaltMat);
      spire.position.set(bx, -10 + bh * 0.5, bz);
      group.add(spire);
    }
    for (const brX of [-11.5, 4.2, 12.2]) {
      const br = makeBrazier(level.biome === 'titan' ? 0xff401a : 0xff7b22);
      br.group.position.set(brX, level.biome === 'titan' ? 1.2 : 1.0, -1.9);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 7, phase: Math.random() * 6 });
    }
    if (level.biome === 'titan') {
      // Grand dragon war banners & glowing rune monoliths for the final battlefield
      const bannerMat = new THREE.MeshStandardMaterial({
        color: 0xa81c18,
        emissive: 0x3b0706,
        roughness: 0.72,
        side: THREE.DoubleSide,
      });
      const poleMat = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.3, metalness: 0.85 });
      for (const bx of [-14.2, -3.5, 7.6, 15.8]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 9.2, 6), poleMat);
        pole.position.set(bx, 2.2, -4.4);
        group.add(pole);
        const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 4.4), bannerMat);
        cloth.position.set(bx, 4.1, -4.25);
        group.add(cloth);
      }
      const runeMat = new THREE.MeshStandardMaterial({
        color: 0xffc857,
        emissive: 0xff621a,
        emissiveIntensity: 1.4,
        roughness: 0.25,
      });
      for (const [rx, ry, rz] of [[-9.5, 7.8, -11], [1.2, 9.4, -13], [11.5, 8.2, -11]]) {
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), runeMat);
        crystal.position.set(rx, ry, rz);
        crystal.scale.set(0.85, 1.8, 0.85);
        group.add(crystal);
      }
    }
  } else if (level.biome === 'hellfire' || level.biome === 'apocalypse') {
    const isApoc = level.biome === 'apocalypse';

    // Massive molten lava river / cataclysmic magma sea
    const lavaGeo = new THREE.PlaneGeometry(210, 140);
    lavaGeo.rotateX(-Math.PI / 2);
    const lavaMat = new THREE.MeshStandardMaterial({
      map: tex.lava,
      color: isApoc ? 0xff3b2f : 0xff5a1f,
      emissive: isApoc ? 0xd91c2b : 0xff3c00,
      emissiveMap: tex.lava,
      emissiveIntensity: isApoc ? 1.5 : 1.45,
      roughness: 0.3,
    });
    lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
    lavaMesh.position.set(0, -10.5, -12);
    group.add(lavaMesh);

    // Giant burning volcanic mountains with molten craters
    const mtnMat = new THREE.MeshStandardMaterial({ map: tex.obsidian, color: isApoc ? 0x1e1320 : 0x291512, roughness: 0.85, flatShading: true });
    const rimMat = new THREE.MeshBasicMaterial({ color: isApoc ? 0xff384f : 0xff621a });
    const peaks: Array<[number, number, number, number]> = [
      [-26, -24, 13, 29],
      [-8, -28, 15, 34],
      [11, -26, 14, 32],
      [28, -22, 12, 27],
    ];
    for (const [px, pz, pr, ph] of peaks) {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(pr, ph, 7), mtnMat);
      mtn.position.set(px, -11 + ph * 0.5, pz);
      group.add(mtn);
      const glow = new THREE.Mesh(new THREE.ConeGeometry(pr * 0.28, ph * 0.22, 7), rimMat);
      glow.position.set(px, -11 + ph * 0.92, pz);
      group.add(glow);
    }

    // Burning / destroyed ancient castle ruins framing the arena
    const ruinLeft = makeCastleTower(tex.obsidian, isApoc ? 0x7e22ce : 0xb91c1c);
    ruinLeft.position.set(-19, -15, -13);
    ruinLeft.rotation.z = 0.08;
    const ruinRight = makeCastleTower(tex.obsidian, isApoc ? 0xb91c1c : 0xea580c);
    ruinRight.position.set(20, -16, -14);
    ruinRight.rotation.z = -0.11;
    ruinRight.scale.setScalar(1.12);
    const ruinMid = makeCastleTower(tex.obsidian, isApoc ? 0xa855f7 : 0xdc2626);
    ruinMid.position.set(0, -18, -21);
    ruinMid.rotation.z = isApoc ? 0.14 : -0.05;
    ruinMid.scale.setScalar(1.3);
    group.add(ruinLeft, ruinRight, ruinMid);

    // Glowing fire flames crowning the ruins
    const flameMat = new THREE.MeshBasicMaterial({ color: isApoc ? 0xff4a3d : 0xff7b22 });
    for (const [fx, fy, fz, fs] of [
      [-19, 3.2, -13, 2.2],
      [20, 4.4, -14, 2.6],
      [0, 5.2, -21, 3.1],
    ]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(fs * 0.65, fs * 1.9, 6), flameMat);
      f.position.set(fx, fy, fz);
      group.add(f);
    }

    // Dramatic flickering braziers across the battlefield
    for (const brX of [-12.5, 2.2, 9.6, 15.2]) {
      const br = makeBrazier(isApoc ? 0xc026d3 : 0xff4500);
      br.group.position.set(brX, isApoc ? 1.0 : 0.9, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: isApoc ? 9 : 8, phase: Math.random() * 6 });
    }

    // Floating shattered rock monoliths bobbing menacingly in the sky
    const rockMat = new THREE.MeshStandardMaterial({ map: tex.obsidian, color: isApoc ? 0x2b1d33 : 0x331b17, roughness: 0.72, flatShading: true });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: isApoc ? 0xe879f9 : 0xff8a3d,
      emissive: isApoc ? 0x9333ea : 0xff4500,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const floatCoords: Array<[number, number, number, number]> = [
      [-15, 7.2, -10, 1.35],
      [-5.5, 9.8, -12, 1.15],
      [4.5, 8.6, -11, 1.4],
      [13.5, 10.2, -10, 1.25],
      [19.5, 7.0, -9, 1.05],
    ];
    for (let i = 0; i < floatCoords.length; i++) {
      const [rx, ry, rz, rs] = floatCoords[i];
      const fg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
      body.scale.set(1.15, 1.45, 0.95);
      fg.add(body);
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(rs * 0.42, 0), crystalMat);
      shard.position.y = rs * 1.15;
      fg.add(shard);
      fg.position.set(rx, ry, rz);
      group.add(fg);
      floatingRocks.push({ mesh: fg, baseY: ry, phase: i * 1.3, speed: 1.1 + (i % 3) * 0.35 });
    }

    // Dark blood/eclipse sky orb for Level 12 dramatic atmosphere
    if (isApoc) {
      const eclipse = new THREE.Mesh(
        new THREE.CircleGeometry(7.2, 28),
        new THREE.MeshBasicMaterial({ color: 0x0f0412, fog: false })
      );
      eclipse.position.set(0, 14.5, -72);
      const corona = new THREE.Mesh(
        new THREE.RingGeometry(7.1, 9.0, 32),
        new THREE.MeshBasicMaterial({ color: 0xff3b3b, side: THREE.DoubleSide, fog: false })
      );
      corona.position.set(0, 14.5, -72.2);
      group.add(eclipse, corona);
    }
  } else if (level.biome === 'cursed_forest') {
    // Haunted moonlit forest: dead gnarled trees, glowing green wisps & full moon
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1f2421, roughness: 0.92, flatShading: true });
    for (let i = 0; i < 10; i++) {
      const tx = -26 + i * 6.0;
      const tz = -11 - (i % 3) * 5;
      const th = 7 + (i % 4) * 3.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.72, th, 6), trunkMat);
      trunk.position.set(tx, -5 + th * 0.5, tz);
      trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
      group.add(trunk);
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 3.6, 5), trunkMat);
      branch.position.set(tx + (i % 2 === 0 ? 1.1 : -1.1), -2 + th * 0.65, tz);
      branch.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.95;
      group.add(branch);
    }
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(5.6, 28),
      new THREE.MeshBasicMaterial({ color: 0xd1fae5, fog: false })
    );
    moon.position.set(-14, 15.5, -62);
    group.add(moon);
    const ruin = makeCastleTower(tex.stone, 0x22c55e);
    ruin.position.set(17, -15, -14);
    ruin.rotation.z = -0.07;
    group.add(ruin);
    for (let i = 0; i < 6; i++) {
      const wisp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x4ade80 : 0x38bdf8 })
      );
      wisp.position.set(-14 + i * 6, 3.5 + (i % 3) * 1.8, -5 - (i % 2) * 3);
      group.add(wisp);
      floatingRocks.push({ mesh: wisp, baseY: wisp.position.y, phase: i * 1.2, speed: 1.8 });
    }
  } else if (level.biome === 'lost_kingdom') {
    // Underwater-inspired lost kingdom with glowing teal monoliths & waterfalls
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0e7490,
      emissive: 0x0891b2,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.72,
      roughness: 0.2,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), waterMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -10.5, -12);
    group.add(sea);
    for (const wx of [-16, 4, 21]) {
      const fall = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 22),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      fall.position.set(wx, 0.5, -19);
      group.add(fall);
      const tower = makeCastleTower(tex.stone, 0x2dd4bf);
      tower.position.set(wx + 2.4, -14, -15);
      group.add(tower);
    }
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x14b8a6, emissiveIntensity: 1.2, roughness: 0.2 });
    for (const px of [-10, 0, 11]) {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), pillarMat);
      orb.position.set(px, 7.8, -11);
      group.add(orb);
      floatingRocks.push({ mesh: orb, baseY: 7.8, phase: px * 0.4, speed: 1.3 });
    }
  } else if (level.biome === 'ice_dragon') {
    // Frozen citadel: ice lake, jagged crystal spires, castle & aurora ring
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.14, metalness: 0.55 })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(0, -10.5, -12);
    group.add(lake);
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.25,
      flatShading: true,
    });
    for (let i = 0; i < 8; i++) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2 + (i % 3), 13 + (i % 4) * 5, 6), iceMat);
      spire.position.set(-24 + i * 7.5, -5, -16 - (i % 2) * 5);
      group.add(spire);
    }
    const citadel = makeCastleTower(tex.ice, 0x38bdf8);
    citadel.position.set(17, -15, -18);
    citadel.scale.setScalar(1.25);
    group.add(citadel);
    const aurora = new THREE.Mesh(
      new THREE.RingGeometry(18, 22, 40),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.25, side: THREE.DoubleSide, fog: false })
    );
    aurora.position.set(0, 18, -58);
    aurora.rotation.x = 0.85;
    group.add(aurora);
  } else if (level.biome === 'robot') {
    // Futuristic robotic battlefield: neon grid floor, cyber towers & electric pylons
    const grid = new THREE.GridHelper(130, 36, 0x22d3ee, 0x1e3a8a);
    grid.position.set(0, -10.2, -10);
    group.add(grid);
    const neonMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.25,
      metalness: 0.85,
    });
    const stripCyan = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const stripPink = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    for (let i = 0; i < 6; i++) {
      const tx = -24 + i * 9.8;
      const th = 18 + (i % 3) * 8;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, th, 3.8), neonMat);
      tower.position.set(tx, -10 + th * 0.5, -18 - (i % 2) * 6);
      group.add(tower);
      const band = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.35, 4.0), i % 2 === 0 ? stripCyan : stripPink);
      band.position.set(tx, -2 + (i % 3) * 4, -18 - (i % 2) * 6);
      group.add(band);
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.4, th + 2, 0.4), i % 2 === 0 ? stripCyan : stripPink);
      beacon.position.set(tx + 1.85, -9 + th * 0.5, -16 - (i % 2) * 6);
      group.add(beacon);
    }
    for (const bx of [-11, 3, 15]) {
      const br = makeBrazier(0x22d3ee);
      br.group.position.set(bx, 1.0, -2.2);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 7, phase: bx });
    }
  } else if (level.biome === 'demon' || level.biome === 'titan_war' || level.biome === 'sky_apocalypse' || level.biome === 'emperor') {
    const isEmperor = level.biome === 'emperor';
    const isSky = level.biome === 'sky_apocalypse';
    const isDemon = level.biome === 'demon';
    const isTitan = level.biome === 'titan_war';

    if (!isSky && !isTitan) {
      const lavaGeo = new THREE.PlaneGeometry(140, 140);
      lavaGeo.rotateX(-Math.PI / 2);
      const lavaMat = new THREE.MeshStandardMaterial({
        map: tex.lava,
        color: isEmperor ? 0xd97706 : 0xff3b1f,
        emissive: isEmperor ? 0xb91c1c : 0xff2200,
        emissiveMap: tex.lava,
        emissiveIntensity: 1.45,
        roughness: 0.4,
      });
      lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
      lavaMesh.position.set(0, -10.5, -12);
      group.add(lavaMesh);
    }

    const castleColor = isEmperor ? 0xffd700 : isSky ? 0x60a5fa : isDemon ? 0xff3b1f : 0xf59e0b;
    const tL = makeCastleTower(tex.obsidian, castleColor);
    tL.position.set(-19, -14, -14);
    tL.rotation.z = isTitan ? 0.14 : 0.04;
    const tR = makeCastleTower(tex.obsidian, castleColor);
    tR.position.set(20, -15, -15);
    tR.rotation.z = isTitan ? -0.16 : -0.05;
    tR.scale.setScalar(1.22);
    const tMid = makeCastleTower(tex.obsidian, isEmperor ? 0xff2d2d : castleColor);
    tMid.position.set(0, -16, -21);
    tMid.scale.setScalar(isEmperor ? 1.5 : 1.25);
    group.add(tL, tR, tMid);

    // Floating ruins / sky islands / imperial monoliths
    const rockMat = new THREE.MeshStandardMaterial({
      map: isSky ? tex.marble : tex.obsidian,
      color: isEmperor ? 0x1c1917 : isSky ? 0xe0e7ff : isTitan ? 0x57534e : 0x2b1111,
      roughness: 0.65,
      flatShading: true,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: isEmperor ? 0xffd700 : isSky ? 0x38bdf8 : isDemon ? 0xff5a26 : 0xf59e0b,
      emissive: isEmperor ? 0xff8c00 : isSky ? 0x6366f1 : isDemon ? 0xff2200 : 0xd97706,
      emissiveIntensity: 1.55,
    });
    for (let i = 0; i < 6; i++) {
      const fg = new THREE.Group();
      const rs = 1.0 + (i % 3) * 0.35;
      fg.add(new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat));
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(rs * 0.42, 0), gemMat);
      shard.position.y = rs * 1.15;
      fg.add(shard);
      const rx = -18 + i * 7.2;
      const ry = 7.4 + (i % 3) * 1.6;
      fg.position.set(rx, ry, -10 - (i % 2) * 3);
      group.add(fg);
      floatingRocks.push({ mesh: fg, baseY: ry, phase: i * 1.1, speed: 1.0 + (i % 3) * 0.35 });
    }

    for (const bx of [-12, 2, 10, 16]) {
      const br = makeBrazier(isEmperor ? 0xffd700 : isSky ? 0x38bdf8 : 0xff4500);
      br.group.position.set(bx, 1.0, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: isEmperor ? 10 : 8, phase: bx * 0.5 });
    }

    // Golden-crimson imperial sun/eclipse behind the Ultimate Emperor fortress
    if (isEmperor || isDemon) {
      const orb = new THREE.Mesh(
        new THREE.CircleGeometry(isEmperor ? 8.2 : 6.8, 32),
        new THREE.MeshBasicMaterial({ color: isEmperor ? 0x160506 : 0x0f0406, fog: false })
      );
      orb.position.set(0, 15.0, -70);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(isEmperor ? 8.1 : 6.7, isEmperor ? 10.6 : 8.6, 36),
        new THREE.MeshBasicMaterial({ color: isEmperor ? 0xffd700 : 0xff3b1f, side: THREE.DoubleSide, fog: false })
      );
      ring.position.set(0, 15.0, -70.2);
      group.add(orb, ring);
    }
  } else if (
    level.biome === 'monster_forest' ||
    level.biome === 'skeleton_empire' ||
    level.biome === 'venom_valley' ||
    level.biome === 'blood_castle' ||
    level.biome === 'monster_apocalypse'
  ) {
    // WORLD 3: MONSTER KINGDOM
    const isBlood = level.biome === 'blood_castle' || level.biome === 'monster_apocalypse';
    const isVenom = level.biome === 'venom_valley';
    const isBone = level.biome === 'skeleton_empire';
    const accent = isBlood ? 0xdc2626 : isVenom ? 0x84cc16 : isBone ? 0xd1d5db : 0x4ade80;

    // Toxic / blood swamp floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: isBlood ? 0x450a0a : isVenom ? 0x1a2e05 : isBone ? 0x1f2937 : 0x0f2419,
      emissive: isBlood ? 0x7f1d1d : isVenom ? 0x365314 : 0x052e16,
      emissiveIntensity: 0.55,
      roughness: 0.45,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 130), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -10.5, -12);
    group.add(floor);

    if (isBone) {
      // Giant bone arches across the sky
      const boneMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.72 });
      for (const rx of [-12, 0, 12]) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.55, 7, 20, Math.PI), boneMat);
        arch.position.set(rx, -9.5, -11);
        arch.rotation.y = rx * 0.04;
        group.add(arch);
      }
    } else if (isBlood) {
      const castleL = makeCastleTower(tex.obsidian, 0xb91c1c);
      castleL.position.set(-18, -14, -14);
      const castleR = makeCastleTower(tex.obsidian, 0x991b1b);
      castleR.position.set(18, -14, -14);
      castleR.scale.setScalar(1.18);
      const moon = new THREE.Mesh(
        new THREE.CircleGeometry(6.8, 28),
        new THREE.MeshBasicMaterial({ color: 0xfca5a5, fog: false })
      );
      moon.position.set(0, 14.5, -66);
      group.add(castleL, castleR, moon);
    } else {
      // Twisted dark trees & glowing monster spores
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1c211c, roughness: 0.92, flatShading: true });
      for (let i = 0; i < 10; i++) {
        const tx = -24 + i * 5.6;
        const th = 9 + (i % 3) * 4;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.78, th, 6), trunkMat);
        trunk.position.set(tx, -6 + th * 0.5, -12 - (i % 3) * 4);
        trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.12;
        group.add(trunk);
      }
    }
    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color: accent }));
      orb.position.set(-15 + i * 6, 5.2 + (i % 3) * 1.8, -7 - (i % 2) * 3);
      group.add(orb);
      floatingRocks.push({ mesh: orb, baseY: orb.position.y, phase: i * 1.1, speed: 1.5 });
    }
    for (const bx of [-11, 3, 14]) {
      const br = makeBrazier(accent);
      br.group.position.set(bx, 1.0, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 7.5, phase: bx });
    }
  } else if (
    level.biome === 'dragon_mountain' ||
    level.biome === 'shadow_realm' ||
    level.biome === 'dragon_kingdom' ||
    level.biome === 'dragon_apocalypse' ||
    level.biome === 'infinite_dragons' ||
    level.biome === 'dragon_god_realm'
  ) {
    // WORLD 4 & DRAGON REALMS
    const isShadow = level.biome === 'shadow_realm';
    const isApoc = level.biome === 'dragon_apocalypse' || level.biome === 'infinite_dragons';
    const isDragonGod = level.biome === 'dragon_god_realm';
    const accent = isDragonGod ? 0xffd700 : isShadow ? 0xa855f7 : isApoc ? 0xff4500 : 0xf97316;

    const baseGeo = new THREE.PlaneGeometry(180, 140);
    baseGeo.rotateX(-Math.PI / 2);
    const baseMat = isShadow
      ? new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x4c1d95, emissiveIntensity: 0.55, roughness: 0.45 })
      : new THREE.MeshStandardMaterial({
          map: tex.lava,
          color: isApoc ? 0xff2a1f : isDragonGod ? 0xf59e0b : 0xff5a1f,
          emissive: isApoc ? 0xdc2626 : isDragonGod ? 0xd97706 : 0xff4500,
          emissiveMap: tex.lava,
          emissiveIntensity: 1.4,
          roughness: 0.32,
        });
    const sea = new THREE.Mesh(baseGeo, baseMat);
    sea.position.set(0, -10.5, -12);
    if (!isShadow) lavaMesh = sea;
    group.add(sea);

    // Towering jagged dragon peaks & floating obsidian shards
    const peakMat = new THREE.MeshStandardMaterial({
      map: tex.obsidian,
      color: isShadow ? 0x1e1333 : isDragonGod ? 0x2b1d0c : 0x261513,
      roughness: 0.78,
      flatShading: true,
    });
    for (let i = 0; i < 6; i++) {
      const px = -26 + i * 10.5;
      const ph = 20 + (i % 3) * 8;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(6.5 + (i % 2) * 2, ph, 6), peakMat);
      peak.position.set(px, -11 + ph * 0.5, -22 - (i % 2) * 6);
      group.add(peak);
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(8.2, 10.4, 36),
      new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, fog: false })
    );
    ring.position.set(0, 15.5, -68);
    group.add(ring);
    const orb = new THREE.Mesh(
      new THREE.CircleGeometry(8.3, 32),
      new THREE.MeshBasicMaterial({ color: 0x0b0512, fog: false })
    );
    orb.position.set(0, 15.5, -67.8);
    group.add(orb);
    for (let i = 0; i < 5; i++) {
      const fg = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), peakMat);
      fg.position.set(-16 + i * 8, 8.2 + (i % 2) * 2.2, -11);
      group.add(fg);
      floatingRocks.push({ mesh: fg, baseY: fg.position.y, phase: i * 1.4, speed: 1.2 });
    }
    for (const bx of [-12, 0, 12]) {
      const br = makeBrazier(accent);
      br.group.position.set(bx, 1.0, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 8.5, phase: bx });
    }
  } else if (
    level.biome === 'robot_city' ||
    level.biome === 'cyber_battlefield' ||
    level.biome === 'machine_empire' ||
    level.biome === 'alien_invasion' ||
    level.biome === 'cyber_apocalypse'
  ) {
    // WORLD 5: ROBOT WAR
    const neonA =
      level.biome === 'cyber_apocalypse'
        ? 0xf43f5e
        : level.biome === 'cyber_battlefield'
          ? 0xd946ef
          : level.biome === 'alien_invasion'
            ? 0x4ade80
            : 0x22d3ee;
    const neonB = level.biome === 'machine_empire' ? 0xf59e0b : 0x38bdf8;
    const grid = new THREE.GridHelper(150, 40, neonA, 0x1e293b);
    grid.position.set(0, -10.2, -10);
    group.add(grid);

    const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.88 });
    const stripA = new THREE.MeshBasicMaterial({ color: neonA });
    const stripB = new THREE.MeshBasicMaterial({ color: neonB });
    for (let i = 0; i < 7; i++) {
      const tx = -27 + i * 9.0;
      const th = 16 + (i % 3) * 8;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, th, 3.8), hullMat);
      tower.position.set(tx, -10 + th * 0.5, -18 - (i % 2) * 5);
      group.add(tower);
      const band = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.35, 4.05), i % 2 === 0 ? stripA : stripB);
      band.position.set(tx, -1 + (i % 3) * 4, -18 - (i % 2) * 5);
      group.add(band);
    }
    // Floating surveillance drones / energy cores
    for (let i = 0; i < 4; i++) {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), i % 2 === 0 ? stripA : stripB);
      core.position.set(-14 + i * 9.5, 9.2 + (i % 2) * 2.0, -9);
      group.add(core);
      floatingRocks.push({ mesh: core, baseY: core.position.y, phase: i * 1.5, speed: 1.6 });
    }
    for (const bx of [-11, 4, 15]) {
      const br = makeBrazier(neonA);
      br.group.position.set(bx, 1.0, -2.2);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 7.5, phase: bx });
    }
  } else if (
    level.biome === 'fallen_heaven' ||
    level.biome === 'chaos_realm' ||
    level.biome === 'apocalypse_realm' ||
    level.biome === 'sky_kingdom' ||
    level.biome === 'space_battlefield' ||
    level.biome === 'shadow_apocalypse' ||
    level.biome === 'world_destroyer' ||
    level.biome === 'legendary_arena' ||
    level.biome === 'immortal_kingdom' ||
    level.biome === 'infinite_darkness' ||
    level.biome === 'final_apocalypse'
  ) {
    // WORLDS 6–8: DARK GODS, ULTIMATE UNIVERSE & LEGENDARY FINAL BATTLES
    const isFinal =
      level.biome === 'final_apocalypse' ||
      level.biome === 'legendary_arena' ||
      level.biome === 'immortal_kingdom' ||
      level.biome === 'fallen_heaven';
    const isCrystal = level.biome === 'sky_kingdom';
    const isGalaxy = level.biome === 'space_battlefield' || level.biome === 'infinite_darkness' || level.biome === 'world_destroyer';
    const accent = isFinal
      ? 0xffd700
      : isCrystal
        ? 0x38bdf8
        : level.biome === 'chaos_realm' || level.biome === 'apocalypse_realm'
          ? 0xf43f5e
          : 0xa855f7;
    const accent2 = isFinal ? 0xff4500 : isCrystal ? 0xa855f7 : 0x38bdf8;

    // Starfield dust in the deep cosmic background
    const starPositions = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 140;
      starPositions[i * 3 + 1] = -8 + Math.random() * 44;
      starPositions[i * 3 + 2] = -24 - Math.random() * 65;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: isFinal ? 0xfef08a : 0xe0e7ff, size: 0.45, fog: false })
    );
    group.add(stars);

    // Massive cosmic/eclipse ringed planet behind the battlefield
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(9.2, 24, 18),
      new THREE.MeshBasicMaterial({ color: isFinal ? 0x160a02 : isCrystal ? 0x0c4a6e : 0x100524, fog: false })
    );
    planet.position.set(0, 14.5, -72);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(11.0, 14.5, 40),
      new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, transparent: true, opacity: 0.85, fog: false })
    );
    halo.position.set(0, 14.5, -72.2);
    halo.rotation.x = isGalaxy ? 1.1 : 0.25;
    group.add(planet, halo);

    // Grand floating monoliths / golden colosseum pillars
    const pillarMat = new THREE.MeshStandardMaterial({
      map: isFinal ? tex.marble : isCrystal ? tex.ice : tex.obsidian,
      color: isFinal ? 0x261a08 : isCrystal ? 0xbae6fd : 0x1e1330,
      roughness: 0.35,
      metalness: isFinal ? 0.82 : 0.45,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });
    for (let i = 0; i < 6; i++) {
      const fg = new THREE.Group();
      const body = new THREE.Mesh(
        isFinal ? new THREE.CylinderGeometry(0.9, 1.15, 11, 8) : new THREE.OctahedronGeometry(1.45, 0),
        pillarMat
      );
      fg.add(body);
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), gemMat);
      cap.position.y = isFinal ? 6.6 : 2.1;
      fg.add(cap);
      fg.position.set(-20 + i * 8, isFinal ? -2.0 : 8.5 + (i % 3) * 1.8, isFinal ? -12 : -11 - (i % 2) * 3);
      group.add(fg);
      if (!isFinal) {
        floatingRocks.push({ mesh: fg, baseY: fg.position.y, phase: i * 1.2, speed: 1.1 + (i % 2) * 0.4 });
      }
    }

    // Glowing arena grid / abyssal energy floor
    const floorGrid = new THREE.GridHelper(160, 32, accent, accent2);
    floorGrid.position.set(0, -10.3, -10);
    group.add(floorGrid);

    for (const bx of [-13, -1, 11, 17]) {
      const br = makeBrazier(accent);
      br.group.position.set(bx, 1.0, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: isFinal ? 11 : 8.5, phase: bx * 0.4 });
    }
  } else if (level.biome === 'sky_kingdom_war') {
    // LEVEL 71: Floating Sky Islands & Flying Castles
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
    const spireMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x38bdf8, emissiveIntensity: 0.65, roughness: 0.28, metalness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.28, metalness: 0.85 });
    for (let i = 0; i < 6; i++) {
      const island = new THREE.Group();
      const base = new THREE.Mesh(new THREE.ConeGeometry(3.2, 6.2, 7), stoneMat);
      base.rotation.x = Math.PI;
      island.add(base);
      const keep = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6 + (i % 2) * 1.8, 2.4), stoneMat);
      keep.position.y = 4.2;
      island.add(keep);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.6, 4), spireMat);
      roof.position.y = 7.2 + (i % 2) * 0.9;
      roof.rotation.y = Math.PI / 4;
      island.add(roof);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
      tip.position.y = 8.9 + (i % 2) * 0.9;
      island.add(tip);
      island.position.set(-22 + i * 9.5, 1.5 + (i % 3) * 2.8, -16 - (i % 2) * 8);
      group.add(island);
      floatingRocks.push({ mesh: island, baseY: island.position.y, phase: i * 1.1, speed: 0.7 + (i % 2) * 0.35 });
    }
  } else if (level.biome === 'volcano_doom') {
    // LEVEL 72: Giant Active Volcano & Lava Fortress
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.92, flatShading: true });
    const magmaMat = new THREE.MeshStandardMaterial({ color: 0xff4500, emissive: 0xff4500, emissiveIntensity: 1.9, roughness: 0.3 });
    const volcano = new THREE.Mesh(new THREE.ConeGeometry(19, 26, 9), rockMat);
    volcano.position.set(4, 3, -34);
    group.add(volcano);
    const craterGlow = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 2.6, 1.4, 9), magmaMat);
    craterGlow.position.set(4, 15.6, -34);
    group.add(craterGlow);
    for (let i = 0; i < 6; i++) {
      const spire = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9 + (i % 3) * 4, 2.6), rockMat);
      spire.position.set(-20 + i * 8.5, -1, -15 - (i % 2) * 5);
      group.add(spire);
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7 + (i % 3) * 3, 2.75), magmaMat);
      vein.position.set(-20 + i * 8.5, -1, -15 - (i % 2) * 5);
      group.add(vein);
    }
    for (const bx of [-12, 2, 16]) {
      const br = makeBrazier(0xff4500);
      br.group.position.set(bx, 0.8, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 10.5, phase: bx });
    }
  } else if (level.biome === 'frozen_death') {
    // LEVEL 73: Frozen Mountain, Ice Castle & Snow Battlefield
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x0ea5e9, emissiveIntensity: 0.35, roughness: 0.16, metalness: 0.25 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
    const fortress = new THREE.Mesh(new THREE.BoxGeometry(10, 14, 5), iceMat);
    fortress.position.set(14, 4, -22);
    group.add(fortress);
    for (let i = 0; i < 7; i++) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(4.2, 15 + (i % 3) * 5, 5), i % 2 === 0 ? snowMat : iceMat);
      peak.position.set(-24 + i * 8.5, 2, -24 - (i % 2) * 10);
      group.add(peak);
    }
    for (let i = 0; i < 5; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), iceMat);
      crystal.position.set(-16 + i * 8.5, 6.5 + (i % 2) * 2, -9);
      group.add(crystal);
      floatingRocks.push({ mesh: crystal, baseY: crystal.position.y, phase: i * 1.4, speed: 1.0 });
    }
  } else if (level.biome === 'cyberpunk_city') {
    // LEVEL 74: Futuristic Neon City & Robot Factories
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 });
    const pinkNeon = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 2.1, roughness: 0.1 });
    const cyanNeon = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 2.1, roughness: 0.1 });
    for (let i = 0; i < 10; i++) {
      const h = 14 + (i % 4) * 5.5;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, h, 3.8), hullMat);
      tower.position.set(-26 + i * 6.2, h * 0.5 - 10, -18 - (i % 3) * 6);
      group.add(tower);
      for (let r = 0; r < 3; r++) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.28, 3.95), (i + r) % 2 === 0 ? cyanNeon : pinkNeon);
        strip.position.set(tower.position.x, -3 + r * 4.6, tower.position.z);
        group.add(strip);
      }
    }
    const grid = new THREE.GridHelper(160, 36, 0x22d3ee, 0xf43f5e);
    grid.position.set(0, -10.2, -10);
    group.add(grid);
  } else if (level.biome === 'haunted_shadow') {
    // LEVEL 75: Haunted Castle, Dark Forest & Dungeon
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.88 });
    const violetGlow = new THREE.MeshStandardMaterial({ color: 0xc026d3, emissive: 0xa855f7, emissiveIntensity: 1.9, roughness: 0.2 });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(4.6, 18, 14), new THREE.MeshBasicMaterial({ color: 0xe9d5ff }));
    moon.position.set(16, 15, -42);
    group.add(moon);
    for (let i = 0; i < 6; i++) {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 12 + (i % 3) * 3.5, 6), darkStone);
      turret.position.set(-20 + i * 8.2, -1, -18 - (i % 2) * 4);
      group.add(turret);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.8, 0.3), violetGlow);
      win.position.set(turret.position.x, 3.2, turret.position.z + 1.5);
      group.add(win);
    }
    for (const bx of [-12, 4, 16]) {
      const br = makeBrazier(0xa855f7);
      br.group.position.set(bx, 1.0, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 8.5, phase: bx });
    }
  } else if (level.biome === 'desert_apocalypse') {
    // LEVEL 76: Giant Desert, Ancient Pyramid & Sandstorm Arena
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.9 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.65, roughness: 0.28, metalness: 0.85 });
    for (const [px, ps, pz] of [[-12, 12, -30], [8, 18, -36], [26, 11, -28]]) {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(ps * 0.72, ps, 4), sandMat);
      pyr.position.set(px, ps * 0.5 - 8, pz);
      pyr.rotation.y = Math.PI / 4;
      group.add(pyr);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(ps * 0.16, ps * 0.22, 4), goldMat);
      cap.position.set(px, ps - 8, pz);
      cap.rotation.y = Math.PI / 4;
      group.add(cap);
    }
    for (let i = 0; i < 6; i++) {
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 8.5, 4), sandMat);
      obelisk.position.set(-18 + i * 7.8, -1.5, -13);
      group.add(obelisk);
    }
  } else if (level.biome === 'underwater_atlantis') {
    // LEVEL 77: Underwater Kingdom, Ancient Ocean Temple & Deep Sea Arena
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0x155e75, roughness: 0.45, metalness: 0.25 });
    const aquaGlow = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.85, roughness: 0.15 });
    for (let i = 0; i < 8; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 13 + (i % 2) * 3, 10), marbleMat);
      col.position.set(-22 + i * 6.8, -1.5, -16 - (i % 2) * 5);
      group.add(col);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), aquaGlow);
      orb.position.set(col.position.x, 6.2 + (i % 2) * 1.4, col.position.z);
      group.add(orb);
      floatingRocks.push({ mesh: orb, baseY: orb.position.y, phase: i * 0.9, speed: 1.3 });
    }
    const seaFloor = new THREE.Mesh(new THREE.PlaneGeometry(180, 90), new THREE.MeshStandardMaterial({ color: 0x083344, roughness: 0.9 }));
    seaFloor.rotation.x = -Math.PI / 2;
    seaFloor.position.set(0, -10.5, -18);
    group.add(seaFloor);
  } else if (level.biome === 'space_invasion') {
    // LEVEL 78: Alien Planet, Space Station & Moon Battlefield
    const starPositions = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 150;
      starPositions[i * 3 + 1] = -6 + Math.random() * 48;
      starPositions[i * 3 + 2] = -24 - Math.random() * 68;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    group.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.34, transparent: true, opacity: 0.92 })));
    const planet = new THREE.Mesh(new THREE.SphereGeometry(8.5, 22, 18), new THREE.MeshStandardMaterial({ color: 0x4338ca, emissive: 0x1e1b4b, emissiveIntensity: 0.65, roughness: 0.65 }));
    planet.position.set(16, 12, -40);
    group.add(planet);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.85, 6, 36), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 }));
    ring.position.copy(planet.position);
    ring.rotation.set(Math.PI * 0.42, 0.25, -0.2);
    group.add(ring);
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const pod = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), hullMat);
      pod.position.set(-15 + i * 10, 8.5 + (i % 2) * 2.5, -12);
      group.add(pod);
      floatingRocks.push({ mesh: pod, baseY: pod.position.y, phase: i * 1.4, speed: 0.95 });
    }
  } else if (level.biome === 'multiverse_chaos') {
    // LEVEL 79: Multiple Dimensions, Floating Ruins & Time-Warp Arena
    const riftMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.65 });
    const cyanRift = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 4; i++) {
      const portal = new THREE.Mesh(new THREE.TorusGeometry(3.8 + (i % 2) * 1.8, 0.22, 8, 32), i % 2 === 0 ? riftMat : cyanRift);
      portal.position.set(-16 + i * 11, 5.5 + (i % 2) * 3.2, -18 - i * 3);
      group.add(portal);
      floatingRocks.push({ mesh: portal, baseY: portal.position.y, phase: i * 1.7, speed: 1.4 });
    }
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.5, metalness: 0.5 });
    for (let i = 0; i < 6; i++) {
      const shard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 5.2, 1.8), ruinMat);
      shard.position.set(-20 + i * 8, 2 + (i % 3) * 2.5, -14);
      shard.rotation.set(i * 0.4, i * 0.5, 0.35);
      group.add(shard);
      floatingRocks.push({ mesh: shard, baseY: shard.position.y, phase: i, speed: 1.1 });
    }
    const floorGrid = new THREE.GridHelper(160, 32, 0xc084fc, 0x38bdf8);
    floorGrid.position.set(0, -10.3, -10);
    group.add(floorGrid);
  } else if (level.biome === 'ultimate_god_apocalypse') {
    // LEVEL 80: Giant Dark God Castle, Burning Sky & Destroyed Multiverse Arena
    const starPositions = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 160;
      starPositions[i * 3 + 1] = -8 + Math.random() * 52;
      starPositions[i * 3 + 2] = -24 - Math.random() * 70;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    group.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfde047, size: 0.38, transparent: true, opacity: 0.9 })));
    const godMat = new THREE.MeshStandardMaterial({ color: 0x180710, roughness: 0.38, metalness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xff8c00, emissiveIntensity: 1.75, roughness: 0.16, metalness: 0.9 });
    const crimsonMat = new THREE.MeshBasicMaterial({ color: 0xff1744, transparent: true, opacity: 0.72 });
    // Colossal eclipsed sun ring
    const eclipse = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.55, 8, 48), goldMat);
    eclipse.position.set(4, 10.5, -36);
    group.add(eclipse);
    const rift = new THREE.Mesh(new THREE.TorusGeometry(13.0, 0.35, 8, 48), crimsonMat);
    rift.position.set(4, 10.5, -38);
    group.add(rift);
    // Dark God Castle pillars
    for (let i = 0; i < 7; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 16 + (i % 3) * 4, 8), godMat);
      col.position.set(-24 + i * 8, -1, -15 - (i % 2) * 3);
      group.add(col);
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), goldMat);
      crown.position.set(col.position.x, 8.8 + (i % 3) * 2.0, col.position.z);
      group.add(crown);
      floatingRocks.push({ mesh: crown, baseY: crown.position.y, phase: i * 1.1, speed: 1.5 });
    }
    const floorGrid = new THREE.GridHelper(160, 32, 0xffd700, 0xff1744);
    floorGrid.position.set(0, -10.3, -10);
    group.add(floorGrid);
    for (const bx of [-14, -2, 10, 18]) {
      const br = makeBrazier(0xffd700);
      br.group.position.set(bx, 1.0, -2.0);
      group.add(br.group);
      flickerLights.push({ light: br.light, base: 12.5, phase: bx * 0.4 });
    }
  }

  return {
    group,
    platformGroups,
    shieldGroups,
    trapGroups,
    ventMeshes,
    clouds,
    lavaMesh,
    floatingRocks,
    flickerLights,
    dispose: () => {
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (m.geometry) geos.add(m.geometry);
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((mm) => mats.add(mm));
          else if (mat) mats.add(mat);
        }
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
