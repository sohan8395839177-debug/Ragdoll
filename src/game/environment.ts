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

  // 2c. Moving spiked temple traps (Ancient Temple)
  if (level.traps) {
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb88635, roughness: 0.32, metalness: 0.82 });
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.28, metalness: 0.88 });
    for (const tDef of level.traps) {
      const tg = new THREE.Group();
      tg.position.set(tDef.x, tDef.y, 0);

      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(tDef.radius * 0.72, 0), bronzeMat);
      core.castShadow = true;
      tg.add(core);

      // Radial blades/spikes
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI * 2) / 8;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.2, tDef.radius * 0.78, 4), spikeMat);
        blade.position.set(Math.cos(ang) * tDef.radius * 0.7, Math.sin(ang) * tDef.radius * 0.7, 0);
        blade.rotation.z = ang - Math.PI / 2;
        tg.add(blade);
      }

      trapGroups.push(tg);
      group.add(tg);
    }
  }

  // 3. Drifting atmospheric clouds
  const cloudColor =
    level.biome === 'lava' || level.biome === 'titan'
      ? 0x52312d
      : level.biome === 'sky'
        ? 0xffe0c4
        : level.biome === 'desert'
          ? 0xf7dfc0
          : 0xf4f7fa;
  for (let i = 0; i < 11; i++) {
    const cloud = makeCloudCluster(cloudColor, 0.85 + Math.random() * 1.15);
    cloud.position.set(-42 + i * 9 + Math.random() * 3, 7 + Math.random() * 11, -18 - Math.random() * 26);
    cloud.userData.speed = 0.35 + Math.random() * 0.55;
    clouds.push(cloud);
    group.add(cloud);
  }

  // 4. Distant panoramic terrain silhouettes (never a bare empty void!)
  const hillColor =
    level.biome === 'snow'
      ? 0xd6e9f7
      : level.biome === 'desert'
        ? 0xc4884c
        : level.biome === 'lava' || level.biome === 'titan'
          ? 0x2a1b1f
          : level.biome === 'sky'
            ? 0xf0c9a8
            : level.biome === 'forest'
              ? 0x3b6136
              : 0x5b6b59;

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
  }

  return {
    group,
    platformGroups,
    shieldGroups,
    trapGroups,
    ventMeshes,
    clouds,
    lavaMesh,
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
